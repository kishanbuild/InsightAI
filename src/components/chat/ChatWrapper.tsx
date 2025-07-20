'use client';

import { trpc } from '@/app/trpc/client';
import { ChevronLeft, Loader2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { FC } from 'react';
import { buttonVariants } from '../ui/button';
import { ChatContextProvider } from './ChatContext';
import ChatInput from './ChatInput';
import Messages from './Messages';

interface ChatWrapperProps {
    fileId: string;
}

const ChatWrapper: FC<ChatWrapperProps> = ({ fileId }) => {
    const { data, isLoading } = trpc.getFileUploadStatus.useQuery(
        { fileId },
        {
            refetchInterval: (query) => {
                const status = query.state.data?.status;
                return status === 'SUCCESS' || status === 'FAILED' ? false : 500;
            },
        }
    );

    const retryProcessing = trpc.retryFileProcessing.useMutation({
        onSuccess: () => {
            // Refetch the status to see if it's now processing
            window.location.reload();
        },
    });

    if (isLoading)
        return (
            <div className="relative min-h-full bg-zinc-50 flex divide-y divide-zinc-200 flex-col justify-between gap-2">
                <div className="flex-1 flex justify-center items-center flex-col mb-28">
                    <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 text-rose-500 animate-spin" />
                        <h3 className="font-semibold text-xl">Loading...</h3>
                        <p className="text-zinc-500 text-sm">
                            We&apos;re preparing your PDF.
                        </p>
                    </div>
                </div>
                <ChatInput isDisabled />
            </div>
        );

    if (data && data.status === 'PROCESSING')
        return (
            <div className="relative min-h-full bg-zinc-50 flex divide-y divide-zinc-200 flex-col justify-between gap-2">
                <div className="flex-1 flex justify-center items-center flex-col mb-28">
                    <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 text-rose-500 animate-spin" />
                        <h3 className="font-semibold text-xl">
                            Processing PDF...
                        </h3>
                        <p className="text-zinc-500 text-sm">
                            This won&apos;t take long.
                        </p>
                    </div>
                </div>
                <ChatInput isDisabled />
            </div>
        );

    if (data && data.status === 'FAILED')
        return (
            <div className="relative min-h-full bg-zinc-50 flex divide-y divide-zinc-200 flex-col justify-between gap-2">
                <div className="flex-1 flex justify-center items-center flex-col mb-28">
                    <div className="flex flex-col items-center gap-2">
                        <XCircle className="h-8 w-8 text-red-500" />
                        <h3 className="font-semibold text-xl">
                            PDF Processing Failed
                        </h3>
                        <p className="text-zinc-500 text-sm text-center max-w-sm">
                            There was an issue processing your PDF. This might be due to:
                            <br />• File corruption or format issues
                            <br />• Page limit exceeded (Free plan: 5 pages)
                            <br />• File size too large
                        </p>
                        <div className="flex gap-2 mt-4">
                            <button
                                onClick={() => retryProcessing.mutate({ fileId })}
                                disabled={retryProcessing.isPending}
                                className={buttonVariants({
                                    variant: 'default',
                                    className: 'bg-blue-600 hover:bg-blue-700',
                                })}
                            >
                                {retryProcessing.isPending ? (
                                    <>
                                        <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
                                        Retrying...
                                    </>
                                ) : (
                                    'Retry Processing'
                                )}
                            </button>
                            <Link
                                href="/dashboard"
                                className={buttonVariants({
                                    variant: 'secondary',
                                })}
                            >
                                <ChevronLeft className="h-3 w-3 mr-1.5" />
                                Back
                            </Link>
                        </div>
                    </div>
                </div>
                <ChatInput isDisabled />
            </div>
        );

    return (
        <ChatContextProvider fileId={fileId}>
            <div className="relative min-h-full bg-zinc-50 flex divide-y divide-zinc-200 flex-col justify-between gap-2">
                <div className="flex-1 justify-between flex flex-col mb-28">
                    <Messages fileId={fileId} />
                </div>

                <ChatInput />
            </div>
        </ChatContextProvider>
    );
};

export default ChatWrapper;