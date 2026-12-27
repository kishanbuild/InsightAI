import "server-only";

import { db } from "@/db";
import { chunks, files, type InsightFile } from "@/db/schema";
import {
  getUserSubscriptionPlan,
  type SubscriptionPlan,
} from "@/config/stripe";
import {
  createEmbeddings,
  hasOpenAI,
} from "@/lib/openai";
import {
  deletePineconeNamespace,
  getPineconeIndex,
  hasPinecone,
} from "@/lib/pinecone";
import { chunkPages, type PageText } from "@/lib/pdf-chunks";
import { isPageLimitExceeded, PLAN_LIMITS } from "@/lib/pdf-limits";
import { assertTrustedPdfUrl } from "@/lib/security";
import { createId } from "@/lib/utils";
import { and, eq } from "drizzle-orm";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

export const MAX_REMOTE_PDF_BYTES = 16 * 1024 * 1024;

export class PdfIngestError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "FETCH_FAILED"
      | "INVALID_PDF"
      | "PAGE_LIMIT"
      | "EMPTY_DOCUMENT"
      | "EMBEDDING_FAILED" = "INVALID_PDF",
  ) {
    super(message);
    this.name = "PdfIngestError";
  }
}

async function fetchTrustedPdf(
  rawUrl: string,
  maxBytes: number,
): Promise<Buffer> {
  let current = assertTrustedPdfUrl(rawUrl);

  for (let redirects = 0; redirects < 4; redirects += 1) {
    const response = await fetch(current, {
      redirect: "manual",
      headers: { Accept: "application/pdf" },
      signal: AbortSignal.timeout(30_000),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        throw new PdfIngestError("Document redirect had no target", "FETCH_FAILED");
      }
      current = assertTrustedPdfUrl(new URL(location, current).toString());
      continue;
    }

    if (!response.ok) {
      throw new PdfIngestError(
        `Failed to fetch document (${response.status})`,
        "FETCH_FAILED",
      );
    }

    const declaredLength = Number(response.headers.get("content-length") ?? 0);
    if (declaredLength > maxBytes) {
      throw new PdfIngestError("Document exceeds the plan size limit", "FETCH_FAILED");
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > maxBytes) {
      throw new PdfIngestError("Document exceeds the plan size limit", "FETCH_FAILED");
    }
    return buffer;
  }

  throw new PdfIngestError("Too many document redirects", "FETCH_FAILED");
}

/** Extract per-page text with pdf-parse while preserving 1-based page order. */
export async function extractPdfPages(
  buffer: Buffer,
): Promise<{ pageCount: number; pages: PageText[] }> {
  const pages: string[] = [];

  let result;
  try {
    result = await pdfParse(buffer, {
      pagerender: async (pageData) => {
        const content = await pageData.getTextContent({
          normalizeWhitespace: true,
          disableCombineTextItems: false,
        });
        const text = content.items
          .map((item) => item.str ?? "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        pages.push(text);
        return text;
      },
    });
  } catch (error) {
    throw new PdfIngestError(
      `Unable to parse PDF: ${error instanceof Error ? error.message : "unknown error"}`,
      "INVALID_PDF",
    );
  }

  const pageCount = Math.max(result.numpages || 0, pages.length);
  if (pageCount === 0) {
    throw new PdfIngestError("The PDF contains no readable pages", "EMPTY_DOCUMENT");
  }

  if (pages.length === 0 && result.text?.trim()) {
    pages.push(result.text.trim());
  }
  while (pages.length < pageCount) pages.push("");

  return {
    pageCount,
    pages: pages.slice(0, pageCount).map((text, index) => ({
      page: index + 1,
      text,
    })),
  };
}

export interface IngestOptions {
  fileId: string;
  buffer?: Buffer;
  url?: string;
}

export interface IngestResult {
  fileId: string;
  pageCount: number;
  chunkCount: number;
}

async function resolveIngestPlan(userId: string): Promise<SubscriptionPlan> {
  return getUserSubscriptionPlan(userId);
}

/**
 * Shared ingestion pipeline used by both UploadThing callbacks and manual
 * `retryFileProcessing` mutations. Idempotent: re-running clears prior chunks
 * and the file's Pinecone namespace before re-indexing.
 */
export async function ingestPdf({
  fileId,
  buffer,
  url,
}: IngestOptions): Promise<IngestResult> {
  const [file] = await db.select().from(files).where(eq(files.id, fileId)).limit(1);
  if (!file) throw new PdfIngestError("File not found", "INVALID_PDF");

  try {
    await db
      .update(files)
      .set({ uploadStatus: "PROCESSING", updatedAt: new Date() })
      .where(eq(files.id, fileId));

    const plan = await resolveIngestPlan(file.userId);
    const limits = PLAN_LIMITS[plan.plan];

    const source = buffer ?? (await fetchTrustedPdf(url ?? file.url, limits.maxFileSizeMB * 1024 * 1024));
    const { pageCount, pages } = await extractPdfPages(source);

    if (isPageLimitExceeded(pageCount, limits.pagesPerPdf)) {
      throw new PdfIngestError(
        `This PDF has ${pageCount} pages. The ${plan.isPro ? "Pro" : "Free"} plan supports ${
          limits.pagesPerPdf === -1 ? "unlimited" : limits.pagesPerPdf
        } pages per document.`,
        "PAGE_LIMIT",
      );
    }

    const pageChunks = chunkPages(pages);
    const embeddings = await createEmbeddings(
      pageChunks.map((chunk) => chunk.text),
    );

    // Reset previous state so retries never duplicate vectors or rows.
    await db.delete(chunks).where(eq(chunks.fileId, fileId));
    await deletePineconeNamespace(fileId);

    if (pageChunks.length > 0) {
      const rows = pageChunks.map((chunk, index) => ({
        id: createId("chk"),
        fileId,
        page: chunk.page,
        content: chunk.text,
        embedding: embeddings[index],
      }));

      for (let index = 0; index < rows.length; index += 100) {
        await db.insert(chunks).values(rows.slice(index, index + 100));
      }

      // Pinecone is the primary ANN store when configured. The PostgreSQL
      // chunk copy remains available for key-free/local retrieval.
      if (hasPinecone() && hasOpenAI()) {
        const namespace = getPineconeIndex().namespace(fileId);
        const vectors = rows.map((row, index) => ({
          id: `${fileId}-${pageChunks[index].page}-${pageChunks[index].index}`,
          values: row.embedding ?? [],
          metadata: {
            fileId,
            page: pageChunks[index].page,
            text: pageChunks[index].text.slice(0, 1000),
          },
        }));

        for (let index = 0; index < vectors.length; index += 100) {
          await namespace.upsert({
            records: vectors.slice(index, index + 100),
          });
        }
      }
    }

    await db
      .update(files)
      .set({
        uploadStatus: "SUCCESS",
        pageCount,
        updatedAt: new Date(),
      })
      .where(eq(files.id, fileId));

    return { fileId, pageCount, chunkCount: pageChunks.length };
  } catch (error) {
    await db
      .update(files)
      .set({ uploadStatus: "FAILED", updatedAt: new Date() })
      .where(eq(files.id, fileId));

    if (error instanceof PdfIngestError) throw error;
    console.error(`[ingest] ${fileId} failed`, error);
    throw new PdfIngestError(
      "Indexing failed. Check the document or retry from the library.",
      "EMBEDDING_FAILED",
    );
  }
}

export interface RetrievedChunk {
  text: string;
  page: number;
  score: number;
}

/** Retrieve top-k context for a file, using Pinecone or local cosine search. */
export async function retrieveContext(
  file: InsightFile,
  query: string,
  topK = 4,
): Promise<RetrievedChunk[]> {
  if (hasPinecone() && hasOpenAI()) {
    try {
      const { createEmbedding } = await import("@/lib/openai");
      const vector = await createEmbedding(query);
      const result = await getPineconeIndex()
        .namespace(file.id)
        .query({
          vector,
          topK,
          includeMetadata: true,
        });

      const matches = (result.matches ?? [])
        .map((match) => ({
          text: String(match.metadata?.text ?? ""),
          page: Number(match.metadata?.page ?? 1),
          score: match.score ?? 0,
        }))
        .filter((match) => match.text);

      if (matches.length > 0) return matches;
    } catch (error) {
      console.warn("[retrieve] pinecone query failed, falling back", error);
    }
  }

  const rows = await db
    .select()
    .from(chunks)
    .where(eq(chunks.fileId, file.id));

  if (rows.length === 0) return [];

  const { createEmbedding, cosineSimilarity } = await import("@/lib/openai");
  const queryEmbedding = await createEmbedding(query);

  return rows
    .map((row) => ({
      text: row.content,
      page: row.page,
      score: row.embedding
        ? cosineSimilarity(queryEmbedding, row.embedding)
        : 0,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function deleteFileChunks(fileId: string) {
  await db.delete(chunks).where(and(eq(chunks.fileId, fileId)));
  await deletePineconeNamespace(fileId);
}