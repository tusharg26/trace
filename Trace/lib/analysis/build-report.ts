// Orchestrates a full sourcing report from the raw inputs: the Claude
// extraction, the Open Food Facts record, and the USDA record. This is the
// single place where identity is judged and the rules engine is run.

import type { OffProduct } from "@/lib/integrations/openfoodfacts";
import type { UsdaFood } from "@/lib/integrations/usda";
import type {
  Confidence,
  ExtractedLabel,
  SourcingReport,
} from "@/lib/types";
import {
  buildSummary,
  deriveQuestions,
  deriveVerifyNext,
  detectIngredients,
  interpretClaims,
  type AnalysisInput,
} from "./rules";

function stripEnPrefix(tags: string[]): string[] {
  return tags.map((t) => t.replace(/^en:/, "").replace(/-/g, " "));
}

function newId(): string {
  // crypto.randomUUID exists in the Node 18+ runtime used by the API route.
  try {
    return crypto.randomUUID();
  } catch {
    return `scan_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }
}

export interface BuildInput {
  extracted: ExtractedLabel;
  off: OffProduct | null;
  usda: UsdaFood | null;
  imageUrl?: string | null;
  id?: string;
  createdAt?: string;
}

export function buildReport(input: BuildInput): SourcingReport {
  const { extracted, off, usda } = input;

  // --- Identity ---
  const productName =
    extracted.productName || off?.productName || usda?.description || "Unidentified product";
  const brand = extracted.brand || off?.brand || usda?.brandOwner || null;
  const barcode = extracted.barcode || off?.barcode || null;

  let identityConfidence: Confidence;
  let identitySource: string | undefined;
  if (off) {
    identityConfidence = "verified";
    identitySource = "Open Food Facts";
  } else if (usda) {
    identityConfidence = "verified";
    identitySource = "USDA FoodData Central";
  } else if (extracted.productName) {
    identityConfidence = "likely";
    identitySource = "Label";
  } else {
    identityConfidence = "unknown";
  }

  // --- Rules input: prefer the photographed label, fall back to public data ---
  const ingredientsText =
    extracted.ingredientsRaw || off?.ingredientsText || usda?.ingredients || null;

  const analysisInput: AnalysisInput = {
    ingredientsText,
    offIngredientTags: off ? stripEnPrefix(off.ingredientsTags) : [],
    offLabelTags: off?.labelsTags ?? [],
    printedClaims: extracted.claims,
    novaGroup: off?.novaGroup ?? null,
  };

  const ingredients = detectIngredients(analysisInput);
  const claims = interpretClaims(analysisInput);
  const questions = deriveQuestions(analysisInput, identityConfidence);
  const verifyNext = deriveVerifyNext(ingredients, claims, questions);

  const summary = buildSummary({
    productName,
    identityConfidence,
    identitySource,
    ingredients,
    claims,
  });

  const sources: SourcingReport["sources"] = [
    { name: "Open Food Facts", url: "https://world.openfoodfacts.org" },
  ];
  if (usda) sources.push({ name: "USDA FoodData Central", url: "https://fdc.nal.usda.gov" });

  return {
    id: input.id ?? newId(),
    createdAt: input.createdAt ?? new Date().toISOString(),
    imageUrl: input.imageUrl ?? off?.imageUrl ?? null,
    identity: { productName, brand, barcode, identityConfidence, identitySource },
    summary,
    ingredients,
    claims,
    questions,
    verifyNext,
    sources,
  };
}
