const TRUSTED_PDF_HOST_PATTERNS = ["utfs.io", ".ufs.sh", "uploadthing.com"];

export function isPrivateOrReservedHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (
    host === "localhost" ||
    host === "::1" ||
    host === "::" ||
    host === "0.0.0.0" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  if (host.includes(":")) {
    return (
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:10.") ||
      host.startsWith("::ffff:192.168.") ||
      host.startsWith("::ffff:169.254.")
    );
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!ipv4Match) return false;

  const octets = ipv4Match.slice(1).map((n) => Number(n));
  if (octets.some((n) => Number.isNaN(n) || n > 255)) return true;

  const [a, b] = octets;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

/**
 * Prevents SSRF when fetching uploaded PDFs server-side by restricting downloads
 * to trusted HTTPS UploadThing/app origins and blocking internal network hosts.
 */
export function assertTrustedPdfUrl(
  rawUrl: string,
  extraAllowedHosts: string[] = []
): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid file URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only HTTPS document URLs are permitted.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("Credentials in document URLs are not permitted.");
  }

  const host = parsed.hostname.toLowerCase();
  if (isPrivateOrReservedHost(host)) {
    throw new Error("Private or internal network document URLs are blocked.");
  }

  const allowedExtras = new Set(
    extraAllowedHosts.map((h) => h.trim().toLowerCase()).filter(Boolean)
  );

  const isTrusted =
    allowedExtras.has(host) ||
    TRUSTED_PDF_HOST_PATTERNS.some((suffix) =>
      suffix.startsWith(".") ? host.endsWith(suffix) : host === suffix || host.endsWith(`.${suffix}`)
    );

  if (!isTrusted) {
    throw new Error(`Untrusted document storage host: ${host}`);
  }

  return parsed;
}

/**
 * Prevents open redirects in `/auth-callback?origin=...` by accepting only known internal app paths.
 */
export function sanitizeRedirectOrigin(rawOrigin: string | null | undefined): string {
  if (!rawOrigin || typeof rawOrigin !== "string") {
    return "/dashboard";
  }

  const trimmed = rawOrigin.trim().replace(/^\/+/, "");
  if (!trimmed || trimmed.includes("\\") || trimmed.includes("//") || trimmed.includes("..")) {
    return "/dashboard";
  }

  if (
    trimmed === "dashboard" ||
    trimmed === "dashboard/billing" ||
    trimmed === "pricing" ||
    /^dashboard\/[A-Za-z0-9_-]{4,64}$/.test(trimmed)
  ) {
    return `/${trimmed}`;
  }

  return "/dashboard";
}

export interface RateLimiter {
  check(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number };
}

export function createRateLimiter(maxRequests: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key: string) {
      const now = Date.now();
      const cutoff = now - windowMs;
      const recent = (hits.get(key) ?? []).filter((ts) => ts > cutoff);

      if (recent.length >= maxRequests) {
        const retryAfterMs = Math.max(1000, recent[0] + windowMs - now);
        hits.set(key, recent);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
      }

      recent.push(now);
      hits.set(key, recent);
      return {
        allowed: true,
        remaining: maxRequests - recent.length,
        retryAfterSeconds: 0,
      };
    },
  };
}

