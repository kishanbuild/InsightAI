import { redirect } from "next/navigation";
import { ensureUser, getSessionUser } from "@/lib/auth";
import { sanitizeRedirectOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawRedirect = Array.isArray(params.redirect_url)
    ? params.redirect_url[0]
    : params.redirect_url ??
      (Array.isArray(params.redirect)
        ? params.redirect[0]
        : params.redirect);
  const destination = sanitizeRedirectOrigin(rawRedirect, "/dashboard");

  const session = await getSessionUser();
  if (session) {
    await ensureUser(session.id, session.email);
  }

  redirect(destination);
}