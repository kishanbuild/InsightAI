import test from "node:test";
import assert from "node:assert/strict";
import {
  assertTrustedPdfUrl,
  createRateLimiter,
  isPrivateOrReservedHost,
  sanitizeRedirectOrigin,
} from "../src/lib/security";
import { getPlanLimits, isPageLimitExceeded } from "../src/lib/pdf-limits";
import { chunkText } from "../src/lib/pdf-chunks";
import { sendMessageValidator } from "../src/lib/validators/sendMessageValidator";

test("isPrivateOrReservedHost detects loopback, RFC1918, and link-local addresses", () => {
  assert.equal(isPrivateOrReservedHost("127.0.0.1"), true);
  assert.equal(isPrivateOrReservedHost("169.254.169.254"), true);
  assert.equal(isPrivateOrReservedHost("10.0.0.12"), true);
  assert.equal(isPrivateOrReservedHost("192.168.1.1"), true);
  assert.equal(isPrivateOrReservedHost("localhost"), true);
  assert.equal(isPrivateOrReservedHost("utfs.io"), false);
});

test("assertTrustedPdfUrl permits UploadThing HTTPS URLs and blocks SSRF/untrusted origins", () => {
  const validA = assertTrustedPdfUrl("https://utfs.io/f/abc123.pdf");
  assert.equal(validA.hostname, "utfs.io");

  const validB = assertTrustedPdfUrl("https://demo.ufs.sh/f/doc.pdf");
  assert.equal(validB.hostname, "demo.ufs.sh");

  assert.throws(() => assertTrustedPdfUrl("http://utfs.io/f/abc.pdf"));
  assert.throws(() => assertTrustedPdfUrl("https://169.254.169.254/latest/meta-data"));
  assert.throws(() => assertTrustedPdfUrl("https://evil.example.com/payload.pdf"));
  assert.throws(() => assertTrustedPdfUrl("https://user:pass@utfs.io/f/abc.pdf"));
});

test("sanitizeRedirectOrigin restricts callback redirects to safe internal routes", () => {
  assert.equal(sanitizeRedirectOrigin("dashboard"), "/dashboard");
  assert.equal(sanitizeRedirectOrigin("dashboard/cm1234abcd"), "/dashboard/cm1234abcd");
  assert.equal(sanitizeRedirectOrigin("pricing"), "/pricing");
  assert.equal(sanitizeRedirectOrigin("/evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectOrigin("//evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectOrigin("https://evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectOrigin("../secret"), "/dashboard");
});

test("isPageLimitExceeded handles Free limit and Pro unlimited (-1) sentinel properly", () => {
  const free = getPlanLimits(false);
  const pro = getPlanLimits(true);

  assert.equal(free.pagesPerPdf, 5);
  assert.equal(pro.pagesPerPdf, -1);

  assert.equal(isPageLimitExceeded(5, free.pagesPerPdf), false);
  assert.equal(isPageLimitExceeded(6, free.pagesPerPdf), true);
  assert.equal(isPageLimitExceeded(150, pro.pagesPerPdf), false);
});

test("createRateLimiter throttles bursts beyond threshold", () => {
  const limiter = createRateLimiter(2, 60_000);
  assert.equal(limiter.check("user_1").allowed, true);
  assert.equal(limiter.check("user_1").allowed, true);
  assert.equal(limiter.check("user_1").allowed, false);
  assert.equal(limiter.check("user_2").allowed, true);
});

test("sendMessageValidator trims whitespace and enforces non-empty message bounds", () => {
  const ok = sendMessageValidator.safeParse({
    fileId: "  cm9876fileid  ",
    message: "  Summarize section 2  ",
  });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.fileId, "cm9876fileid");
    assert.equal(ok.data.message, "Summarize section 2");
  }

  assert.equal(
    sendMessageValidator.safeParse({ fileId: "abc", message: "   " }).success,
    false
  );
  assert.equal(
    sendMessageValidator.safeParse({ fileId: "abc", message: "x".repeat(4001) }).success,
    false
  );
});

test("chunkText splits long documents with overlap cleanly without empty chunks", () => {
  assert.deepEqual(chunkText("   "), []);
  assert.deepEqual(chunkText("short text", 100, 20), ["short text"]);

  const paragraph = Array.from({ length: 30 }, (_, i) => `word${i}`).join(" ");
  const chunks = chunkText(paragraph, 60, 15);
  assert.ok(chunks.length > 2);
  for (const chunk of chunks) {
    assert.ok(chunk.length > 0 && chunk.length <= 60);
  }
});
