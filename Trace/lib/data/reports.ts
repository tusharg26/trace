// Data access layer. The pages and API route only talk to these functions —
// they never touch Supabase or the mock store directly. When Supabase is
// configured the reports are persisted to and read from Postgres; otherwise an
// in-memory store (seeded with the sample reports) keeps the app fully usable.

import { features } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase/server";
import type { Confidence, ScanSummary, SourcingReport, Finding } from "@/lib/types";
import { getHistory as mockHistory, getReport as mockReport } from "@/lib/mock-data";

// --- in-memory store (mock mode) ----------------------------------------
// Seeded lazily from the sample data so links in History resolve and any new
// scans created during a dev session show up immediately.
const memory = new Map<string, SourcingReport>();
let seeded = false;
function ensureSeed() {
  if (seeded) return;
  for (const s of mockHistory()) {
    const r = mockReport(s.id);
    if (r) memory.set(r.id, r);
  }
  seeded = true;
}

function topConfidence(r: SourcingReport): Confidence {
  return r.identity.identityConfidence;
}

// --- public API ----------------------------------------------------------

export async function getReport(id: string): Promise<SourcingReport | null> {
  if (features.supabase) return getReportFromDb(id);
  ensureSeed();
  return memory.get(id) ?? null;
}

export async function getHistory(): Promise<ScanSummary[]> {
  if (features.supabase) return getHistoryFromDb();
  ensureSeed();
  return Array.from(memory.values())
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .map((r) => ({
      id: r.id,
      productName: r.identity.productName,
      brand: r.identity.brand,
      topConfidence: topConfidence(r),
      createdAt: r.createdAt,
      imageUrl: r.imageUrl,
    }));
}

export async function saveReport(
  report: SourcingReport,
  userId: string | null,
): Promise<void> {
  if (features.supabase) {
    await saveReportToDb(report, userId);
    return;
  }
  ensureSeed();
  memory.set(report.id, report);
}

// --- Supabase implementations -------------------------------------------

async function saveReportToDb(report: SourcingReport, userId: string | null) {
  const db = getServiceClient();
  if (!db) return;

  await db.from("scans").insert({
    id: report.id,
    user_id: userId,
    image_url: report.imageUrl,
    status: "complete",
    product_name: report.identity.productName,
    brand: report.identity.brand,
    barcode: report.identity.barcode,
    identity_confidence: report.identity.identityConfidence,
    identity_source: report.identity.identitySource ?? null,
    summary: report.summary,
    verify_next: report.verifyNext,
    sources: report.sources,
    created_at: report.createdAt,
  });

  const rows = [...report.ingredients, ...report.claims, ...report.questions].map(
    (f, i) => ({
      scan_id: report.id,
      kind: f.kind,
      label: f.label,
      confidence: f.confidence,
      source: f.source ?? null,
      note: f.note ?? null,
      sort_order: i,
    }),
  );
  if (rows.length) await db.from("scan_results").insert(rows);
}

async function getReportFromDb(id: string): Promise<SourcingReport | null> {
  const db = getServiceClient();
  if (!db) return null;

  const { data: scan } = await db.from("scans").select("*").eq("id", id).single();
  if (!scan) return null;

  const { data: results } = await db
    .from("scan_results")
    .select("*")
    .eq("scan_id", id)
    .order("sort_order", { ascending: true });

  const findings = (results ?? []) as any[];
  const byKind = (kind: string): Finding[] =>
    findings
      .filter((r) => r.kind === kind)
      .map((r) => ({
        id: r.id,
        label: r.label,
        kind: r.kind,
        confidence: r.confidence,
        source: r.source ?? undefined,
        note: r.note ?? undefined,
      }));

  return {
    id: scan.id,
    createdAt: scan.created_at,
    imageUrl: scan.image_url,
    identity: {
      productName: scan.product_name ?? "Unidentified product",
      brand: scan.brand ?? null,
      barcode: scan.barcode ?? null,
      identityConfidence: scan.identity_confidence ?? "unknown",
      identitySource: scan.identity_source ?? undefined,
    },
    summary: scan.summary ?? "",
    ingredients: byKind("ingredient"),
    claims: byKind("claim"),
    questions: byKind("question"),
    verifyNext: Array.isArray(scan.verify_next) ? scan.verify_next : [],
    sources: Array.isArray(scan.sources) ? scan.sources : [],
  };
}

async function getHistoryFromDb(): Promise<ScanSummary[]> {
  const db = getServiceClient();
  if (!db) return [];
  const { data } = await db
    .from("scans")
    .select("id, product_name, brand, identity_confidence, image_url, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((s: any) => ({
    id: s.id,
    productName: s.product_name ?? "Unidentified product",
    brand: s.brand ?? null,
    topConfidence: (s.identity_confidence ?? "unknown") as Confidence,
    createdAt: s.created_at,
    imageUrl: s.image_url,
  }));
}
