import { db } from '@/db';
import { currentUser } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import ClientPdfPage from './ClientPdfPage'; 


export default async function Page({ params }: { params: Promise<{ fileid: string }> }) {
  // Next.js 15: params is a Promise, so await it
  const { fileid } = await params;

  const user = await currentUser();
  if (!user || !user.id) {
    redirect(`/auth-callback?origin=dashboard/${fileid}`);
  }

  const file = await db.file.findFirst({
    where: {
      id: fileid,
      userId: user.id,
    },
  });

  console.log('File object:', file); // Debug log to print the file object

  if (!file) notFound();

  return <ClientPdfPage file={file} />;
}