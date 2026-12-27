import { getSessionUser, ensureUser } from "@/lib/auth";
import { assertCanUpload } from "@/lib/usage";
import { getUserSubscriptionPlan } from "@/config/stripe";
import { PLAN_LIMITS } from "@/lib/pdf-limits";
import { saveLocalUpload } from "@/lib/storage";
import { ingestPdf } from "@/lib/pdf-ingest";
import { createId } from "@/lib/utils";
import { db } from "@/db";
import { files } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Key-free local upload path. The dashboard uses the UploadThing dropzone
 * when UPLOADTHING_TOKEN is configured; this route keeps the product fully
 * functional in local/demo mode.
 */
export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureUser(session.id, session.email);
    const [, subscription] = await Promise.all([
      assertCanUpload(session.id),
      getUserSubscriptionPlan(session.id),
    ]);

    const form = await request.formData();
    const upload = form.get("file");
    if (!(upload instanceof File)) {
      return Response.json({ error: "No PDF file provided" }, { status: 400 });
    }

    const maxBytes = PLAN_LIMITS[subscription.plan].maxFileSizeMB * 1024 * 1024;
    if (upload.size > maxBytes) {
      return Response.json(
        {
          error: `PDF exceeds the ${PLAN_LIMITS[subscription.plan].maxFileSizeMB}MB limit for your plan`,
        },
        { status: 413 },
      );
    }
    if (
      upload.type !== "application/pdf" &&
      !upload.name.toLowerCase().endsWith(".pdf")
    ) {
      return Response.json(
        { error: "Only PDF documents are supported" },
        { status: 415 },
      );
    }

    const fileId = createId("file");
    const buffer = Buffer.from(await upload.arrayBuffer());
    const stored = await saveLocalUpload(fileId, buffer);

    await db.insert(files).values({
      id: fileId,
      name: upload.name,
      url: stored.url,
      key: stored.key,
      userId: session.id,
      uploadStatus: "PROCESSING",
    });

    let indexError: string | null = null;
    try {
      await ingestPdf({ fileId, buffer });
    } catch (error) {
      indexError = error instanceof Error ? error.message : "Indexing failed";
      console.error("[upload] ingestion failed", error);
    }

    const [file] = await db
      .select()
      .from(files)
      .where(eq(files.id, fileId))
      .limit(1);

    return Response.json({ fileId, file, error: indexError });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Upload failed unexpectedly";
    const status = error instanceof Error && error.name === "QuotaExceededError" ? 403 : 500;
    return Response.json({ error: message }, { status });
  }
}