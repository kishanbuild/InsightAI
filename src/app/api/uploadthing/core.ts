import { PLANS } from "@/config/stripe";
import { db } from "@/db";
import { pinecone } from "@/lib/pinecone";
import { getUserSubscriptionPlan } from "@/lib/stripe";
import { currentUser } from "@clerk/nextjs/server";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/community/vectorstores/pinecone";
import { createUploadthing, type FileRouter } from "uploadthing/next";

const f = createUploadthing();

const middleware = async () => {
  console.log("[Middleware] Entered middleware function");
  try {
    const user = await currentUser();
    console.log("[Middleware] Fetched current user", { user });

    if (!user) {
      console.error("[Middleware] Unauthorized: No user found");
      throw new Error("Unauthorized");
    }

    const subscriptionPlan = await getUserSubscriptionPlan();
    console.log("[Middleware] Fetched subscription plan", { subscriptionPlan });

    return {
      userId: user.id,
      subscriptionPlan,
    };
  } catch (error) {
    console.error("[Middleware] Error occurred", { error });
    throw new Error("Error in middleware: Could not verify user subscription.");
  }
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
  console.log("[onUploadComplete] Entered upload complete handler", { metadata, file });
  const { userId, subscriptionPlan } = metadata;

  let createdFile;
  try {
    const existingFile = await db.file.findFirst({
      where: { key: file.key },
    });
    console.log("[onUploadComplete] Checked if file exists", { existingFile });

    if (existingFile) {
      console.log("[onUploadComplete] File already exists", { fileKey: file.key });
      return;
    }

    createdFile = await db.file.create({
      data: {
        key: file.key,
        name: file.name,
        userId,
        url: file.url,
        uploadStatus: "PROCESSING",
      },
    });
    console.log("[onUploadComplete] Created file in database", { createdFile });
  } catch (dbError) {
    console.error("[onUploadComplete] Database error during file creation", { dbError });
    return { status: "FAILED", reason: "Database error during file creation." };
  }

  console.log("[onUploadComplete] Starting file processing", { metadata, file });

  try {
    const response = await fetch(file.url);
    console.log("[onUploadComplete] File fetch response", { status: response.status, url: file.url });

    if (!response.ok) {
      console.error("[onUploadComplete] Failed to fetch file", { status: response.status, url: file.url });
      await db.file.update({
        where: { id: createdFile.id },
        data: { uploadStatus: "FAILED" },
      });
      return;
    }

    const arrayBuffer = await response.arrayBuffer();
    console.log("[onUploadComplete] File fetched successfully", { size: arrayBuffer.byteLength });

    const pdfBlob = new Blob([arrayBuffer], { type: "application/pdf" });
    console.log("[onUploadComplete] Converted file to Blob", { pdfBlob });

    let pageLevelDocs;
    try {
      const loader = new PDFLoader(pdfBlob);
      pageLevelDocs = await loader.load();
      console.log("[onUploadComplete] Loaded PDF into documents", { 
        totalDocs: pageLevelDocs.length,
        uniquePages: new Set(pageLevelDocs.map(doc => doc.metadata.loc?.pageNumber)).size
      });
    } catch (loaderError) {
      console.error("[onUploadComplete] Error loading PDF", { loaderError });
      await db.file.update({
        where: { id: createdFile.id },
        data: { uploadStatus: "FAILED" },
      });
      return;
    }

    if (!pageLevelDocs || pageLevelDocs.length === 0) {
      console.error("[onUploadComplete] No pages found in PDF", { pageLevelDocs });
      await db.file.update({
        where: { id: createdFile.id },
        data: { uploadStatus: "FAILED" },
      });
      return;
    }

    console.log("[onUploadComplete] Subscription plan limits", { PLANS });

    // Count actual PDF pages, not document chunks
    const uniquePages = new Set(pageLevelDocs.map(doc => doc.metadata.loc?.pageNumber)).size;
    const actualPageCount = uniquePages > 0 ? uniquePages : Math.ceil(pageLevelDocs.length / 10); // fallback estimation

    console.log("[onUploadComplete] Page count analysis", { 
      documentChunks: pageLevelDocs.length, 
      actualPages: actualPageCount 
    });

    const isProExceeded =
      actualPageCount > (PLANS.find((plan) => plan.name === "Pro")?.pagesPerPdf || 50);
    const isFreeExceeded =
      actualPageCount > (PLANS.find((plan) => plan.name === "Free")?.pagesPerPdf || 10);

    const isExceeded =
      (subscriptionPlan.isSubscribed && isProExceeded) ||
      (!subscriptionPlan.isSubscribed && isFreeExceeded);

    if (isExceeded) {
      console.error("[onUploadComplete] Upload failed due to plan limits exceeded", { 
        actualPageCount, 
        subscriptionPlan,
        isFreeExceeded,
        isProExceeded
      });
      await db.file.update({
        where: { id: createdFile.id },
        data: { uploadStatus: "FAILED" },
      });
      return;
    }

    const pineconeIndex = pinecone.Index("insightai");
    console.log("[onUploadComplete] Pinecone index initialized");

    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY!,
    });
    console.log("[onUploadComplete] OpenAI embeddings initialized");

    await PineconeStore.fromDocuments(pageLevelDocs, embeddings, {
      pineconeIndex,
      namespace: createdFile.id,
    });
    console.log("[onUploadComplete] Indexed documents in Pinecone");

    await db.file.update({
      where: { id: createdFile.id },
      data: { uploadStatus: "SUCCESS" },
    });
    console.log("[onUploadComplete] Updated file status to SUCCESS");
  } catch (error) {
    console.error("[onUploadComplete] Error during file processing", { error });
    await db.file.update({
      where: { id: createdFile.id },
      data: { uploadStatus: "FAILED" },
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
