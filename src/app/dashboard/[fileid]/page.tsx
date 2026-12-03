import { db } from "@/db";
import { currentUser } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import ClientPdfPage from "./ClientPdfPage";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
}: {
  params: Promise<{ fileid: string }>;
}) {
  const { fileid } = await params;

  let user = null;
  try {
    user = await currentUser();
  } catch {
    user = null;
  }

  if (!user?.id) {
    redirect(`/auth-callback?origin=dashboard/${fileid}`);
  }

  const file = await db.file.findFirst({
    where: {
      id: fileid,
      userId: user.id,
    },
    select: {
      id: true,
      url: true,
    },
  });

  if (!file) notFound();

  return <ClientPdfPage file={file} />;
}