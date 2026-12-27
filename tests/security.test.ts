import assert from "node:assert/strict";
import { test } from "node:test";

import {
  assertTrustedPdfUrl,
  createRateLimiter,
  isPrivateOrReservedHost,
  sanitizeRedirectOrigin,
  sendMessageValidator,
} from "../src/lib/security";
import { isPageLimitExceeded } from "../src/lib/pdf-limits";
import { chunkText, chunkPages } from "../src/lib/pdf-chunks";

test("isPrivateOrReservedHost blocks loopback, RFC1918, link-local, and reserved hosts", () => {
  const blocked = [
    "localhost",
    "foo.localhost",
    "127.0.0.1",
    "127.255.255.254",
    "10.0.0.5",
    "10.20.30.40",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "[::1]",
    "fc00::1",
    "fe80::1",
    "printer.local",
    "metadata.google.internal",
  ];
  for (const host of blocked) {
    assert.equal(isPrivateOrReservedHost(host), true, `${host} should be blocked`);
  }

  for (const host of ["8.8.8.8", "1.1.1.1", "utfs.io", "example.com", "2606:4700:4700::1111"]) {
    assert.equal(isPrivateOrReservedHost(host), false, `${host} should be public`);
  }
});

test("assertTrustedPdfUrl enforces HTTPS, allowlist, and SSRF protection", () => {
  process.env.ALLOWED_DOCUMENT_HOSTS = "cdn.example.org";

  const trusted = assertTrustedPdfUrl("https://utfs.io/f/abc123");
  assert.equal(trusted.hostname, "utfs.io");
  assert.equal(
    assertTrustedPdfUrl("https://my-app.ufs.sh/f/abc123").hostname,
    "my-app.ufs.sh",
  );
  assert.equal(
    assertTrustedPdfUrl("https://files.uploadthing.com/f/abc").hostname,
    "files.uploadthing.com",
  );
  assert.equal(
    assertTrustedPdfUrl("https://cdn.example.org/report.pdf").hostname,
    "cdn.example.org",
  );

  assert.throws(() => assertTrustedPdfUrl("http://utfs.io/f/abc"));
  assert.throws(() => assertTrustedPdfUrl("https://evil.example/f/abc"));
  assert.throws(() => assertTrustedPdfUrl("https://127.0.0.1/secret.pdf"));
  assert.throws(() => assertTrustedPdfUrl("https://169.254.169.254/latest"));
  assert.throws(() => assertTrustedPdfUrl("https://user:pass@utfs.io/f/abc"));
  assert.throws(() => assertTrustedPdfUrl("not a url"));

  delete process.env.ALLOWED_DOCUMENT_HOSTS;
});

test("sanitizeRedirectOrigin allows same-origin paths/origins and blocks open redirects", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://insightai.test";

  assert.equal(sanitizeRedirectOrigin("/dashboard"), "/dashboard");
  assert.equal(sanitizeRedirectOrigin("/dashboard/billing?x=1"), "/dashboard/billing?x=1");
  assert.equal(
    sanitizeRedirectOrigin("https://insightai.test/dashboard"),
    "https://insightai.test/dashboard",
  );
  assert.equal(sanitizeRedirectOrigin("//evil.example"), "/");
  assert.equal(sanitizeRedirectOrigin("https://evil.example/phish"), "/");
  assert.equal(sanitizeRedirectOrigin("javascript:alert(1)"), "/");
  assert.equal(sanitizeRedirectOrigin("/\\evil.example"), "/");
  assert.equal(sanitizeRedirectOrigin(null, "/dashboard"), "/dashboard");

  delete process.env.NEXT_PUBLIC_APP_URL;
});

test("isPageLimitExceeded supports the -1 unlimited sentinel", () => {
  assert.equal(isPageLimitExceeded(5, 5), false);
  assert.equal(isPageLimitExceeded(6, 5), true);
  assert.equal(isPageLimitExceeded(500, -1), false);
  assert.equal(isPageLimitExceeded(0, 5), false);
});

test("createRateLimiter enforces a sliding window and recovers", () => {
  let now = 1_000_000;
  const limiter = createRateLimiter({
    limit: 2,
    windowMs: 1_000,
    now: () => now,
  });

  assert.equal(limiter.check("user-1").success, true);
  const second = limiter.check("user-1");
  assert.equal(second.success, true);
  assert.equal(second.remaining, 0);

  const blocked = limiter.check("user-1");
  assert.equal(blocked.success, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfter > 0);

  assert.equal(limiter("user-2").success, true);

  now += 1_001;
  assert.equal(limiter.check("user-1").success, true);

  limiter.reset();
  assert.equal(limiter.check("user-1").success, true);
});

test("sendMessageValidator enforces fileId and message bounds", () => {
  assert.deepEqual(
    sendMessageValidator.parse({ fileId: "file_123", message: "Summarize page 4" }),
    { fileId: "file_123", message: "Summarize page 4" },
  );
  assert.equal(
    sendMessageValidator.safeParse({ fileId: "", message: "hi" }).success,
    false,
  );
  assert.equal(
    sendMessageValidator.safeParse({ fileId: "x".repeat(65), message: "hi" })
      .success,
    false,
  );
  assert.equal(
    sendMessageValidator.safeParse({ fileId: "file", message: "" }).success,
    false,
  );
  assert.equal(
    sendMessageValidator.safeParse({
      fileId: "file",
      message: "x".repeat(4001),
    }).success,
    false,
  );
  assert.equal(
    sendMessageValidator.safeParse({
      fileId: "file",
      message: "x".repeat(4000),
    }).success,
    true,
  );
});

test("chunkText creates overlapping 1200-char windows and keeps page metadata", () => {
  const text = "a".repeat(3000);
  const chunks = chunkText(text);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 1200);
  assert.equal(chunks[1].length, 1200);
  assert.equal(chunks[2].length, 1000);
  // 200-character overlap between consecutive windows.
  assert.equal(chunks[0].slice(-200), chunks[1].slice(0, 200));
  assert.equal(chunks[1].slice(-200), chunks[2].slice(0, 200));

  assert.deepEqual(chunkText("short page"), ["short page"]);
  assert.deepEqual(chunkText("   "), []);

  const pageChunks = chunkPages([
    { page: 3, text: "b".repeat(2500) },
    { page: 4, text: "short" },
  ]);
  assert.equal(pageChunks[0].page, 3);
  assert.equal(pageChunks[0].index, 0);
  assert.equal(pageChunks[1].index, 1);
  assert.equal(pageChunks.at(-1)?.page, 4);
});