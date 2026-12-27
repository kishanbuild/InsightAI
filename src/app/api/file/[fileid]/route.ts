import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { files } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { isLocalStorageUrl, readLocalUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fileid: string }> },
) {
  const { fileid } = await params;
  const session = await getSessionUser();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const [file] = await db
    .select()
    .from(files)
    .where(and(eq(files.id, fileid), eq(files.userId, session.id)))
    .limit(1);

  if (!file || !isLocalStorageUrl(file.url)) {
    return Response.json({ error: "Document not found" }, { status: 404 });
  }

  try {
    const buffer = await readLocalUpload(file.id);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "Stored PDF is unavailable" }, { status: 404 });
  }
}
