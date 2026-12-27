import { z } from "zod";

/**
 * Bounds for the streaming message endpoint. Kept deliberately small so that
 * a malicious client cannot smuggle megabytes of prompt into the model.
 */
export const sendMessageValidator = z.object({
  fileId: z.string().min(1).max(64),
  message: z.string().min(1).max(4000),
});

export type SendMessageInput = z.infer<typeof sendMessageValidator>;

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
  "instance-data",
]);

function parseIpv4(host: string): number[] | null {
  const parts = host.split(".");
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    nums.push(value);
  }
  return nums;
}

/**
 * Returns true for loopback, RFC1918, link-local, CGNAT, multicast, reserved
 * IPv4 ranges and their IPv6 equivalents, plus local DNS names.
 *
 * Numeric-only hosts (decimal/hex/octal tricks) are rejected as a group since
 * URL parsers normalise them to dotted IPv4 before we see them.
 */
export function isPrivateOrReservedHost(hostname: string): boolean {
  if (!hostname) return true;
  let host = hostname.trim().toLowerCase();

  // Strip brackets from IPv6 literals and a trailing dot.
  if (host.startsWith("[") && host.endsWith("]")) {
    host = host.slice(1, -1);
  }
  if (host.endsWith(".")) host = host.slice(0, -1);

  if (!host) return true;
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host.endsWith(".internal")) return true;

  // IPv6 checks --------------------------------------------------------------
  if (host.includes(":")) {
    if (host === "::1" || host === "::" || host === "0:0:0:0:0:0:0:1") {
      return true;
    }
    // Unique local fc00::/7 and link-local fe80::/10.
    if (/^f[cd][0-9a-f]{2}:/.test(host)) return true;
    if (/^fe[89ab][0-9a-f]:/.test(host)) return true;
    // IPv4-mapped IPv6: ::ffff:127.0.0.1
    const mapped = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateOrReservedHost(mapped[1]);
    return false;
  }

  // Purely numeric host — a legacy IPv4 encoding we never trust.
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/.test(host)) return true;

  const ipv4 = parseIpv4(host);
  if (!ipv4) return false;

  const [a, b] = ipv4;
  if (a === 0) return true; // "this" network
  if (a === 10) return true; // RFC1918
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local + metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 192 && b === 0 && ipv4[2] === 0) return true; // IETF protocol
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && ipv4[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && ipv4[2] === 113) return true; // TEST-NET-3
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast + reserved

  return false;
}

const ALWAYS_ALLOWED_DOCUMENT_HOSTS = [
  "utfs.io",
  "uploadthing.com",
  "ufs.sh",
];

export function getAllowedDocumentHosts(): string[] {
  const extra = (process.env.ALLOWED_DOCUMENT_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  return [...ALWAYS_ALLOWED_DOCUMENT_HOSTS, ...extra];
}

export function isAllowedDocumentHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return getAllowedDocumentHosts().some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`),
  );
}

/**
 * SSRF guard for remote PDF ingestion. Only HTTPS URLs on the UploadThing
 * family (or an explicitly allowlisted host) are permitted, and private /
 * reserved IP space is always rejected before any network request is made.
 */
export function assertTrustedPdfUrl(value: string | URL): URL {
  let url: URL;
  try {
    url = value instanceof URL ? new URL(value.toString()) : new URL(value);
  } catch {
    throw new Error("Invalid document URL");
  }

  if (url.protocol !== "https:") {
    throw new Error("Only HTTPS document URLs are allowed");
  }
  if (url.username || url.password) {
    throw new Error("Credentials in document URLs are not allowed");
  }
  if (isPrivateOrReservedHost(url.hostname)) {
    throw new Error("Private or reserved document hosts are not allowed");
  }
  if (!isAllowedDocumentHost(url.hostname)) {
    throw new Error("Document host is not on the allowlist");
  }
  return url;
}

const DEFAULT_REDIRECT = "/";

function allowedRedirectOrigins(): Set<string> {
  const origins = new Set<string>();
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      origins.add(new URL(candidate).origin);
    } catch {
      // Ignore malformed configuration.
    }
  }
  return origins;
}

/**
 * Open-redirect-safe redirect handling. Relative paths on this origin are
 * returned untouched. Absolute URLs are only honoured when their origin is
 * explicitly configured; everything else falls back to "/".
 */
export function sanitizeRedirectOrigin(
  value: string | null | undefined,
  fallback: string = DEFAULT_REDIRECT,
): string {
  if (!value) return fallback;
  const input = value.trim();
  if (!input) return fallback;

  // Same-origin relative path. Reject protocol-relative "//evil.com" and
  // backslash variants that browsers normalise into network URLs.
  if (input.startsWith("/") && !input.startsWith("//")) {
    if (input.includes("\\") || /[\u0000-\u001f]/.test(input)) return fallback;
    return input;
  }

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return fallback;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return fallback;
  if (!allowedRedirectOrigins().has(url.origin)) return fallback;
  if (url.username || url.password) return fallback;

  return `${url.origin}${url.pathname}${url.search}${url.hash}`;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  limit: number;
  reset: number;
  retryAfter: number;
}

export interface RateLimiter {
  (key: string): RateLimitResult;
  check: (key: string) => RateLimitResult;
  consume: (key: string) => RateLimitResult;
  reset: (key?: string) => void;
}

export interface RateLimiterOptions {
  limit?: number;
  windowMs?: number;
  now?: () => number;
}

/**
 * Fixed-memory sliding-window rate limiter. Each key (user id / IP) keeps a
 * list of hit timestamps; stale entries are pruned on every call so memory
 * is bounded by the configured window.
 */
export function createRateLimiter(
  options: RateLimiterOptions = {},
): RateLimiter {
  const limit = Math.max(1, options.limit ?? 20);
  const windowMs = Math.max(1, options.windowMs ?? 60_000);
  const now = options.now ?? Date.now;
  const hits = new Map<string, number[]>();

  const check = (key: string): RateLimitResult => {
    const timestamp = now();
    const cutoff = timestamp - windowMs;
    const recent = (hits.get(key) ?? []).filter((hit) => hit > cutoff);

    if (recent.length >= limit) {
      hits.set(key, recent);
      const reset = recent[0] + windowMs;
      return {
        success: false,
        remaining: 0,
        limit,
        reset,
        retryAfter: Math.max(0, reset - timestamp),
      };
    }

    recent.push(timestamp);
    hits.set(key, recent);
    const reset = recent[0] + windowMs;
    return {
      success: true,
      remaining: Math.max(0, limit - recent.length),
      limit,
      reset,
      retryAfter: 0,
    };
  };

  const limiter = ((key: string) => check(key)) as RateLimiter;
  limiter.check = check;
  limiter.consume = check;
  limiter.reset = (key?: string) => {
    if (key === undefined) hits.clear();
    else hits.delete(key);
  };
  return limiter;
}

// Shared limiter used by the /api/message route: 20 requests / 60s / user.
export const messageRateLimiter = createRateLimiter({
  limit: 20,
  windowMs: 60_000,
});