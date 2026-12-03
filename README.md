<div align="center">

# InsightAI

**Citation-grounded PDF intelligence with isolated semantic RAG, real-time token streaming, and split-pane document viewing.**

[![Next.js](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?logo=prisma)](https://www.prisma.io/)
[![Pinecone](https://img.shields.io/badge/Pinecone-Vector_DB-000000)](https://www.pinecone.io/)
[![Stripe](https://img.shields.io/badge/Stripe-Subscriptions-635BFF?logo=stripe&logoColor=white)](https://stripe.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](https://opensource.org/licenses/MIT)

<img src="./public/Showcase.png" alt="InsightAI Dark/Light Landing, Bento Capabilities, and Billing Showcase" width="100%" />

</div>

---

## Overview

**InsightAI** lets researchers, students, and engineers upload PDFs, inspect documents alongside an interactive AI copilot, and query contents using vector retrieval grounded in extracted page numbers.

Each uploaded document goes through SSRF-validated ingestion (`pdf-parse` + overlapping `chunkText` windows), is embedded via OpenAI `text-embedding-ada-002` into its own **Pinecone namespace (`file.id`)**, and is queried through a rate-limited streaming endpoint powered by `gpt-4o-mini` and PostgreSQL chat persistence.

### Live Walkthrough

<div align="center">
  <img src="./public/insightai-demo.gif" alt="InsightAI Interactive Walkthrough" width="88%" />
</div>

- **Full-resolution captures**: [`public/insightai-demo.webm`](./public/insightai-demo.webm) · [`public/Hero.png`](./public/Hero.png) · [`public/Features.png`](./public/Features.png) · [`public/Pricing.png`](./public/Pricing.png)

---

## System Architecture

<div align="center">
  <img src="./public/architecture.png" alt="InsightAI Document RAG and Streaming Workspace Architecture" width="100%" />
</div>

### Request & Data Lifecycle

1. **Upload & Quota Guard (`src/app/api/uploadthing/core.ts`)**
   - Authenticates requests with Clerk (`currentUser`) and resolves the caller's Stripe subscription state before issuing upload routes (`freePdfUploader` up to `4MB`, `proPdfUploader` up to `16MB`).
   - Enforces total document quotas (`10` PDFs on Free, `50` PDFs on Pro) and ensures a `User` row exists in PostgreSQL before indexing.
2. **Shared Ingestion Pipeline (`src/lib/pdf-ingest.ts`)**
   - Used identically by both initial UploadThing callbacks and manual `trpc.retryFileProcessing` retries.
   - Validates remote PDF URLs through `assertTrustedPdfUrl()` (`https:` only, `utfs.io` / `*.ufs.sh` / `uploadthing.com` plus optional `ALLOWED_DOCUMENT_HOSTS`, blocking loopback/RFC1918/link-local hosts).
   - Extracts per-page text with `pdf-parse`, enforces plan page limits (`5` pages Free, `-1` unlimited sentinel Pro via `isPageLimitExceeded`), splits long pages into overlapping `1200`-char chunks (`chunkText`), and upserts embeddings (`text-embedding-ada-002`) into Pinecone namespace `fileId`.
3. **Streaming RAG Endpoint (`src/app/api/message/route.ts`)**
   - Enforces Clerk authentication, sliding-window per-user rate limiting (`20` requests / `60s`), Zod bounds (`fileId` `1–64`, `message` `1–4000`), and ownership + `uploadStatus === "SUCCESS"` checks.
   - Embeds the user question, queries the top `4` vector matches from Pinecone namespace `file.id`, fetches the latest `6` messages chronologically, streams `gpt-4o-mini` tokens back via `ReadableStream`, and persists the completed assistant answer to Prisma `Message`.
4. **Workspace & PDF Controls (`src/app/dashboard/[fileid]/page.tsx`)**
   - Split-pane workspace combining `PdfRenderer` (`react-pdf` page jump, zoom, 90° rotation, fullscreen view) and `ChatWrapper` (optimistic updates, error rollback + toast notifications, infinite scroll cursor pagination, status polling).
5. **Subscriptions & Webhooks (`src/app/api/webhook/stripe/route.ts`)**
   - Signature-verified webhook handling `checkout.session.completed`, `invoice.payment_succeeded`, and `customer.subscription.deleted` (supporting Stripe `2025-08-27.basil` period-end extraction).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `15.5` (App Router), React `19`, TypeScript `5` |
| UI & Styling | Tailwind CSS v4, Radix UI / shadcn/ui, `lucide-react`, `next-themes`, `canvas-confetti` |
| Auth | `@clerk/nextjs` with `ClerkSafe` key-free fallback mode |
| API & Data | tRPC v11 (`superjson`), TanStack Query v5, Prisma ORM (`v6.19`), PostgreSQL |
| Document Processing | `pdf-parse` (`1.1.1`), overlapping text chunker (`src/lib/pdf-chunks.ts`), `react-pdf` (`10`) |
| AI & Vector Store | OpenAI (`text-embedding-ada-002` + `gpt-4o-mini`), `@pinecone-database/pinecone` |
| Storage & Billing | UploadThing (`uploadthing`), Stripe SDK (`2025-08-27.basil`) |

---

## Project Structure

```text
prisma/
  schema.prisma                  # User, File, Message models + cascade & composite indexes
src/
  app/
    page.tsx                     # Hero landing, 3x2 capability grid, workflow, pricing, footer
    pricing/page.tsx             # Monthly/annual subscription tiers & FAQ flow
    auth-callback/page.tsx       # Open-redirect-safe user provisioning callback
    dashboard/
      page.tsx                   # User PDF library & upload modal
      billing/page.tsx           # Stripe subscription management portal
      [fileid]/                  # Split-pane PDF renderer + streaming RAG chat workspace
    api/
      message/route.ts           # Rate-limited Pinecone + OpenAI streaming endpoint
      uploadthing/core.ts        # Auth-gated file quotas & ingestion trigger
      webhook/stripe/route.ts    # Stripe signature verification & DB sync
      trpc/[trpc]/route.ts       # tRPC handler
  config/stripe.ts               # Free/Pro limits & price ID resolution
  lib/
    pdf-ingest.ts                # Shared SSRF-safe PDF parse, chunk, embed, Pinecone upsert
    pdf-chunks.ts                # Overlapping page chunk splitter
    pdf-limits.ts                # Plan limit helpers (-1 unlimited sentinel support)
    security.ts                  # SSRF host/URL validator, redirect allowlist, rate limiter
    stripe.ts                    # Stripe client & subscription helpers
    pinecone.ts                  # Lazy Pinecone client + namespace cleanup
    openai.ts                    # Lazy OpenAI client
tests/
  security.test.ts               # Node test suite for SSRF, redirect, quotas, limiter, chunks
```

---

## Environment Variables

Copy [`.env.example`](./.env.example) to `.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string for Prisma |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes (Auth) | Clerk frontend publishable key |
| `CLERK_SECRET_KEY` | Yes (Auth) | Clerk backend secret key |
| `OPENAI_API_KEY` | Yes (AI) | OpenAI API key for embeddings & `gpt-4o-mini` |
| `PINECONE_API_KEY` | Yes (Vector DB) | Pinecone API key |
| `PINECONE_INDEX` | Yes (Vector DB) | Pinecone `1536`-dimension index name (defaults to `insightai`) |
| `UPLOADTHING_TOKEN` | Yes (Uploads) | UploadThing v7 token |
| `ALLOWED_DOCUMENT_HOSTS` | Optional | Comma-separated extra trusted HTTPS hosts for PDF ingestion |
| `STRIPE_SECRET_KEY` | Optional | Stripe secret API key |
| `STRIPE_WEBHOOK_SECRET` | Optional | Stripe webhook signing secret |
| `STRIPE_PRO_MONTHLY_PRICE_ID` / `_TEST` | Optional | Override Stripe recurring monthly Pro price IDs |
| `STRIPE_PRO_YEARLY_PRICE_ID` / `_TEST` | Optional | Override Stripe recurring annual Pro price IDs |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical app URL (`http://localhost:3000` locally) |

---

## Local Development & Verification

```bash
# 1. Install dependencies (runs `prisma generate` via postinstall)
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Push schema to PostgreSQL
npx prisma db push

# 4. Run tests, TypeScript check, and ESLint
npm test
npm run typecheck
npm run lint

# 5. Start development server (or production build)
npm run dev
```

### Verification Snapshot

- `npm test`: `7/7` Node unit tests passing (`isPrivateOrReservedHost`, `assertTrustedPdfUrl`, `sanitizeRedirectOrigin`, `isPageLimitExceeded`, `createRateLimiter`, `sendMessageValidator`, `chunkText`)
- `npm run typecheck`: `tsc --noEmit` exited with code `0`
- `npm run lint`: `next lint --max-warnings 0` reported zero errors and zero warnings
- `npm run build`: `next build` (`Next.js 15.5.29`) compiled cleanly across all `10/10` routes

---

<div align="center">
  Built by <a href="https://github.com/thekishandev">@thekishandev</a> · MIT License
</div>
