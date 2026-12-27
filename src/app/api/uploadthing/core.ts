import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { getSessionUser, ensureUser } from "@/lib/auth";
import { getUserSubscriptionPlan } from "@/config/stripe";
import { PLAN_LIMITS } from "@/lib/pdf-limits";
import { assertCanUpload } from "@/lib/usage";
import { db } from "@/db";
import { files } from "@/db/schema";
import { ingestPdf, PdfIngestError } from "@/lib/pdf-ingest";
import { createId } from "@/lib/utils";

const f = createUploadthing();

async function uploadMiddleware(requiredPlan?: "pro") {
  const session = await getSessionUser();
  if (!session) {
    throw new UploadThingError("Sign in to upload documents");
  }

  await ensureUser(session.id, session.email);
  const [usage, subscription] = await Promise.all([
    assertCanUpload(session.id),
    getUserSubscriptionPlan(session.id),
  ]);

  if (requiredPlan === "pro" && !subscription.isPro) {
    throw new UploadThingError("This upload route requires InsightAI Pro");
  }

  return {
    userId: session.id,
    email: session.email,
    plan: subscription.plan,
    remaining: usage.remaining,
    maxBytes: PLAN_LIMITS[subscription.plan].maxFileSizeMB * 1024 * 1024,
  };
}

async function onUploadComplete({
  metadata,
  file,
}: {
  metadata: { userId: string };
  file: {
    name: string;
    url: string;
    ufsUrl?: string;
    key: string;
    size: number;
  };
}) {
  const fileId = createId("file");
  const now = new Date();
  await db.insert(files).values({
    id: fileId,
    name: file.name,
    url: file.ufsUrl ?? file.url,
    key: file.key,
    userId: metadata.userId,
    uploadStatus: "PROCESSING",
    createdAt: now,
    updatedAt: now,
  });

  let indexed = false;
  let indexError: string | null = null;
  try {
    await ingestPdf({ fileId, url: file.ufsUrl ?? file.url });
    indexed = true;
  } catch (error) {
    console.error("[uploadthing] ingestion failed", error);
    indexError =
      error instanceof PdfIngestError && error.code !== "EMBEDDING_FAILED"
        ? error.message
        : "Indexing failed. Check the document or retry from the library.";
  }

  return { fileId, uploadedBy: metadata.userId, indexed, indexError };
}

export const ourFileRouter = {
  freePdfUploader: f({ pdf: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(() => uploadMiddleware())
    .onUploadComplete(onUploadComplete),

  proPdfUploader: f({ pdf: { maxFileSize: "16MB", maxFileCount: 1 } })
    .middleware(() => uploadMiddleware("pro"))
    .onUploadComplete(onUploadComplete),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;