import { db } from "@/db";
import { getPlanLimits } from "@/lib/pdf-limits";
import { ingestPdfDocument } from "@/lib/pdf-ingest";
import { getUserSubscriptionPlan } from "@/lib/stripe";
import { currentUser } from "@clerk/nextjs/server";
import { createUploadthing, type FileRouter } from "uploadthing/next";

const f = createUploadthing();

const middleware = async () => {
  const user = await currentUser();
  if (!user?.id) {
    throw new Error("Unauthorized");
  }

  const subscriptionPlan = await getUserSubscriptionPlan();
  const limits = getPlanLimits(subscriptionPlan.isSubscribed);

  if (limits.quota > 0) {
    const existingCount = await db.file.count({
      where: { userId: user.id },
    });
    if (existingCount >= limits.quota) {
      throw new Error(
        `Document quota reached (${limits.quota} files on ${limits.planName} plan).`
      );
    }
  }

  return {
    userId: user.id,
    isSubscribed: subscriptionPlan.isSubscribed,
  };
};

const onUploadComplete = async ({
  metadata,
  file,
}: {
  metadata: Awaited<ReturnType<typeof middleware>>;
  file: {
    key: string;
    name: string;
    url: string;
  };
}) => {
  const { userId, isSubscribed } = metadata;

  const existingFile = await db.file.findFirst({
    where: { key: file.key },
    select: { id: true },
  });

  if (existingFile) {
    return;
  }

  const createdFile = await db.file.create({
    data: {
      key: file.key,
      name: file.name,
      userId,
      url: file.url,
      uploadStatus: "PROCESSING",
    },
  });

  try {
    await ingestPdfDocument({
      fileId: createdFile.id,
      fileUrl: file.url,
      isSubscribed,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process PDF document.";
    console.error("[UploadThing] Ingestion failed:", {
      fileId: createdFile.id,
      reason: message,
    });
    await db.file.update({
      where: { id: createdFile.id },
      data: {
        uploadStatus: "FAILED",
        errorMessage: message.slice(0, 500),
      },
    });
  }
};

export const ourFileRouter: FileRouter = {
  freePlanUploader: f({ pdf: { maxFileSize: "4MB" } })
    .middleware(middleware)
    .onUploadComplete(onUploadComplete),

  proPlanUploader: f({ pdf: { maxFileSize: "16MB" } })
    .middleware(middleware)
    .onUploadComplete(onUploadComplete),
};

export type OurFileRouter = typeof ourFileRouter;
