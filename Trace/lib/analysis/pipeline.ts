// The end-to-end analysis pipeline, isolated from the HTTP layer so it can be
// reused and tested. Steps: (1) vision extraction, (2) Open Food Facts +
// USDA enrichment, (3) rules engine via buildReport, (4) persistence.

import { features } from "@/lib/env";
import { extractLabel } from "@/lib/integrations/claude";
import { lookupProduct } from "@/lib/integrations/openfoodfacts";
import { searchFood } from "@/lib/integrations/usda";
import { buildReport } from "./build-report";
import { SAMPLE_EXTRACTED_LABEL } from "./sample";
import { saveReport } from "@/lib/data/reports";
import { uploadScanImage } from "@/lib/data/storage";
import type { SourcingReport } from "@/lib/types";

export async function analyzeImage(opts: {
  bytes: Uint8Array;
  mimeType: string;
  userId: string | null;
}): Promise<SourcingReport> {
  const { bytes, mimeType, userId } = opts;

  // 1. Vision extraction (or the representative sample in mock mode).
  const extracted = features.claude
    ? (await extractLabel(Buffer.from(bytes).toString("base64"), mimeType)) ??
      SAMPLE_EXTRACTED_LABEL
    : SAMPLE_EXTRACTED_LABEL;

  // 2. Public-database enrichment (best-effort; null on failure).
  const off = await lookupProduct(extracted.barcode, extracted.productName);
  const usda = off ? null : await searchFood(extracted.productName ?? "", extracted.barcode);

  // 3. Store the image (no-op without Supabase).
  const upload = await uploadScanImage(bytes, mimeType, userId);

  // 4. Build the confidence-rated report through the rules engine.
  const report = buildReport({
    extracted,
    off,
    usda,
    imageUrl: upload?.url ?? null,
  });

  // 5. Persist (DB when configured, in-memory otherwise).
  await saveReport(report, userId);

  return report;
}
