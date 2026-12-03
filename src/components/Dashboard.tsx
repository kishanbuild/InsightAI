"use client";

import { trpc } from "@/app/trpc/client";
import type { getUserSubscriptionPlan } from "@/lib/stripe";
import { format } from "date-fns";
import {
  FileText,
  Ghost,
  Loader2,
  MessageSquare,
  Plus,
  Trash,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Skeleton from "react-loading-skeleton";
import UploadButton from "./UploadButton";
import { Button } from "./ui/button";
import { useToast } from "./ui/use-toast";

type UserFileSummary = {
  id: string;
  name: string;
  uploadStatus: "PENDING" | "PROCESSING" | "FAILED" | "SUCCESS";
  errorMessage?: string | null;
  createdAt: string;
  _count: { messages: number };
};

const Dashboard = ({
  subscriptionPlan,
}: {
  subscriptionPlan: Awaited<ReturnType<typeof getUserSubscriptionPlan>>;
}) => {
  const [currentlyDeletingFile, setCurrentlyDeletingFile] = useState<
    string | null
  >(null);

  const { toast } = useToast();
  const utils = trpc.useUtils();

  const { data: files, isLoading } = trpc.getUserFiles.useQuery();

  const { mutate: deleteFile } = trpc.deleteFile.useMutation({
    onMutate: ({ id }) => setCurrentlyDeletingFile(id),
    onSuccess: () => utils.getUserFiles.invalidate(),
    onError: (err) => {
      toast({
        title: "Could not delete file",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    },
    onSettled: () => setCurrentlyDeletingFile(null),
  });

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 md:p-10">
      <div className="mt-8 flex flex-col items-start justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:gap-0">
        <div>
          <h1 className="font-bold text-4xl sm:text-5xl text-foreground">
            My Files
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Plan: <span className="font-medium text-foreground">{subscriptionPlan.name}</span>
          </p>
        </div>
        <UploadButton isSubscribed={subscriptionPlan.isSubscribed} />
      </div>

      {files?.length ? (
        <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...(files as UserFileSummary[])]
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
            .map((file) => (
              <li
                key={file.id}
                className="col-span-1 divide-y divide-border rounded-xl border border-border bg-card text-card-foreground shadow-sm transition hover:shadow-md"
              >
                <Link
                  href={`/dashboard/${file.id}`}
                  className="flex flex-col gap-2"
                >
                  <div className="pt-6 px-6 pb-4 flex w-full items-center justify-between space-x-4">
                    <div className="h-10 w-10 flex-shrink-0 rounded-full bg-gradient-to-tr from-[#7182ff] via-[#54e7a3] to-[#3cff52] flex items-center justify-center text-zinc-950">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="truncate text-base font-medium text-foreground">
                        {file.name}
                      </h3>
                      <span
                        className={`inline-block mt-1 text-xs font-medium ${
                          file.uploadStatus === "SUCCESS"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : file.uploadStatus === "FAILED"
                            ? "text-destructive"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {file.uploadStatus}
                      </span>
                    </div>
                  </div>
                </Link>
                <div className="px-6 grid grid-cols-3 place-items-center py-3 gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Plus className="h-4 w-4" />
                    {format(new Date(file.createdAt), "MMM yyyy")}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MessageSquare className="h-4 w-4" />
                    {file._count.messages}
                  </div>
                  <Button
                    size="sm"
                    className="w-full"
                    variant="destructive"
                    disabled={currentlyDeletingFile === file.id}
                    aria-label={`Delete ${file.name}`}
                    onClick={() => deleteFile({ id: file.id })}
                  >
                    {currentlyDeletingFile === file.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </li>
            ))}
        </ul>
      ) : isLoading ? (
        <Skeleton height={100} className="my-4" count={3} />
      ) : (
        <div className="mt-16 flex flex-col items-center gap-2 text-center py-12">
          <Ghost className="h-8 w-8 text-muted-foreground" />
          <h3 className="font-semibold text-xl text-foreground">
            Pretty empty around here
          </h3>
          <p className="text-muted-foreground text-sm">
            Upload your first PDF to start chatting with it.
          </p>
        </div>
      )}
    </main>
  );
};

export default Dashboard;
