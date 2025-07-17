import ChatWrapper from "@/components/chat/ChatWrapper";
import { db } from "@/db";
import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";

import ClientWrapper from "./ClientWrapper";

type PageProps = {
  params: { fileid: string };
  searchParams?: { [key: string]: string | string[] | undefined };
};

export default async function Page(props: PageProps) {
  const { params } = props;
  try {
    const { fileid } = params;

    if (!fileid) {
      console.error("[Page] Missing or invalid params", { params });
      throw new Error("Invalid file ID");
    }

    console.log("[Page] Received file ID", { fileid });

    const session = await auth();
    if (!session) {
      console.error("[Page] No session found");
      redirect("/auth-callback?origin=dashboard");
    }

    const userId = session.userId;
    if (!userId) {
      console.error("[Page] No user ID found in session");
      redirect("/auth-callback?origin=dashboard");
    }

    const dbUser = await db.user.findFirst({
      where: { id: userId },
    });
    if (!dbUser) {
      console.error("[Page] User not found in database", { userId });
      redirect("/auth-callback?origin=dashboard");
    }

    const file = await db.file.findFirst({
      where: { id: fileid, userId },
    });
    if (!file) {
      console.error("[Page] File not found in database", { fileid, userId });
      notFound();
    }

    console.log("[Page] File found", { file });

    const fileUrl = file.url;

    return (
      <div className="flex-1 justify-between flex flex-col h-[calc(100vh-3.5rem)]">
        <div className="mx-auto w-full max-w-8xl grow lg:flex xl:px-2">
          <div className="flex-1 xl:flex">
            <div className="px-4 py-6 sm:px-6 lg:pl-8 xl:flex-1 xl:pl-6">
              <ClientWrapper fileUrl={fileUrl} />
            </div>
          </div>

          <div className="shrink-0 flex-[0.75] border-t border-gray-200 lg:w-96 lg:border-l lg:border-t-0">
            <ChatWrapper fileId={file.id} />
          </div>
        </div>
      </div>
    );
  } catch (error: unknown) {
    console.error("[Page] Error occurred", { error });
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-4">
        <h1 className="text-2xl font-bold text-red-600 mb-2">Error Loading File</h1>
        <p className="text-zinc-700">{errorMessage}</p>
        <p className="text-sm text-zinc-500 mt-4">Please try again later.</p>
      </div>
    );
  }
}
