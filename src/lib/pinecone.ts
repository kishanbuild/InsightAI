// lib/pinecone.ts
import { Pinecone } from '@pinecone-database/pinecone';

const apiKey = process.env.PINECONE_API_KEY;

if (!apiKey) {
  throw new Error("Missing Pinecone API key in environment variables");
}

export const pinecone = new Pinecone({ apiKey });
