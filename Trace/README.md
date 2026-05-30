# Trace

Food sourcing transparency. Upload a packaged food label or barcode and Trace
extracts what is printed, checks public databases, and returns a
confidence-rated sourcing report — telling you what is **verified**, what is
**likely**, what is **possible**, what is **unknown**, and what was **not
detected**. It never claims certainty the data doesn't support.

## How it works

1. **Extract** — the uploaded image goes to the Claude vision API, which
   transcribes only what is actually printed (ingredients, claims, barcode,
   nutrition) and returns `null` for anything it can't read. It is instructed
   never to fabricate.
2. **Corroborate** — the barcode/name is looked up in **Open Food Facts**, with
   **USDA FoodData Central** as a fallback, to confirm product identity and pull
   structured label tags.
3. **Reason** — a pure-function **rules engine** detects ingredients (seed oils,
   added sugar, soy, additives, …), interprets printed claims (organic,
   grass-fed, non-GMO, …), infers ultra-processing, and — critically — assigns a
   confidence level to every finding. A printed "Organic" claim with no
   certification is `possible`, not `verified`; an Open Food Facts organic tag
   bumps it to `likely`.
4. **Report** — findings, a plain-English summary, open questions, and concrete
   "verify next" steps are persisted to Supabase and rendered as a sourcing
   report.

## Mock mode

**Trace runs end-to-end with no credentials at all.** Each integration turns
live the moment its environment variables are present (see `.env.example`):

| Integration         | Without credentials                              | With credentials                |
| ------------------- | ------------------------------------------------ | ------------------------------- |
| Claude vision       | uses a realistic sample label (`lib/analysis/sample.ts`) | live structured extraction |
| Open Food Facts     | skipped (no key needed; just network)            | barcode/name lookup             |
| USDA FoodData Central | skipped                                        | fallback lookup                 |
| Supabase (DB+Storage) | in-memory store seeded from `lib/mock-data.ts` | persisted scans + signed image URLs |

This means the same code path — `/api/analyze` → extract → corroborate → rules
engine → persist — runs whether or not anything is configured. The rules engine
is the product; the integrations are inputs to it.

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
npm run test:rules   # 28 assertions over the rules engine (no network/creds)
```

To go live, copy `.env.example` to `.env.local` and fill in any subset of the
variables. Apply `supabase/schema.sql` then `supabase/seed.sql` to your Supabase
project.

## Routes

| Route          | Purpose                                            |
| -------------- | -------------------------------------------------- |
| `/`            | Landing page + confidence-rating legend            |
| `/scan`        | Upload, preview, and animated analysis flow        |
| `/report/[id]` | Sourcing report for a scan                          |
| `/history`     | Saved scan history                                 |
| `/api/analyze` | POST an image (multipart) → `{ id }` of the report |

## Architecture

```
app/
  api/analyze/route.ts     POST handler (validates upload, runs pipeline)
  scan/ report/ history/   App Router pages
lib/
  env.ts                   feature flags + mock-mode detection
  types.ts                 domain types (mirror the Supabase schema)
  confidence.ts            the five confidence levels + glyphs
  analysis/
    dictionaries.ts        ingredient + claim rule definitions
    rules.ts               pure reasoning engine (unit-tested)
    build-report.ts        assemble a SourcingReport from inputs
    pipeline.ts            extract → corroborate → reason → persist
    sample.ts              realistic stand-in label for mock mode
  integrations/
    claude.ts              vision/structured extraction
    openfoodfacts.ts       barcode + name lookup
    usda.ts                FoodData Central fallback
  supabase/                server (service-role) + browser clients
  data/
    reports.ts             read/write reports (Supabase or in-memory)
    storage.ts             upload scan images to Storage
supabase/
  schema.sql               8 tables + RLS + triggers + storage bucket
  seed.sql                 ingredient & certification catalogs
scripts/test-rules.mts     standalone rules-engine tests
```

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn-style UI primitives ·
lucide-react · Supabase (Postgres + Storage) · Claude API · Open Food Facts ·
USDA FoodData Central. Designed for Vercel.

## Design system

Monochrome (near-black `#0A0A0A` / near-white `#F5F5F5`), no color accent.
Confidence is conveyed by a **status glyph** plus fill/outline and text
brightness — never by color alone — see [`lib/confidence.ts`](lib/confidence.ts)
and
[`components/trace/confidence-badge.tsx`](components/trace/confidence-badge.tsx).

## Before deploying

The repo pins `next@^14.2.33` (security-patched). Run `npm i` to lock, set the
environment variables in Vercel, apply the SQL, and deploy. Restaurant sourcing
(`restaurant_profiles`) is scaffolded in the schema for Phase 2.
