import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { files } from "@/db/schema";
import { ensureUser, getSessionUser } from "@/lib/auth";
import { DocumentWorkspace } from "@/components/workspace/DocumentWorkspace";
import { isLocalStorageUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function FileWorkspacePage({ params }: { params: Promise<{ fileid: string }> }) {
  const { fileid } = await params;
  const session = await getSessionUser();
  if (!session) redirect("/");
  await ensureUser(session.id, session.email);

  const [file] = await db.select().from(files).where(and(eq(files.id, fileid), eq(files.userId, session.id))).limit(1);
  if (!file) notFound();

  return (
    <DocumentWorkspace
      file={{
        id: file.id,
        name: file.name,
        url: isLocalStorageUrl(file.url) ? `/api/file/${file.id}` : file.url,
        uploadStatus: file.uploadStatus,
        pageCount: file.pageCount,
      }}
    />
  );
}
