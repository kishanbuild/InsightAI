import { INFINITE_QUERY_LIMIT } from "@/config/infinte-query";
import { db } from "@/db";
import { ingestPdfDocument } from "@/lib/pdf-ingest";
import { deletePineconeNamespace } from "@/lib/pinecone";
import { getStripePriceId, getUserSubscriptionPlan, stripe } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";
import { currentUser } from "@clerk/nextjs/server";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { privateProcedure, publicProcedure, router } from "./trpc";

export const appRouter = router({
  authCallback: publicProcedure.query(async () => {
    let user = null;
    try {
      user = await currentUser();
    } catch {
      user = null;
    }

    const email = user?.emailAddresses?.[0]?.emailAddress;
    if (!user?.id || !email) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }

    await db.user.upsert({
      where: { id: user.id },
      update: { email },
      create: {
        id: user.id,
        email,
      },
    });

    return { success: true };
  }),

  getUserFiles: privateProcedure.query(async ({ ctx }) => {
    const { userId } = ctx;
    return db.file.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        uploadStatus: true,
        errorMessage: true,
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
      orderBy: { createdAt: "desc" },
    });
  }),

  createStripeSession: privateProcedure
    .input(
      z.object({
        isYearly: z.boolean().optional().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { userId, user } = ctx;
      const { isYearly } = input;
      const billingUrl = absoluteUrl("/dashboard/billing");

      if (!stripe) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Stripe billing is not configured on this deployment.",
        });
      }

      const email = user?.emailAddresses?.[0]?.emailAddress || `${userId}@users.insightai.local`;
      const dbUser = await db.user.upsert({
        where: { id: userId },
        update: {},
        create: { id: userId, email },
      });

      const subscriptionPlan = await getUserSubscriptionPlan();

      if (subscriptionPlan.isSubscribed && dbUser.stripeCustomerId) {
        const stripeSession = await stripe.billingPortal.sessions.create({
          customer: dbUser.stripeCustomerId,
          return_url: billingUrl,
        });
        return { url: stripeSession.url };
      }

      const priceId = getStripePriceId(isYearly);
      if (!priceId) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Stripe price ID is not configured for the selected billing cycle.",
        });
      }

      const stripeSession = await stripe.checkout.sessions.create({
        success_url: billingUrl,
        cancel_url: billingUrl,
        payment_method_types: ["card"],
        mode: "subscription",
        billing_address_collection: "required",
        line_items: [{ price: priceId, quantity: 1 }],
        metadata: {
          userId,
          isYearly: String(isYearly),
        },
      });

      return { url: stripeSession.url };
    }),

  getFileMessages: privateProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).nullish(),
        cursor: z.string().nullish(),
        fileId: z.string().min(1),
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
      if (!file) throw new TRPCError({ code: "NOT_FOUND" });

      const messages = await db.message.findMany({
        take: limit + 1,
        where: { fileId },
        orderBy: { createdAt: "desc" },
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
    .input(z.object({ fileId: z.string().min(1) }))
    .query(async ({ input, ctx }) => {
      const file = await db.file.findFirst({
        where: {
          id: input.fileId,
          userId: ctx.userId,
        },
        select: {
          uploadStatus: true,
          errorMessage: true,
        },
      });

      if (!file) {
        return { status: "PENDING" as const, errorMessage: null };
      }

      return { status: file.uploadStatus, errorMessage: file.errorMessage };
    }),

  getFile: privateProcedure
    .input(z.object({ key: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const { userId } = ctx;
      const { key } = input;

      const file = await db.file.findFirst({
        where: { key, userId },
        select: {
          id: true,
          name: true,
          uploadStatus: true,
          errorMessage: true,
          createdAt: true,
          updatedAt: true,
          key: true,
          url: true,
        },
      });

      if (!file) {
        throw new TRPCError({ code: "NOT_FOUND", message: "File not found" });
      }

      if (file.uploadStatus === "PROCESSING" || file.uploadStatus === "PENDING") {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "File is still being processed",
        });
      }

      if (file.uploadStatus === "FAILED") {
        return {
          status: "FAILED" as const,
          message:
            file.errorMessage ||
            "File processing failed. Please try re-uploading the file.",
        };
      }

      return file;
    }),

  retryFileProcessing: privateProcedure
    .input(z.object({ fileId: z.string().min(1) }))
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
          message: "Only failed files can be retried.",
        });
      }

      await db.file.update({
        where: { id: file.id },
        data: { uploadStatus: "PROCESSING", errorMessage: null },
      });

      try {
        const subscriptionPlan = await getUserSubscriptionPlan();
        const result = await ingestPdfDocument({
          fileId: file.id,
          fileUrl: file.url,
          isSubscribed: subscriptionPlan.isSubscribed,
        });

        return {
          success: true,
          message: "File processed and indexed successfully.",
          pageCount: result.pageCount,
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to reprocess file";
        await db.file.update({
          where: { id: file.id },
          data: {
            uploadStatus: "FAILED",
            errorMessage: message.slice(0, 500),
          },
        });

        throw new TRPCError({
          code: "BAD_REQUEST",
          message,
        });
      }
    }),

  deleteFile: privateProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const { userId } = ctx;
      const file = await db.file.findFirst({
        where: { id: input.id, userId },
        select: { id: true },
      });

      if (!file) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      await db.file.delete({ where: { id: input.id } });
      await deletePineconeNamespace(file.id);
      return file;
    }),
});

export type AppRouter = typeof appRouter;