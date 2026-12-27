import { Pinecone } from "@pinecone-database/pinecone";

export const PINECONE_INDEX_NAME =
  process.env.PINECONE_INDEX?.trim() || "insightai";

let client: Pinecone | null = null;

export function hasPinecone(): boolean {
  return Boolean(process.env.PINECONE_API_KEY);
}

export function getPinecone(): Pinecone {
  if (!process.env.PINECONE_API_KEY) {
    throw new Error("PINECONE_API_KEY is not configured");
  }
  if (!client) {
    client = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  }
  return client;
}

export function getPineconeIndex() {
  return getPinecone().index({ name: PINECONE_INDEX_NAME });
}

export async function deletePineconeNamespace(namespace: string) {
  if (!hasPinecone()) return;
  try {
    await getPineconeIndex().namespace(namespace).deleteAll();
  } catch (error) {
    console.warn(
      `[pinecone] failed to delete namespace ${namespace}:`,
      error instanceof Error ? error.message : error,
    );
  }
}