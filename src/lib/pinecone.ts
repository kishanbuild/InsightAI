import { Pinecone } from "@pinecone-database/pinecone";

let cachedPinecone: Pinecone | null = null;

export function isPineconeConfigured(): boolean {
  const key = process.env.PINECONE_API_KEY?.trim();
  return Boolean(key && !key.includes("your_pinecone_api_key"));
}

export function getPineconeIndexName(): string {
  return process.env.PINECONE_INDEX?.trim() || "insightai";
}

export function getPineconeClient(): Pinecone {
  const apiKey = process.env.PINECONE_API_KEY?.trim();
  if (!apiKey || apiKey.includes("your_pinecone_api_key")) {
    throw new Error("PINECONE_API_KEY is not configured.");
  }

  if (!cachedPinecone) {
    cachedPinecone = new Pinecone({ apiKey });
  }
  return cachedPinecone;
}

export async function deletePineconeNamespace(namespace: string): Promise<void> {
  if (!isPineconeConfigured()) return;
  try {
    const client = getPineconeClient();
    await client.index(getPineconeIndexName()).namespace(namespace).deleteAll();
  } catch (err) {
    console.warn("[Pinecone] Best-effort namespace delete skipped:", err instanceof Error ? err.message : err);
  }
}
