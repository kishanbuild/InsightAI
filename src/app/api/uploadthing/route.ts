import { createRouteHandler } from "uploadthing/next";
import { ourFileRouter } from "./core";

export const dynamic = "force-dynamic";

function unavailable() {
  return Response.json(
    { error: "UploadThing is not configured. Set UPLOADTHING_TOKEN." },
    { status: 503 },
  );
}

export async function GET(request: Request) {
  if (!process.env.UPLOADTHING_TOKEN) return unavailable();
  const handler = createRouteHandler({ router: ourFileRouter });
  return handler.GET(request as never);
}

export async function POST(request: Request) {
  if (!process.env.UPLOADTHING_TOKEN) return unavailable();
  const handler = createRouteHandler({ router: ourFileRouter });
  return handler.POST(request as never);
}

export type { OurFileRouter } from "./core";