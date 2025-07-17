import { trpc } from '@/app/trpc/client';
import { INFINITE_QUERY_LIMIT } from '@/config/infinte-query';
import { useMutation } from '@tanstack/react-query';
import { createContext, useRef, useState } from 'react';
import { useToast } from '../ui/use-toast';

interface Message {
    createdAt: string;
    id: string;
    text: string;
    isUserMessage: boolean;
}

interface SendMessageParams {
    message: string;
}

interface StreamResponse {
    addMessage: () => void;
    message: string;
    handleInputChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
    isLoading: boolean;
}

export const ChatContext = createContext<StreamResponse>({
    addMessage: () => { },
    message: '',
    handleInputChange: () => { },
    isLoading: false,
});

interface Props {
    fileId: string;
    children: React.ReactNode;
}

export const ChatContextProvider = ({ fileId, children }: Props) => {
    const [message, setMessage] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const utils = trpc.useContext();
    const { toast } = useToast();
    const backupMessage = useRef('');

    const { mutate: sendMessage } = useMutation({
        mutationFn: async ({ message }: SendMessageParams) => {
            const response = await fetch('/api/message', {
                method: 'POST',
                body: JSON.stringify({ fileId, message }),
            });

            if (!response) {
                throw new Error('Failed to send message');
            }

            return response.body;
        },
        onMutate: async ({ message }: SendMessageParams) => {
            backupMessage.current = message;
            setMessage('');

            await utils.getFileMessages.cancel();

            const previousMessages = utils.getFileMessages.getInfiniteData();

            utils.getFileMessages.setInfiniteData(
                { fileId, limit: INFINITE_QUERY_LIMIT },
                (old) => {
                    if (!old) {
                        return { pages: [], pageParams: [] };
                    }

                    const newPages = [...old.pages];
                    const latestPage = { ...newPages[0] };

                    latestPage.messages = [
                        {
                            createdAt: new Date().toISOString(),
                            id: crypto.randomUUID(),
                            text: message,
                            isUserMessage: true,
                        },
                        ...latestPage.messages,
                    ];

                    newPages[0] = latestPage;

                    return { ...old, pages: newPages };
                }
            );

            setIsLoading(true);

            return {
                previousMessages:
                    previousMessages?.pages.flatMap((page) => page.messages) ?? [],
            };
        },
        onError: (_: unknown, __: unknown, context: { previousMessages: Message[] } | undefined) => {
            setMessage(backupMessage.current);
            utils.getFileMessages.setData(
                { fileId },
                { messages: context?.previousMessages ?? [] }
            );
        },

        onSuccess: async (stream: ReadableStream<Uint8Array> | null) => {
            setIsLoading(false);

            if (!stream) {
                return toast({
                    title: 'There was a problem sending this message',
                    description: 'Please refresh this page and try again',
                    variant: 'destructive',
                });
            }

            const reader = stream.getReader();
            const decoder = new TextDecoder();
            let done = false;
            let accResponse = '';

            while (!done) {
                const { value, done: doneReading } = await reader.read();
                done = doneReading;
                const chunkValue = decoder.decode(value);
                accResponse += chunkValue;

                utils.getFileMessages.setInfiniteData(
                    { fileId, limit: INFINITE_QUERY_LIMIT },
                    (old) => {
                        if (!old) return { pages: [], pageParams: [] };

                        const isAiResponseCreated = old.pages.some((page) =>
                            page.messages.some((message: Message) => message.id === 'ai-response')
                        );

                        const updatedPages = old.pages.map((page, index) => {
                            if (index === 0) {
                                const updatedMessages = isAiResponseCreated
                                    ? page.messages.map((message: Message) =>
                                        message.id === 'ai-response'
                                            ? { ...message, text: accResponse }
                                            : message
                                    )
                                    : [
                                        {
                                            createdAt: new Date().toISOString(),
                                            id: 'ai-response',
                                            text: accResponse,
                                            isUserMessage: false,
                                        },
                                        ...page.messages,
                                    ];

                                return { ...page, messages: updatedMessages };
                            }
                            return page;
                        });

                        return { ...old, pages: updatedPages };
                    }
                );
            }
        },
        onSettled: async () => {
            setIsLoading(false);
            await utils.getFileMessages.invalidate({ fileId });
        },
    });

    const addMessage = () => sendMessage({ message });

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setMessage(e.target.value);
    };

    return (
        <ChatContext.Provider
            value={{
                addMessage,
                message,
                handleInputChange,
                isLoading,
            }}
        >
            {children}
        </ChatContext.Provider>
    );
};
