import { db } from "@/db";
import { getOpenAIClient, isOpenAiConfigured } from "@/lib/openai";
import {
  getPineconeClient,
  getPineconeIndexName,
  isPineconeConfigured,
} from "@/lib/pinecone";
import { createRateLimiter } from "@/lib/security";
import { sendMessageValidator } from "@/lib/validators/sendMessageValidator";
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

const limiter = createRateLimiter(20, 60_000);

export const POST = async (req: NextRequest) => {
  let user = null;
  try {
    user = await currentUser();
  } catch {
    user = null;
  }

  const userId = user?.id;
  if (!userId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const rateCheck = limiter.check(userId);
  if (!rateCheck.allowed) {
    return new Response("Rate limit exceeded. Please slow down.", {
      status: 429,
      headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid JSON payload", { status: 400 });
  }

  const parsed = sendMessageValidator.safeParse(body);
  if (!parsed.success) {
    return new Response(parsed.error.issues[0]?.message || "Invalid request", {
      status: 400,
    });
  }

  const { fileId, message } = parsed.data;

  const file = await db.file.findFirst({
    where: {
      id: fileId,
      userId,
    },
    select: {
      id: true,
      uploadStatus: true,
    },
  });

  if (!file) {
    return new Response("Document not found", { status: 404 });
  }

  if (file.uploadStatus !== "SUCCESS") {
    return new Response("Document is not ready for querying yet", {
      status: 409,
    });
  }

  if (!isOpenAiConfigured() || !isPineconeConfigured()) {
    return new Response("AI services are not configured.", { status: 503 });
  }

  await db.message.create({
    data: {
      text: message,
      isUserMessage: true,
      userId,
      fileId,
    },
  });

  try {
    const openai = getOpenAIClient();
    const pineconeIndex = getPineconeClient().index(getPineconeIndexName());

    const queryEmbedding = await openai.embeddings.create({
      model: "text-embedding-ada-002",
      input: message,
    });

    const queryVector = queryEmbedding.data[0]?.embedding;
    if (!queryVector) {
      return new Response("Failed to embed query.", { status: 500 });
    }

    const searchResult = await pineconeIndex.namespace(file.id).query({
      vector: queryVector,
      topK: 4,
      includeMetadata: true,
    });

    // Fetch the most recent 6 messages in chronological order
    const recentDesc = await db.message.findMany({
      where: { fileId, userId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { isUserMessage: true, text: true },
    });

    const formattedPrevMessages = recentDesc
      .reverse()
      .map((msg) =>
        `${msg.isUserMessage ? "User" : "Assistant"}: ${msg.text}`
      )
      .join("\n");

    const contextText = (searchResult.matches || [])
      .map((match) => {
        const meta = (match.metadata || {}) as Record<string, unknown>;
        const text = typeof meta.text === "string" ? meta.text : "";
        const rawPage = meta.pageNumber ?? meta["loc.pageNumber"];
        const page = typeof rawPage === "number" ? rawPage : undefined;
        if (!text) return "";
        return page ? `[Page ${page}] ${text}` : text;
      })
      .filter(Boolean)
      .join("\n\n");

    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      stream: true,
      messages: [
        {
          role: "system",
          content:
            "Use the provided PDF context excerpts (and conversation history if relevant) to answer in clear Markdown. Cite page numbers when present in the context. If the answer is not contained in the context, state that clearly without fabricating facts.",
        },
        {
          role: "user",
          content: `CONVERSATION HISTORY:\n${formattedPrevMessages}\n\nPDF CONTEXT:\n${contextText}\n\nUSER QUESTION: ${message}`,
        },
      ],
    });

    const encoder = new TextEncoder();
    let fullResponse = "";

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const part of stream) {
            const token = part.choices[0]?.delta?.content || "";
            if (token) {
              fullResponse += token;
              controller.enqueue(encoder.encode(token));
            }
          }

          if (fullResponse.trim()) {
            await db.message.create({
              data: {
                text: fullResponse,
                isUserMessage: false,
                fileId,
                userId,
              },
            });
          }

          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[Message API] Query error:", error instanceof Error ? error.message : error);
    return new Response("Failed to generate AI response.", { status: 500 });
  }
};
