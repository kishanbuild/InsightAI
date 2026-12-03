"use client";

import { trpc } from "@/app/trpc/client";
import { INFINITE_QUERY_LIMIT } from "@/config/infinte-query";
import { useMutation } from "@tanstack/react-query";
import { createContext, useRef, useState } from "react";
import { useToast } from "../ui/use-toast";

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
  addMessage: () => {},
  message: "",
  handleInputChange: () => {},
  isLoading: false,
});

interface Props {
  fileId: string;
  children: React.ReactNode;
}

export const ChatContextProvider = ({ fileId, children }: Props) => {
  const [message, setMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const utils = trpc.useUtils();
  const { toast } = useToast();
  const backupMessage = useRef("");

  const { mutate: sendMessage } = useMutation({
    mutationFn: async ({ message }: SendMessageParams) => {
      const response = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId, message }),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new Error(errorText || `Request failed (${response.status})`);
      }

      return response.body;
    },
    onMutate: async ({ message }: SendMessageParams) => {
      backupMessage.current = message;
      setMessage("");

      await utils.getFileMessages.cancel({
        fileId,
        limit: INFINITE_QUERY_LIMIT,
      });

      const previousMessages = utils.getFileMessages.getInfiniteData({
        fileId,
        limit: INFINITE_QUERY_LIMIT,
      });

      utils.getFileMessages.setInfiniteData(
        { fileId, limit: INFINITE_QUERY_LIMIT },
        (old) => {
          if (!old || old.pages.length === 0) {
            return {
              pages: [
                {
                  messages: [
                    {
                      createdAt: new Date().toISOString(),
                      id: crypto.randomUUID(),
                      text: message,
                      isUserMessage: true,
                    },
                  ],
                  nextCursor: undefined,
                },
              ],
              pageParams: [null],
            };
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
      return { previousMessages };
    },
    onError: (err, _vars, context) => {
      setMessage(backupMessage.current);
      if (context?.previousMessages) {
        utils.getFileMessages.setInfiniteData(
          { fileId, limit: INFINITE_QUERY_LIMIT },
          context.previousMessages
        );
      }
      toast({
        title: "Failed to send message",
        description:
          err instanceof Error
            ? err.message
            : "Please check your connection and try again.",
        variant: "destructive",
      });
    },
    onSuccess: async (stream: ReadableStream<Uint8Array> | null) => {
      setIsLoading(false);

      if (!stream) {
        toast({
          title: "Empty response stream",
          description: "Please refresh this page and try again.",
          variant: "destructive",
        });
        return;
      }

      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let accResponse = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          accResponse += decoder.decode(value, { stream: !done });
        }

        utils.getFileMessages.setInfiniteData(
          { fileId, limit: INFINITE_QUERY_LIMIT },
          (old) => {
            if (!old || old.pages.length === 0) return old;

            const isAiResponseCreated = old.pages.some((page) =>
              page.messages.some((m: Message) => m.id === "ai-response")
            );

            const updatedPages = old.pages.map((page, index) => {
              if (index !== 0) return page;
              const updatedMessages = isAiResponseCreated
                ? page.messages.map((m: Message) =>
                    m.id === "ai-response" ? { ...m, text: accResponse } : m
                  )
                : [
                    {
                      createdAt: new Date().toISOString(),
                      id: "ai-response",
                      text: accResponse,
                      isUserMessage: false,
                    },
                    ...page.messages,
                  ];

              return { ...page, messages: updatedMessages };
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

  const addMessage = () => {
    if (!message.trim() || isLoading) return;
    sendMessage({ message: message.trim() });
  };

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
