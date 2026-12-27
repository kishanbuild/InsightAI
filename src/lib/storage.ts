import "server-only";

import { mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export const LOCAL_UPLOAD_PREFIX = "/uploads/";
const UPLOAD_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "insightai-uploads")
  : path.join(process.cwd(), ".uploads");

export function isLocalStorageUrl(url: string): boolean {
  return url.startsWith(LOCAL_UPLOAD_PREFIX);
}

export async function saveLocalUpload(
  fileId: string,
  buffer: Buffer,
): Promise<{ url: string; key: string }> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${fileId}.pdf`;
  await writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return {
    url: `${LOCAL_UPLOAD_PREFIX}${filename}`,
    key: filename,
  };
}

export async function deleteLocalUpload(fileId: string) {
  const filename = `${fileId}.pdf`;
  await rm(path.join(UPLOAD_DIR, filename), { force: true });
}

export async function readLocalUpload(fileId: string): Promise<Buffer> {
  const { readFile } = await import("node:fs/promises");
  return readFile(path.join(UPLOAD_DIR, `${fileId}.pdf`));
}
