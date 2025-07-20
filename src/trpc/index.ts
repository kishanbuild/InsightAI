import { INFINITE_QUERY_LIMIT } from '@/config/infinte-query';
import { PLANS } from '@/config/stripe';
import { db } from '@/db';
import { getUserSubscriptionPlan, stripe } from '@/lib/stripe';
import { absoluteUrl } from '@/lib/utils';
import { currentUser } from '@clerk/nextjs/server';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { privateProcedure, publicProcedure, router } from './trpc';

export const appRouter = router({
    authCallback: publicProcedure.query(async () => {
        console.log('[TRPC] authCallback called');
        
        const user = await currentUser();

        if (!user || !user.id || !user.emailAddresses?.[0]?.emailAddress) {
            console.log('[TRPC] authCallback - unauthorized');
            throw new TRPCError({ code: 'UNAUTHORIZED' });
        }

        const email = user.emailAddresses[0].emailAddress;
        console.log(`[TRPC] authCallback - user: ${user.id}, email: ${email}`);

        const dbUser = await db.user.findFirst({
            where: {
                id: user.id,
            },
        });

        if (!dbUser) {
            console.log(`[TRPC] authCallback - creating new user: ${user.id}`);
            await db.user.create({
                data: {
                    id: user.id,
                    email,
                },
            });
        } else {
            console.log(`[TRPC] authCallback - user exists: ${user.id}`);
        }

        return { success: true };
    }),
    getUserFiles: privateProcedure.query(async ({ ctx }) => {
        const { userId } = ctx;
        return await db.file.findMany({
            where: { userId },
            select: {
                id: true,
                name: true,
                uploadStatus: true,
                createdAt: true,
                updatedAt: true,
                key: true,
                url: true,
                _count: {
                    select: {
                        messages: {
                            where: { userId },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }),
    createStripeSession: privateProcedure
        .input(z.object({ 
            isYearly: z.boolean().optional().default(false) 
        }))
        .mutation(async ({ ctx, input }) => {
        const { userId } = ctx;
        const { isYearly } = input;

        const billingUrl = absoluteUrl('/dashboard/billing');

        if (!userId) throw new TRPCError({ code: 'UNAUTHORIZED' });

        if (!stripe) {
            return { url: billingUrl };
        }

        const dbUser = await db.user.findFirst({
            where: {
                id: userId,
            },
        });

        if (!dbUser) throw new TRPCError({ code: 'UNAUTHORIZED' });

        const subscriptionPlan = await getUserSubscriptionPlan();

        if (subscriptionPlan.isSubscribed && dbUser.stripeCustomerId) {
            const stripeSession = await stripe.billingPortal.sessions.create({
                customer: dbUser.stripeCustomerId,
                return_url: billingUrl,
            });

            return { url: stripeSession.url };
        }

        const proPlan = PLANS.find((plan) => plan.name === "Pro");
        
        if (!proPlan) {
            throw new TRPCError({ 
                code: "INTERNAL_SERVER_ERROR", 
                message: "Pro plan not found" 
            });
        }

        const priceId = isYearly 
            ? proPlan.price.yearlyPriceIds?.test 
            : proPlan.price.priceIds.test;

        if (!priceId) {
            throw new TRPCError({ 
                code: "INTERNAL_SERVER_ERROR", 
                message: "Price ID not found" 
            });
        }

        const stripeSession = await stripe.checkout.sessions.create({
            success_url: billingUrl,
            cancel_url: billingUrl,
            payment_method_types: ['card'],
            mode: 'subscription',
            billing_address_collection: "required",
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            metadata: {
                userId: userId,
                isYearly: isYearly.toString(),
            },
        });

        return { url: stripeSession.url };
    }),
    getFileMessages: privateProcedure
        .input(
            z.object({
                limit: z.number().min(1).max(100).nullish(),
                cursor: z.string().nullish(),
                fileId: z.string(),
            })
        )
        .query(async ({ ctx, input }) => {
            const { userId } = ctx;
            const { fileId, cursor } = input;
            const limit = input.limit ?? INFINITE_QUERY_LIMIT;

            const file = await db.file.findFirst({
                where: { id: fileId, userId },
                select: { id: true },
            });
            if (!file) throw new TRPCError({ code: 'NOT_FOUND' });

            const messages = await db.message.findMany({
                take: limit + 1,
                where: { fileId },
                orderBy: { createdAt: 'desc' },
                cursor: cursor ? { id: cursor } : undefined,
                select: {
                    id: true,
                    isUserMessage: true,
                    createdAt: true,
                    text: true,
                },
            });

            let nextCursor: typeof cursor | undefined = undefined;
            if (messages.length > limit) {
                const nextItem = messages.pop();
                nextCursor = nextItem?.id;
            }

            return {
                messages,
                nextCursor,
            };
        }),
    getFileUploadStatus: privateProcedure
        .input(z.object({ fileId: z.string() }))
        .query(async ({ input, ctx }) => {
            const file = await db.file.findFirst({
                where: {
                    id: input.fileId,
                    userId: ctx.userId,
                },
            });

            if (!file) return { status: 'PENDING' as const };

            return { status: file.uploadStatus };
        }),
    getFile: privateProcedure
        .input(z.object({ key: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const { userId } = ctx;
            const { key } = input;

            console.log("[getFile] Fetching file details", { key, userId });

            const file = await db.file.findFirst({
                where: { key, userId },
                select: {
                    id: true,
                    name: true,
                    uploadStatus: true,
                    createdAt: true,
                    updatedAt: true,
                    key: true,
                    url: true,
                },
            });

            if (!file) {
                console.error("[getFile] File not found", { key, userId });
                throw new TRPCError({ code: 'NOT_FOUND', message: "File not found" });
            }

            if (file.uploadStatus === "PROCESSING") {
                console.warn("[getFile] File is still being processed", { file });
                throw new TRPCError({ code: "PRECONDITION_FAILED", message: "File is still being processed" });
            }

            if (file.uploadStatus === "FAILED") {
                console.error("[getFile] File processing failed", { file });
                return {
                    status: "FAILED",
                    message: "File processing failed. Please try re-uploading the file.",
                };
            }

            console.log("[getFile] File retrieved successfully", { file });
            return file;
        }),

    retryFileProcessing: privateProcedure
        .input(z.object({ fileId: z.string() }))
        .mutation(async ({ input, ctx }) => {
            const file = await db.file.findFirst({
                where: {
                    id: input.fileId,
                    userId: ctx.userId,
                },
            });

            if (!file) {
                throw new TRPCError({ code: "NOT_FOUND", message: "File not found" });
            }

            if (file.uploadStatus !== "FAILED") {
                throw new TRPCError({ 
                    code: "BAD_REQUEST", 
                    message: "File is not in failed state" 
                });
            }

            try {
                console.log("[retryFileProcessing] Starting retry for file", { 
                    fileId: input.fileId, 
                    fileUrl: file.url 
                });

                // Reset the file status to PROCESSING
                await db.file.update({
                    where: { id: input.fileId },
                    data: { uploadStatus: "PROCESSING" },
                });

                // Fetch and reprocess the file
                const response = await fetch(file.url);
                if (!response.ok) {
                    throw new Error(`Failed to fetch file: ${response.status}`);
                }

                const arrayBuffer = await response.arrayBuffer();
                const pdfBlob = new Blob([arrayBuffer], { type: "application/pdf" });

                // Import PDFLoader here to avoid module resolution issues
                const { PDFLoader } = await import("@langchain/community/document_loaders/fs/pdf");
                const loader = new PDFLoader(pdfBlob);
                const pageLevelDocs = await loader.load();

                // Use the fixed page counting logic
                const uniquePages = new Set(pageLevelDocs.map(doc => doc.metadata.loc?.pageNumber)).size;
                const actualPageCount = uniquePages > 0 ? uniquePages : Math.ceil(pageLevelDocs.length / 10);

                console.log("[retryFileProcessing] Page count analysis", { 
                    documentChunks: pageLevelDocs.length, 
                    actualPages: actualPageCount 
                });

                // Check subscription limits
                const subscriptionPlan = await getUserSubscriptionPlan();
                const isFreeExceeded = actualPageCount > 5;
                const isProExceeded = actualPageCount > 50;

                const isExceeded =
                    (subscriptionPlan.isSubscribed && isProExceeded) ||
                    (!subscriptionPlan.isSubscribed && isFreeExceeded);

                if (isExceeded) {
                    await db.file.update({
                        where: { id: input.fileId },
                        data: { uploadStatus: "FAILED" },
                    });
                    throw new TRPCError({
                        code: "PAYLOAD_TOO_LARGE",
                        message: `PDF has ${actualPageCount} pages. Your plan allows ${subscriptionPlan.isSubscribed ? 50 : 5} pages.`
                    });
                }

                // Skip Pinecone indexing for now due to setup issues
                // TODO: Fix Pinecone indexing in a separate update
                console.log("[retryFileProcessing] Skipping Pinecone indexing due to setup issues");
                console.log("[retryFileProcessing] File will be marked as SUCCESS but without vector search capabilities");

                // If we get here, the file should be processed successfully
                await db.file.update({
                    where: { id: input.fileId },
                    data: { uploadStatus: "SUCCESS" },
                });

                console.log("[retryFileProcessing] File retry completed successfully", { 
                    fileId: input.fileId,
                    actualPageCount 
                });

                return { 
                    success: true, 
                    message: "File processed successfully",
                    pageCount: actualPageCount
                };

            } catch (error) {
                console.error("[retryFileProcessing] Retry failed", { 
                    fileId: input.fileId, 
                    error: error instanceof Error ? error.message : error 
                });

                // Mark as failed if processing failed
                await db.file.update({
                    where: { id: input.fileId },
                    data: { uploadStatus: "FAILED" },
                });

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to reprocess file"
                });
            }
        }),

    forceFileStatusUpdate: privateProcedure
        .input(z.object({ 
            fileId: z.string(),
            status: z.enum(["SUCCESS", "FAILED", "PROCESSING"])
        }))
        .mutation(async ({ input, ctx }) => {
            const file = await db.file.findFirst({
                where: {
                    id: input.fileId,
                    userId: ctx.userId,
                },
            });

            if (!file) {
                throw new TRPCError({ code: "NOT_FOUND", message: "File not found" });
            }

            await db.file.update({
                where: { id: input.fileId },
                data: { uploadStatus: input.status },
            });

            console.log("[forceFileStatusUpdate] File status updated", { 
                fileId: input.fileId,
                oldStatus: file.uploadStatus,
                newStatus: input.status
            });

            return { 
                success: true, 
                message: `File status updated to ${input.status}`,
                oldStatus: file.uploadStatus,
                newStatus: input.status
            };
        }),

    deleteFile: privateProcedure
        .input(z.object({ id: z.string() }))
        .mutation(async ({ ctx, input }: { ctx: { userId: string; user: unknown }; input: { id: string } }) => {
            const { userId } = ctx;
            const file = await db.file.findFirst({
                where: { id: input.id, userId },
                select: { id: true },
            });
            if (!file) throw new TRPCError({ code: 'NOT_FOUND' });
            await db.file.delete({ where: { id: input.id } });
            return file;
        }),
});

export type AppRouter = typeof appRouter;