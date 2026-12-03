"use client";

import { trpc } from "@/app/trpc/client";
import { ChevronLeft, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { FC } from "react";
import { buttonVariants } from "../ui/button";
import { useToast } from "../ui/use-toast";
import { ChatContextProvider } from "./ChatContext";
import ChatInput from "./ChatInput";
import Messages from "./Messages";

interface ChatWrapperProps {
  fileId: string;
}

const ChatWrapper: FC<ChatWrapperProps> = ({ fileId }) => {
  const utils = trpc.useUtils();
  const { toast } = useToast();

  const { data, isLoading } = trpc.getFileUploadStatus.useQuery(
    { fileId },
    {
      refetchInterval: (query) => {
        const status = query.state.data?.status;
        return status === "SUCCESS" || status === "FAILED" ? false : 750;
      },
    }
  );

  const retryProcessing = trpc.retryFileProcessing.useMutation({
    onSuccess: async () => {
      await utils.getFileUploadStatus.invalidate({ fileId });
      toast({
        title: "Document ready",
        description: "PDF vectors indexed cleanly. You can start chatting.",
      });
    },
    onError: (err) => {
      toast({
        title: "Retry failed",
        description: err.message || "Could not reprocess document.",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="relative min-h-full bg-muted/30 flex divide-y divide-border flex-col justify-between gap-2 rounded-lg">
        <div className="flex-1 flex justify-center items-center flex-col mb-28">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 text-rose-500 animate-spin" />
            <h3 className="font-semibold text-xl text-foreground">Loading...</h3>
            <p className="text-muted-foreground text-sm">
              Preparing your PDF workspace.
            </p>
          </div>
        </div>
        <ChatInput isDisabled />
      </div>
    );
  }

  if (data && (data.status === "PROCESSING" || data.status === "PENDING")) {
    return (
      <div className="relative min-h-full bg-muted/30 flex divide-y divide-border flex-col justify-between gap-2 rounded-lg">
        <div className="flex-1 flex justify-center items-center flex-col mb-28">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 text-rose-500 animate-spin" />
            <h3 className="font-semibold text-xl text-foreground">
              Processing PDF...
            </h3>
            <p className="text-muted-foreground text-sm">
              Indexing embeddings into Pinecone.
            </p>
          </div>
        </div>
        <ChatInput isDisabled />
      </div>
    );
  }

  if (data && data.status === "FAILED") {
    return (
      <div className="relative min-h-full bg-muted/30 flex divide-y divide-border flex-col justify-between gap-2 rounded-lg">
        <div className="flex-1 flex justify-center items-center flex-col mb-28 px-4">
          <div className="flex flex-col items-center gap-2 text-center">
            <XCircle className="h-8 w-8 text-destructive" />
            <h3 className="font-semibold text-xl text-foreground">
              PDF Processing Failed
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              {data.errorMessage ||
                "We couldn't index this PDF. Ensure the document contains extractable text and fits within your plan page limits."}
            </p>
            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={() => retryProcessing.mutate({ fileId })}
                disabled={retryProcessing.isPending}
                className={buttonVariants({
                  variant: "default",
                })}
              >
                {retryProcessing.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Retrying...
                  </>
                ) : (
                  "Retry Processing"
                )}
              </button>
              <Link
                href="/dashboard"
                className={buttonVariants({ variant: "secondary" })}
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-1.5" />
                Back
              </Link>
            </div>
          </div>
        </div>
        <ChatInput isDisabled />
      </div>
    );
  }

  return (
    <ChatContextProvider fileId={fileId}>
      <div className="relative min-h-full bg-muted/20 flex divide-y divide-border flex-col justify-between gap-2 rounded-lg">
        <div className="flex-1 justify-between flex flex-col mb-28">
          <Messages fileId={fileId} />
        </div>
        <ChatInput />
      </div>
    </ChatContextProvider>
  );
};

export default ChatWrapper;