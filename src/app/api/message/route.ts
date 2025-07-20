import { db } from '@/db';
import { openai } from '@/lib/openai';
import { pinecone } from '@/lib/pinecone';
import { sendMessageValidator } from '@/lib/validators/sendMessageValidator';
import { currentUser } from '@clerk/nextjs/server';
import { NextRequest } from 'next/server';
import { OpenAIEmbeddings } from '@langchain/openai';
import { PineconeStore } from '@langchain/community/vectorstores/pinecone';

export const runtime = 'nodejs';

interface MessageType {
    isUserMessage: boolean;
    text: string;
}

interface FormattedMessage {
    role: 'user' | 'assistant';
    content: string;
}

export const POST = async (req: NextRequest) => {
    const body = await req.json();

    const user = await currentUser();
    const userId = user?.id;

    if (!userId) return new Response('Unauthorized', { status: 401 });

    const { fileId, message } = sendMessageValidator.parse(body);

    const file = await db.file.findFirst({
        where: {
            id: fileId,
            userId,
        },
    });

    if (!file) return new Response('Not Found', { status: 404 });

    await db.message.create({
        data: {
            text: message,
            isUserMessage: true,
            userId,
            fileId,
        },
    });

    const embeddings = new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
    });

    const pineconeIndex = pinecone.Index('insightai');

    const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
        pineconeIndex,
        namespace: file.id,
    });

    const results = await vectorStore.similaritySearch(message, 4);

    const prevMessages = await db.message.findMany({
        where: {
            fileId,
        },
        orderBy: {
            createdAt: 'asc',
        },
        take: 6,
    });

    const formattedPrevMessages = prevMessages.map((msg: MessageType) => ({
        role: msg.isUserMessage ? ('user' as const) : ('assistant' as const),
        content: msg.text,
    }));

    const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0,
        stream: false,
        messages: [
            {
                role: 'system',
                content:
                    'Use the following pieces of context (or previous conversaton if needed) to answer the users question in markdown format.',
            },
            {
                role: 'user',
                content: `Use the following pieces of context (or previous conversaton if needed) to answer the users question in markdown format. \nIf you don't know the answer, just say that you don't know, don't try to make up an answer.\n\n----------------\n\nPREVIOUS CONVERSATION:\n${formattedPrevMessages.map((message: FormattedMessage) => {
                    if (message.role === 'user') return `User: ${message.content}\n`;
                    return `Assistant: ${message.content}\n`;
                })}\n\n----------------\n\nCONTEXT:\n${results.map((r: { pageContent: string }) => r.pageContent).join('\n\n')}\n\nUSER INPUT: ${message}`,
            },
        ],
    });

    await db.message.create({
        data: {
            text: completion.choices[0]?.message?.content ?? '',
            isUserMessage: false,
            fileId,
            userId,
        },
    });

    return new Response(JSON.stringify({ text: completion.choices[0]?.message?.content ?? '' }), { status: 200 });
};