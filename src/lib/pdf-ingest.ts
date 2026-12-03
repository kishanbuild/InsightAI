import { db } from "@/db";
import { getOpenAIClient } from "@/lib/openai";
import { chunkText } from "@/lib/pdf-chunks";
import { getPlanLimits, isPageLimitExceeded } from "@/lib/pdf-limits";
import { getPineconeClient, getPineconeIndexName } from "@/lib/pinecone";
import { assertTrustedPdfUrl } from "@/lib/security";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

export interface IngestPdfParams {
  fileId: string;
  fileUrl: string;
  isSubscribed: boolean;
}

interface ExtractedPage {
  pageNumber: number;
  text: string;
}

const EMBEDDING_MODEL = "text-embedding-ada-002";
const EMBED_BATCH_SIZE = 64;
const UPSERT_BATCH_SIZE = 100;

export async function ingestPdfDocument({
  fileId,
  fileUrl,
  isSubscribed,
}: IngestPdfParams): Promise<{ pageCount: number; chunkCount: number }> {
  const extraHosts = (process.env.ALLOWED_DOCUMENT_HOSTS || "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);

  const safeUrl = assertTrustedPdfUrl(fileUrl, extraHosts);

  const response = await fetch(safeUrl.toString(), {
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Storage server responded with status ${response.status}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  const pages: ExtractedPage[] = [];
  let pageCounter = 0;

  const parsedPdf = await pdfParse(buffer, {
    pagerender: async (pageData) => {
      pageCounter += 1;
      const textContent = await pageData.getTextContent();
      const parts: string[] = [];
      let lastY: number | undefined;

      for (const item of textContent.items) {
        const y = item.transform?.[5];
        if (lastY !== undefined && y !== undefined && Math.abs(lastY - y) > 2) {
          parts.push(`\n${item.str}`);
        } else {
          parts.push(item.str);
        }
        lastY = y;
      }

      const pageText = parts.join(" ").replace(/[ \t]+/g, " ").trim();
      if (pageText) {
        pages.push({ pageNumber: pageCounter, text: pageText });
      }
      return pageText;
    },
  });

  const actualPageCount = parsedPdf.numpages || pages.length;
  if (actualPageCount === 0 || pages.length === 0) {
    throw new Error("PDF contains no extractable text pages.");
  }

  const limits = getPlanLimits(isSubscribed);
  if (isPageLimitExceeded(actualPageCount, limits.pagesPerPdf)) {
    throw new Error(
      `PDF has ${actualPageCount} pages, exceeding your ${limits.planName} plan limit (${limits.pagesPerPdf} pages).`
    );
  }

  const chunks: Array<{ pageNumber: number; text: string }> = [];
  for (const page of pages) {
    for (const segment of chunkText(page.text)) {
      chunks.push({ pageNumber: page.pageNumber, text: segment });
    }
  }

  if (chunks.length === 0) {
    throw new Error("PDF contains no extractable text chunks.");
  }

  const openai = getOpenAIClient();
  const pineconeNamespace = getPineconeClient()
    .index(getPineconeIndexName())
    .namespace(fileId);

  const vectors: Array<{
    id: string;
    values: number[];
    metadata: {
      text: string;
      pageNumber: number;
      "loc.pageNumber": number;
    };
  }> = [];

  for (let i = 0; i < chunks.length; i += EMBED_BATCH_SIZE) {
    const batch = chunks.slice(i, i + EMBED_BATCH_SIZE);
    const embResponse = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch.map((c) => c.text),
    });

    for (let j = 0; j < batch.length; j += 1) {
      const chunk = batch[j];
      const values = embResponse.data[j]?.embedding;
      if (!values || !chunk) continue;

      vectors.push({
        id: `${fileId}-chunk-${i + j}`,
        values,
        metadata: {
          text: chunk.text,
          pageNumber: chunk.pageNumber,
          "loc.pageNumber": chunk.pageNumber,
        },
      });
    }
  }

  for (let i = 0; i < vectors.length; i += UPSERT_BATCH_SIZE) {
    await pineconeNamespace.upsert(vectors.slice(i, i + UPSERT_BATCH_SIZE));
  }

  await db.file.update({
    where: { id: fileId },
    data: {
      uploadStatus: "SUCCESS",
      errorMessage: null,
    },
  });

  return { pageCount: actualPageCount, chunkCount: chunks.length };
}
