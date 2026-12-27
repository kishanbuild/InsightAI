import { z } from "zod";
import { and, desc, eq, ilike, lt } from "drizzle-orm";
import { db } from "@/db";
import { chunks, files, messages } from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc";
import { TRPCError } from "@trpc/server";
import { deleteFileChunks, ingestPdf, PdfIngestError } from "@/lib/pdf-ingest";
import { billingRouter } from "@/server/routers/billing";
import { clerkEnabled, getSessionUser } from "@/lib/auth";
import { publicProcedure } from "@/server/trpc";
import { deletePineconeNamespace, hasPinecone } from "@/lib/pinecone";
import { getUserUsage } from "@/lib/usage";
import { deleteLocalUpload, isLocalStorageUrl, readLocalUpload } from "@/lib/storage";

const fileIdSchema = z.string().min(1).max(64);

async function ownedFile(fileId: string, userId: string) {
  const [file] = await db
    .select()
    .from(files)
    .where(eq(files.id, fileId))
    .limit(1);
  if (!file || file.userId !== userId) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Document not found" });
  }
  return file;
}

export const fileRouter = createTRPCRouter({
  getUserFiles: protectedProcedure
    .input(
      z
        .object({
          query: z.string().max(120).optional(),
          status: z.enum(["PROCESSING", "SUCCESS", "FAILED"]).optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(files.userId, ctx.user.id)];
      if (input?.query) conditions.push(ilike(files.name, `%${input.query}%`));
      if (input?.status) conditions.push(eq(files.uploadStatus, input.status));

      return db
        .select()
        .from(files)
        .where(and(...conditions))
        .orderBy(desc(files.createdAt));
    }),

  getFile: protectedProcedure
    .input(z.object({ fileId: fileIdSchema }))
    .query(async ({ ctx, input }) => {
      return ownedFile(input.fileId, ctx.user.id);
    }),

  getFileUploadStatus: protectedProcedure
    .input(z.object({ fileId: fileIdSchema }))
    .query(async ({ ctx, input }) => {
      const file = await ownedFile(input.fileId, ctx.user.id);
      return { status: file.uploadStatus, pageCount: file.pageCount ?? 0 };
    }),

  deleteFile: protectedProcedure
    .input(z.object({ id: fileIdSchema }))
    .mutation(async ({ ctx, input }) => {
      const file = await ownedFile(input.id, ctx.user.id);

      await db.delete(chunks).where(eq(chunks.fileId, file.id));
      if (hasPinecone()) await deletePineconeNamespace(file.id);
      await deleteFileChunks(file.id);
      await db.delete(files).where(eq(files.id, file.id));

      if (isLocalStorageUrl(file.url)) {
        await deleteLocalUpload(file.id).catch(() => undefined);
      }
      if (file.key && process.env.UPLOADTHING_TOKEN) {
        try {
          const { UTApi } = await import("uploadthing/server");
          await new UTApi().deleteFiles(file.key);
        } catch (error) {
          console.warn("[files] uploadthing delete failed", error);
        }
      }
      return { success: true as const };
    }),

  retryFileProcessing: protectedProcedure
    .input(z.object({ fileId: fileIdSchema }))
    .mutation(async ({ ctx, input }) => {
      const file = await ownedFile(input.fileId, ctx.user.id);
      await db
        .update(files)
        .set({ uploadStatus: "PROCESSING", updatedAt: new Date() })
        .where(eq(files.id, file.id));
      try {
        if (isLocalStorageUrl(file.url)) {
          const buffer = await readLocalUpload(file.id);
          await ingestPdf({ fileId: file.id, buffer });
        } else {
          await ingestPdf({ fileId: file.id, url: file.url });
        }
        return { success: true as const };
      } catch (error) {
        const message =
          error instanceof PdfIngestError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Indexing failed. Check the document and retry.";
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message,
        });
      }
    }),

  getFileMessages: protectedProcedure
    .input(
      z.object({
        fileId: fileIdSchema,
        limit: z.number().min(1).max(50).default(10),
        cursor: z.string().nullish(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await ownedFile(input.fileId, ctx.user.id);

      const conditions = [eq(messages.fileId, input.fileId)];
      if (input.cursor) {
        const cursorDate = new Date(input.cursor);
        if (!Number.isNaN(cursorDate.getTime())) {
          conditions.push(lt(messages.createdAt, cursorDate));
        }
      }

      const rows = await db
        .select()
        .from(messages)
        .where(and(...conditions))
        .orderBy(desc(messages.createdAt))
        .limit(input.limit + 1);

      let nextCursor: string | undefined;
      if (rows.length > input.limit) {
        const next = rows.pop();
        nextCursor = next?.createdAt.toISOString();
      }

      return {
        messages: rows.reverse(),
        nextCursor,
      };
    }),

  addMessage: protectedProcedure
    .input(
      z.object({
        fileId: fileIdSchema,
        text: z.string().min(1).max(8000),
        isUserMessage: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ownedFile(input.fileId, ctx.user.id);
      const [message] = await db
        .insert(messages)
        .values({
          id: crypto.randomUUID(),
          text: input.text,
          isUserMessage: input.isUserMessage,
          fileId: input.fileId,
          userId: ctx.user.id,
        })
        .returning();
      return message;
    }),
});

export const subscriptionRouter = createTRPCRouter({
  get: protectedProcedure.query(async ({ ctx }) => {
    return getUserUsage(ctx.user.id);
  }),

  uploadConfig: protectedProcedure.query(async ({ ctx }) => {
    const usage = await getUserUsage(ctx.user.id);
    return {
      provider: process.env.UPLOADTHING_TOKEN
        ? ("uploadthing" as const)
        : ("local" as const),
      plan: usage.plan.plan,
      maxSizeMB: usage.plan.isPro ? 16 : 4,
      remaining: usage.remaining,
    };
  }),
});

export const sessionRouter = createTRPCRouter({
  current: publicProcedure.query(async () => {
    return {
      clerkEnabled,
      session: await getSessionUser(),
    };
  }),
});

export const appRouter = createTRPCRouter({
  files: fileRouter,
  subscription: subscriptionRouter,
  billing: billingRouter,
  session: sessionRouter,
});

export type AppRouter = typeof appRouter;