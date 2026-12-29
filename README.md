<div align="center">

# InsightAI

**Ask the document. Keep the evidence.**

Citation-grounded PDF intelligence pairing SSRF-hardened ingestion, isolated Pinecone namespaces (with PostgreSQL `jsonb` cosine fallback), raw token streaming, and Stripe `basil` billing.

[![Next.js 16.4](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React 19.2](https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Drizzle ORM 0.45](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?style=flat-square&logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![Pinecone](https://img.shields.io/badge/Vector_DB-Pinecone-000000?style=flat-square)](https://www.pinecone.io/)
[![Stripe 18.5](https://img.shields.io/badge/Billing-Stripe_basil-635BFF?style=flat-square&logo=stripe&logoColor=white)](https://stripe.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](./LICENSE)

[Live Demo](https://insight-ai-app.vercel.app/) · [Architecture](#system-architecture) · [API & tRPC Contracts](#api--trpc-v11-contracts) · [Security Model](#security-model--trust-boundaries) · [Known Limitations](#known-limitations--roadmap)

<img src="./public/Showcase.png" alt="InsightAI Landing, Capabilities, and Billing Showcase" width="100%" />

</div>

---

## Executive Summary

**InsightAI** turns dense PDFs into page-cited conversations inside an editorial split-pane workspace (`react-pdf` + streaming chat). Every uploaded document passes through SSRF-hardened HTTPS validation, 1-based page extraction (`pdf-parse`), overlapping `1200`/`200`-char chunking, and per-document **Pinecone namespace isolation** (keyed by bare `fileId`). When Pinecone or OpenAI keys are unavailable, retrieval automatically falls back to deterministic local FNV embeddings and JavaScript cosine similarity over PostgreSQL `Chunk.embedding` `jsonb` rows.

---

## Problem & Design Constraints

- **Answers without page provenance are hard to trust**: Summarizing whole PDFs drops the reader's anchor to the source text. Every retrieved chunk preserves its 1-based page number and feeds a prompt rule enforcing inline `[p. N]` citations.
- **Multi-tenant vector bleed & orphaned embeddings**: Sharing one vector namespace across users risks cross-document retrieval leaks and messy deletes. Isolating every PDF in `index.namespace(fileId)` guarantees scoped top-4 retrieval and one-call namespace deletion alongside `ON DELETE CASCADE` SQL rows.
- **PDF ingestion is a classic SSRF vector**: Passing remote document URLs directly into `fetch()` exposes loopback, RFC1918, and cloud metadata IPs. `assertTrustedPdfUrl()` enforces HTTPS-only allowlisted UploadThing hosts and re-validates every manual redirect hop (`max 3 redirects` / 4 fetches).
- **Predictable key-free local evaluation**: Reviewers cloning the repo shouldn't hit blank screens without paid OpenAI/Pinecone credentials; `localEmbedding` + `buildFallbackAnswer()` keep RAG retrieval and streaming verifiable locally.

---

## Visual Walkthrough

<div align="center">
  <img src="./public/insightai-studio.png" alt="InsightAI Split-Pane PDF and Streaming Citation Chat" width="100%" />
</div>

<p align="center">
  <img src="./public/Features.png" alt="InsightAI Playable Capabilities Bento" width="49%" />
  <img src="./public/Workflow.png" alt="InsightAI Four-Step Under the Hood RAG Stepper" width="49%" />
</p>

- **Landing demos note**: `CapabilitiesBento.tsx` wires **2 live production primitives** (`SecurityDemo` → real `assertTrustedPdfUrl`, `ChunkDemo` → real `chunkText`) alongside 4 interactive UI mocks (`CitationDemo`, `NamespaceDemo`, `StreamDemo`, `PdfControlsDemo`). `HeroShowcase.tsx` is a canned simulation of *Attention Is All You Need*.
- **Full captures**: [`public/Showcase.png`](./public/Showcase.png) · [`public/Hero.png`](./public/Hero.png) · [`public/Features.png`](./public/Features.png) · [`public/Workflow.png`](./public/Workflow.png) · [`public/Pricing.png`](./public/Pricing.png) · [`public/insightai-studio.png`](./public/insightai-studio.png) · [`public/insightai-bento.png`](./public/insightai-bento.png)

---

## System Architecture

<div align="center">
  <img src="./public/architecture.png" alt="InsightAI Document RAG and Streaming Workspace Architecture" width="100%" />
</div>

```mermaid
flowchart LR
  subgraph Client["01 · Client & Node Proxy"]
    UI["Split-Pane Workspace\nreact-pdf + ChatWrapper"]
    LAND["Landing / Pricing\n2 live guards + 4 UI demos"]
    PROXY["src/proxy.ts (Node runtime)\nclerkMiddleware · 503 on /api,/trpc in prod"]
  end

  subgraph API["02 · Next.js 16.4 API Layer"]
    UT["/api/uploadthing\n4 MB Free / 16 MB Pro · 10 / 50 PDFs"]
    TRPC["/api/trpc/[trpc] (tRPC v11)\nsuperjson · Zod v4 · files/billing/sub/session"]
    MSG["POST /api/message\n20 req/60s/user · raw text/plain stream"]
    HOOK["POST /api/webhook/stripe\nHMAC verify · 4 basil events"]
  end

  subgraph Core["03 · RAG & Security Core"]
    SSRF["assertTrustedPdfUrl()\nHTTPS allowlist · max 3 redirects (4 fetches)"]
    ING["pdf-parse (1-based) + chunkText\n1200 chars / 200 overlap · idempotent"]
    RET["topK=4 · bare fileId namespace\nFallback: PG jsonb cosineSimilarity()"]
    PROMPT["<document_context> guard\ngpt-4o-mini (temp 0.2) · [p. N]"]
  end

  subgraph Data["04 · Data & External Providers"]
    CLERK["Clerk Auth v7"]
    CDN["UploadThing CDN\n(UTApi delete sync)"]
    PC["Pinecone (1536-dim ada-002)"]
    PG["PostgreSQL (pg.Pool + Drizzle 0.45)\nUser · File · Message · Chunk"]
    OAI["OpenAI API"]
    STR["Stripe (2025-08-27.basil)"]
  end

  UI --> PROXY --> MSG
  UI --> UT --> SSRF --> ING --> RET --> PG
  ING --> PC
  MSG --> RET --> PROMPT --> OAI
  PROMPT -->|"text/plain; charset=utf-8"| UI
  UI --> TRPC --> PG
  TRPC --> CDN
  TRPC --> PC
  PROXY --> CLERK
  STR --> HOOK --> PG
```

### End-to-End Request Lifecycle

1. **Upload & Quota Guard (`src/app/api/uploadthing/core.ts`, `route.ts`)**: Authenticates via Clerk (`getSessionUser` + `ensureUser`), checks total file quotas (`10` Free / `50` Pro), enforces `freePdfUploader` (`4 MB`) or `proPdfUploader` (`16 MB`), persists `file.ufsUrl ?? file.url`, and invokes `ingestPdf()` inline. Returns `503` if `UPLOADTHING_TOKEN` is unset (no local disk upload fallback).
2. **SSRF-Hardened Ingestion (`src/lib/pdf-ingest.ts`, `src/lib/pdf-chunks.ts`, `src/lib/security.ts`)**: Re-validates URLs via `assertTrustedPdfUrl()` (HTTPS only, no credentials, `utfs.io` / `uploadthing.com` / `ufs.sh` + subdomains + `ALLOWED_DOCUMENT_HOSTS`), follows manual redirects (`max 3 redirects`, `30s` timeout), checks plan-scoped byte cap (`4 MB` Free / `16 MB` Pro), extracts 1-based pages via externalized `pdf-parse`, enforces page cap (`5` Free / `-1` unlimited Pro), splits with `1200`/`200` overlap (step `1000`), deletes prior chunks & Pinecone namespace for idempotency, then batch-inserts `Chunk` rows (`100`/batch) and upserts `1536`-dim `text-embedding-ada-002` vectors into bare namespace `fileId`.
3. **Rate-Limited Streaming RAG (`src/app/api/message/route.ts`, `maxDuration = 60`)**: Enforces auth, `20 req / 60s / user` in-memory sliding window (`Retry-After` + `X-RateLimit-*`), `sendMessageValidator` (`fileId` `1–64`, `message` `1–4000`), ownership + `uploadStatus === "SUCCESS"` (`409` otherwise), retrieves `topK = 4` chunks (Pinecone → PostgreSQL `jsonb` cosine fallback), loads latest `6` messages (`3` user/assistant pairs), wraps excerpts (`<= 1800` chars) inside `<document_context>`, streams **`text/plain; charset=utf-8`** tokens (NOT SSE) from `gpt-4o-mini` (`temperature: 0.2`) or `buildFallbackAnswer()`, and persists the completed response.
4. **Stripe `basil` Billing (`src/lib/stripe.ts`, `src/app/api/webhook/stripe/route.ts`)**: Uses API version `2025-08-27.basil` with legacy/basil compatibility helpers for `current_period_end` and `invoice.parent.subscription_details.subscription`. Verifies `constructEvent()` signatures for `checkout.session.completed`, `invoice.payment_succeeded`, `customer.subscription.updated`, and `customer.subscription.deleted`. Pro is `$12/mo` or `$96/yr` (`$8/mo`) with a `24h` grace window; webhook treats `active`, `trialing`, and `past_due` as active.

---

## API & tRPC v11 Contracts

### HTTP Routes
| Endpoint | Methods | Auth | Rate Limit | Validation / Bounds | Status Codes |
| --- | --- | --- | --- | --- | --- |
| `/api/health` | `GET` | None | None | DB `SELECT 1` | `200`, `500` |
| `/api/uploadthing` | `GET`, `POST` | `uploadMiddleware` | None | PDF only; `4 MB` Free / `16 MB` Pro (`maxFileCount: 1`) | `503` if unconfigured |
| `/api/message` | `POST` (`GET`→`405`) | `getSessionUser()` | `20 / 60s / user` | `fileId` `1–64`, `message` `1–4000`, `SUCCESS` status | `200` (`text/plain`), `400`, `401`, `404`, `405`, `409`, `429`, `500` |
| `/api/webhook/stripe` | `POST` (`GET`→`405`) | HMAC `stripe-signature` | None | 4 `basil` events | `200`, `400`, `405`, `500`, `503` |
| `/api/trpc/[trpc]` | `GET`, `POST` | Per-procedure | None | `superjson` + Zod v4 | tRPC standard codes |

### tRPC Routers (`src/server/routers/index.ts`, `billing.ts`)
- **`files`** (`protectedProcedure` + `ownedFile()`): `getUserFiles`, `getFile`, `getFileUploadStatus`, `deleteFile` (deletes `Chunk` rows, Pinecone namespace, `File` row, and calls `UTApi().deleteFiles()`), `retryFileProcessing`, `getFileMessages` (`limit 1–50`, cursor), `addMessage` (`text 1–8000`).
- **`subscription`** (`protectedProcedure`): `get`, `uploadConfig`.
- **`billing`** (`protectedProcedure`): `info`, `createCheckoutSession` (`monthly` \| `yearly`), `createCustomerPortal`.
- **`session`** (`publicProcedure`): `current`.

---

## Database Schema (`src/db/schema.ts`, Drizzle `0.45.2`)

Tables use PascalCase names; Stripe columns use `snake_case` (Prisma-compatible convention), while all other columns use `camelCase`. Connections use `pg.Pool` (SSL via `?sslmode=require` in `DATABASE_URL`).

- **Enum**: `UploadStatus` (`PENDING`, `PROCESSING`, `FAILED`, `SUCCESS`).
- **`"User"`**: `id`, `email` (unique), `stripe_customer_id`, `stripe_subscription_id`, `stripe_price_id`, `stripe_current_period_end`, `createdAt`.
- **`"File"`**: `id`, `name`, `url`, `key?`, `uploadStatus`, `pageCount`, `errorMessage?`, `userId` (FK cascade), timestamps. Indexed on `(userId)`, `(userId, createdAt)`, `(key)`.
- **`"Message"`**: `id`, `text`, `isUserMessage`, `fileId` (FK cascade), `userId` (FK cascade), timestamps. Indexed on `(fileId)`, `(fileId, createdAt)`, `(userId)`.
- **`"Chunk"`**: `id`, `fileId` (FK cascade), `page`, `content`, `embedding` (`jsonb` `number[]`). Indexed on `(fileId)`.

---

## Security Model & Trust Boundaries

- **HTTP Security Headers (`next.config.ts`)**: Applied globally to `/(.*)` — `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `X-DNS-Prefetch-Control: off`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Fail-Closed Production Proxy (`src/proxy.ts`)**: Node runtime `clerkMiddleware()` returns `503` on `/api/*` and `/trpc/*` (excluding `/api/health` and `/api/webhook/stripe`) if Clerk keys are missing/placeholder in production. Page routes fall through to `getSessionUser()` which also returns `null` (fail-closed).
- **SSRF & Open-Redirect Defenses (`src/lib/security.ts`)**: `assertTrustedPdfUrl()` blocks credentials, non-HTTPS, numeric/hex IP tricks, loopback, RFC1918, link-local, CGNAT, and metadata hosts; `sanitizeRedirectOrigin()` protects `/auth-callback`.
- **Prompt Injection Boundary**: Untrusted PDF text is delimited in `<document_context>...</document_context>` with system instructions to treat it strictly as quoted data.
- **Error Redaction**: Server routes log raw errors and return static generic error strings; client-side `sanitizeClientError()` in `upload-modal.tsx` strips accidental secret patterns (`sk-`, `pcsk_`, `whsec_`, `postgres://`, `bearer`).

---

## Key Architectural Decisions & Trade-offs

| Decision | Chosen Approach | Trade-off / Alternative Rejected |
| --- | --- | --- |
| **Vector isolation** | Bare `fileId` Pinecone namespace per PDF | Instant deletion & hard multi-tenant boundary; higher namespace count at massive scale |
| **Fallback retrieval** | `localEmbedding` (256-dim FNV) + JS cosine over `jsonb` | Zero extra extensions (`pgvector` unnecessary) for small demos; slower at large chunk counts |
| **Streaming protocol** | Raw `text/plain; charset=utf-8` `ReadableStream` | Simple browser `getReader()` decoding without SSE framing overhead |
| **PDF parsing** | Externalized `pdf-parse` (`serverExternalPackages`) | Avoids heavy transitive ingestion SDKs; synchronous single-process CPU parse |
| **Billing schema** | Stripe `2025-08-27.basil` + legacy fallback accessors | Resilient across webhook payload versions without breaking existing subscriptions |

---

## Project Structure

```text
src/
  app/
    page.tsx                     # Editorial landing (Hero, Showcase, Bento, Stepper, Pricing, FAQ)
    pricing/page.tsx             # Monthly/yearly pricing & FAQ
    auth-callback/page.tsx       # Open-redirect-safe user provisioning callback
    dashboard/
      page.tsx                   # PDF library, search (⌘K / /), status filters, upload/retry modals
      billing/page.tsx           # Usage meters & Stripe Checkout / Portal
      [fileid]/page.tsx          # Split-pane react-pdf reader + streaming chat workspace
    api/
      health/route.ts            # DB SELECT 1 check
      message/route.ts           # Rate-limited RAG text/plain streaming endpoint (maxDuration=60)
      uploadthing/               # Auth-gated 4 MB / 16 MB upload router (503 if unconfigured)
      webhook/stripe/route.ts    # Signature-verified Stripe basil webhook (4 events)
      trpc/[trpc]/route.ts       # tRPC v11 handler
  components/
    site/                        # navbar.tsx, logo.tsx, faq.tsx, footer.tsx
    landing/                     # Hero.tsx, HeroShowcase.tsx, CapabilitiesBento.tsx, WorkflowStepper.tsx
    dashboard/                   # shell.tsx, upload-modal.tsx
    workspace/                   # DocumentWorkspace.tsx, PdfRenderer.tsx, ChatWrapper.tsx
  db/
    index.ts                     # pg.Pool & Drizzle client
    schema.ts                    # User, File, Message, Chunk + UploadStatus enum
  server/
    trpc.ts                      # superjson context & protectedProcedure
    routers/index.ts, billing.ts # files, subscription, session, billing routers
  lib/
    pdf-ingest.ts                # SSRF-safe fetch (max 3 redirects), parse, index, PG fallback
    pdf-chunks.ts                # 1200 / 200 overlapping chunk splitter
    pdf-limits.ts                # Plan quota helpers (-1 unlimited sentinel)
    security.ts                  # SSRF guard, redirect sanitizer, sliding rate limiter
    auth.ts, openai.ts, pinecone.ts, stripe.ts, usage.ts, motion.ts
  proxy.ts                       # Node Clerk middleware + fail-closed 503 on API/tRPC in prod
tests/
  security.test.ts               # 7 Node unit tests
```

---

## Environment Variables

Copy [`.env.example`](./.env.example) to `.env` (15 variables total):

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL DSN (include `?sslmode=require` for managed hosts) |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical app URL (`http://localhost:3000` locally) |
| `UPLOADTHING_TOKEN` | Yes (for uploads) | UploadThing v7 token (`503` without it) |
| `ALLOWED_DOCUMENT_HOSTS` | Optional | Extra comma-separated HTTPS hosts for PDF ingestion |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Prod | Clerk v7 keys (fail-closed `503` on API/tRPC in prod if absent) |
| `OPENAI_API_KEY` | Optional | `text-embedding-ada-002` + `gpt-4o-mini` (local fallback if absent) |
| `PINECONE_API_KEY`, `PINECONE_INDEX` | Optional | `1536`-dim index (defaults to `insightai`; PG cosine fallback if absent) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Optional | Stripe `2025-08-27.basil` API & webhook signing |
| `STRIPE_PRO_MONTHLY_PRICE_ID`, `STRIPE_PRO_YEARLY_PRICE_ID` | Optional | Live Pro price IDs |
| `STRIPE_PRO_MONTHLY_PRICE_ID_TEST`, `STRIPE_PRO_YEARLY_PRICE_ID_TEST` | Optional | Test Pro price IDs (auto-selected when key starts with `sk_test_`) |

---

## Local Development & Verification

```bash
npm install
cp .env.example .env
npx drizzle-kit push
npm test          # 7/7 Node unit tests (tests/security.test.ts)
npm run typecheck # tsc --noEmit
npm run lint      # eslint .
npm run dev
```

**Test scope note**: `tests/security.test.ts` covers `isPrivateOrReservedHost`, `assertTrustedPdfUrl`, `sanitizeRedirectOrigin`, `isPageLimitExceeded`, `createRateLimiter`, `sendMessageValidator`, and `chunkText` / `chunkPages`. End-to-end Clerk, UploadThing, Pinecone, OpenAI, and Stripe webhook flows are not yet covered by automated integration tests.

---

## Known Limitations & Roadmap

1. **No local disk upload fallback**: Without `UPLOADTHING_TOKEN`, `/api/uploadthing` returns `503` — uploads require a real UploadThing token.
2. **In-memory rate limiter**: `messageRateLimiter` (`20 req / 60s / user`) runs in an in-memory `Map` and is not shared across serverless isolates; migrate to Redis/Upstash for multi-region enforcement.
3. **Minor code hygiene**: `deleteFile` in `src/server/routers/index.ts` deletes chunks & Pinecone namespace twice (`deleteFileChunks()` repeats both); `File.errorMessage` is never populated on ingestion failure; `src/proxy.ts` matcher lists an unused `/profile(.*)` path; `files.addMessage` caps text at `8000` chars vs `/api/message`'s `4000`; `WorkflowStepper.tsx` hardcodes last chunk as `242` chars instead of `842` for `3,842` chars with `200` overlap; `trpc.ts` places generic `Error.message` under a field named `zodError`.
4. **No `pgvector` or CSP header**: Fallback cosine similarity runs in JS over `jsonb` embeddings (fine for small PDFs, not multi-thousand-page corpora), and `next.config.ts` does not yet emit a `Content-Security-Policy`.
5. **Lockfile versions**: `pdf-parse` resolves to `1.1.4` and `react-pdf` to `10.5.0` in `package-lock.json`.

---

<div align="center">
  Built by <a href="https://github.com/kishanbuild/">@kishanbuild</a> · <a href="https://x.com/kishanbuild">X</a> · MIT License
</div>
