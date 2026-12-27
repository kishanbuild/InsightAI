<div align="center">

# InsightAI

**Ask the document. Keep the evidence.**

Citation-grounded PDF intelligence with isolated semantic RAG, real-time token streaming, playable capability sandboxes, and split-pane document viewing.

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![Pinecone](https://img.shields.io/badge/Pinecone-Vector_DB-000000)](https://www.pinecone.io/)
[![Stripe](https://img.shields.io/badge/Stripe-Subscriptions-635BFF?logo=stripe&logoColor=white)](https://stripe.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](https://opensource.org/licenses/MIT)

<img src="./public/Showcase.png" alt="InsightAI Landing, Capabilities, and Billing Showcase" width="100%" />

</div>

---

## Overview

**InsightAI** turns dense PDFs into cited, searchable conversations so researchers, students, and engineers can move from question to proof without losing the page.

Each uploaded document goes through SSRF-validated ingestion (`pdf-parse` + overlapping `chunkText` windows), is embedded via OpenAI `text-embedding-ada-002` into its own **Pinecone namespace (`file.id`)**, and is queried through a rate-limited streaming endpoint powered by `gpt-4o-mini` and PostgreSQL persistence via **Drizzle ORM**.

### Key Highlights (v2 Editorial Redesign)

- **Floating Morphing Navbar** (`src/components/site/navbar.tsx`): Scroll-adaptive glass container with animated `layoutId` hover pill, light/dark theme toggle, auth-aware actions, and mobile menu dialog.
- **Editorial Hero & Live Chat Showcase** (`src/components/landing/Hero.tsx`, `HeroShowcase.tsx`): Display typography (`Geist` + `Instrument Serif`) paired with an interactive split-pane PDF reader and streaming citation demo (`[p. N]` click/hover jumps straight to the cited passage).
- **Playable 6-Card Capabilities Bento** (`src/components/landing/CapabilitiesBento.tsx`): Touch-safe `hover-lift` cards wired to real product primitives — hoverable page citations, animated namespace routing, live `assertTrustedPdfUrl` SSRF validator, interactive `chunkText` overlap slider, pauseable token streaming, and PDF zoom/rotate controls.
- **Under the Hood RAG Stepper** (`src/components/landing/WorkflowStepper.tsx`): Keyboard-navigable 4-stage pipeline walkthrough (*Upload & guard → Parse & chunk → Namespace embed → Cited stream*) with asymmetric blur-smoothed transitions.
- **Split-Screen Workspace & Dashboard** (`src/components/workspace/`, `src/components/dashboard/`): Library management, drag-and-drop UploadThing or local demo uploads, Stripe billing portal, `react-pdf` controls, and persistent streaming chat.

### Visual Walkthrough

<div align="center">
  <img src="./public/insightai-studio.png" alt="InsightAI Split-Pane PDF and Streaming Citation Chat" width="100%" />
</div>

<p align="center">
  <img src="./public/Features.png" alt="InsightAI Playable Capabilities Bento" width="49%" />
  <img src="./public/Workflow.png" alt="InsightAI Four-Step Under the Hood RAG Stepper" width="49%" />
</p>

- **Full captures**: [`public/Showcase.png`](./public/Showcase.png) · [`public/Hero.png`](./public/Hero.png) · [`public/Features.png`](./public/Features.png) · [`public/Workflow.png`](./public/Workflow.png) · [`public/Pricing.png`](./public/Pricing.png) · [`public/insightai-studio.png`](./public/insightai-studio.png) · [`public/insightai-bento.png`](./public/insightai-bento.png)

---

## System Architecture

<div align="center">
  <img src="./public/architecture.png" alt="InsightAI Document RAG and Streaming Workspace Architecture" width="100%" />
</div>

### Request & Data Lifecycle

1. **Upload & Quota Guard (`src/app/api/uploadthing/core.ts`, `src/app/api/upload/local/route.ts`)**
   - Authenticates requests with Clerk (`getSessionUser`) and resolves the caller's Stripe subscription state before issuing upload routes (`freePdfUploader` up to `4MB`, `proPdfUploader` up to `16MB`).
   - Enforces total document quotas (`10` PDFs on Free, `50` PDFs on Pro) and supports local disk storage when UploadThing keys are absent.
2. **Shared Ingestion Pipeline (`src/lib/pdf-ingest.ts`)**
   - Validates remote PDF URLs through `assertTrustedPdfUrl()` (`https:` only, `utfs.io` / `*.ufs.sh` / `uploadthing.com` plus optional `ALLOWED_DOCUMENT_HOSTS`, blocking loopback/RFC1918/link-local hosts).
   - Extracts per-page text with `pdf-parse`, enforces plan page limits (`5` pages Free, `-1` unlimited sentinel Pro via `isPageLimitExceeded`), splits long pages into overlapping `1200`-char chunks with `200`-char overlap (`chunkText`), and upserts embeddings (`text-embedding-ada-002`) into Pinecone namespace `fileId`.
3. **Streaming RAG Endpoint (`src/app/api/message/route.ts`)**
   - Enforces authentication, sliding-window per-user rate limiting (`20` requests / `60s`), Zod bounds (`fileId` `1–64`, `message` `1–4000`), and ownership + `uploadStatus === "SUCCESS"` checks.
   - Embeds the user question, queries the top `4` vector matches from Pinecone namespace `file.id`, fetches the latest `6` messages chronologically, streams `gpt-4o-mini` tokens back via `ReadableStream`, and persists the completed assistant answer to PostgreSQL.
4. **Workspace & PDF Controls (`src/app/dashboard/[fileid]/page.tsx`)**
   - Split-pane workspace combining `PdfRenderer` (`react-pdf` page jump, zoom, 90° rotation) and `ChatWrapper` (optimistic updates, error rollback, cursor pagination, status polling).
5. **Subscriptions & Webhooks (`src/app/api/webhook/stripe/route.ts`)**
   - Signature-verified webhook handling `checkout.session.completed`, `invoice.payment_succeeded`, and `customer.subscription.deleted`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `16.4` (App Router), React `19.2`, TypeScript `5.9` |
| UI & Motion | Tailwind CSS v4, Radix UI, `motion` (`v15`), `lucide-react`, `geist`, `@fontsource/instrument-serif`, `next-themes`, `sonner` |
| Auth | `@clerk/nextjs` (`v7`) with `ClerkSafe` key-free fallback mode |
| API & Data | tRPC v11 (`superjson`), TanStack Query v5, Drizzle ORM (`0.45`), PostgreSQL (`pg`) |
| Document Processing | `pdf-parse` (`1.1.1`), overlapping text chunker (`src/lib/pdf-chunks.ts`), `react-pdf` (`10.4`) |
| AI & Vector Store | OpenAI (`text-embedding-ada-002` + `gpt-4o-mini`), `@pinecone-database/pinecone` |
| Storage & Billing | UploadThing (`v7`) + local demo storage, Stripe SDK (`18.5`) |

---

## Project Structure

```text
src/
  app/
    page.tsx                     # Navbar, Hero + Showcase, Bento, Stepper, Pricing, FAQ, Footer
    pricing/page.tsx             # Monthly/annual subscription tiers & FAQ flow
    auth-callback/page.tsx       # Open-redirect-safe user provisioning callback
    dashboard/
      page.tsx                   # User PDF library & upload modal
      billing/page.tsx           # Stripe subscription management portal
      [fileid]/page.tsx          # Split-pane PDF renderer + streaming RAG chat workspace
    api/
      health/route.ts            # Service health check
      file/[fileid]/route.ts     # Authenticated file streaming route
      message/route.ts           # Rate-limited Pinecone + OpenAI streaming endpoint
      upload/local/route.ts      # Local demo upload fallback
      uploadthing/               # Auth-gated file quotas & ingestion trigger
      webhook/stripe/route.ts    # Stripe signature verification & DB sync
      trpc/[trpc]/route.ts       # tRPC v11 handler
  components/
    site/                        # navbar.tsx, logo.tsx, faq.tsx, footer.tsx
    landing/                     # Hero.tsx, HeroShowcase.tsx, CapabilitiesBento.tsx, WorkflowStepper.tsx
    dashboard/                   # shell.tsx, upload-modal.tsx
    workspace/                   # DocumentWorkspace.tsx, PdfRenderer.tsx, ChatWrapper.tsx
    ui/                          # Radix UI primitives
  db/
    index.ts                     # PostgreSQL pool & Drizzle client
    schema.ts                    # users, files, chunks, messages tables
  server/
    trpc.ts                      # tRPC context & protected procedures
    routers/                     # files, subscription, billing, session routers
  lib/
    pdf-ingest.ts                # Shared SSRF-safe PDF parse, chunk, embed, Pinecone upsert
    pdf-chunks.ts                # Overlapping 1200/200 page chunk splitter
    pdf-limits.ts                # Plan limit helpers (-1 unlimited sentinel support)
    security.ts                  # SSRF host/URL validator, redirect allowlist, rate limiter
    motion.ts                    # Unified spring, easing, and stagger tokens
    storage.ts, usage.ts, stripe.ts, pinecone.ts, openai.ts, auth.ts
tests/
  security.test.ts               # Node test suite for SSRF, redirect, quotas, limiter, chunks
```

---

## Environment Variables

Copy [`.env.example`](./.env.example) to `.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Optional | Clerk frontend publishable key (falls back to local mode) |
| `CLERK_SECRET_KEY` | Optional | Clerk backend secret key |
| `OPENAI_API_KEY` | Optional | OpenAI API key for embeddings & `gpt-4o-mini` |
| `PINECONE_API_KEY` | Optional | Pinecone API key |
| `PINECONE_INDEX` | Optional | Pinecone `1536`-dimension index name |
| `UPLOADTHING_TOKEN` | Optional | UploadThing v7 token (falls back to local storage) |
| `ALLOWED_DOCUMENT_HOSTS` | Optional | Comma-separated extra trusted HTTPS hosts for PDF ingestion |
| `STRIPE_SECRET_KEY` | Optional | Stripe secret API key |
| `STRIPE_WEBHOOK_SECRET` | Optional | Stripe webhook signing secret |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical app URL (`http://localhost:3000` locally) |

---

## Local Development & Verification

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Push Drizzle schema to PostgreSQL
npx drizzle-kit push

# 4. Run tests, TypeScript check, and ESLint
npm test
npm run typecheck
npm run lint

# 5. Start development server
npm run dev
```

### Verification Snapshot

- `npm test`: `7/7` Node unit tests passing (`isPrivateOrReservedHost`, `assertTrustedPdfUrl`, `sanitizeRedirectOrigin`, `isPageLimitExceeded`, `createRateLimiter`, `sendMessageValidator`, `chunkText`)
- `npm run typecheck`: `tsc --noEmit` exited with code `0`
- `npm run lint`: `eslint .` reported zero errors and zero warnings

---

<div align="center">
  Built by <a href="https://github.com/kishanbuild/">@kishanbuild</a> · <a href="https://x.com/kishanbuild">X</a> · MIT License
</div>
