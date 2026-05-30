// The rules engine. Pure functions, no I/O — fully unit-testable. Given an
// extracted label plus optional Open Food Facts data, it produces
// confidence-rated findings. The guiding principle: only claim what the
// evidence supports, and say "unknown" rather than guess.

import type { Confidence, Finding } from "@/lib/types";
import {
  CLAIM_RULES,
  DEFAULT_REPORTED_CLAIMS,
  INGREDIENT_RULES,
  type ClaimRule,
} from "./dictionaries";

const CONF_RANK: Record<Confidence, number> = {
  verified: 4,
  likely: 3,
  possible: 2,
  unknown: 1,
  not_detected: 0,
};

export function strongerConfidence(a: Confidence, b: Confidence): Confidence {
  return CONF_RANK[a] >= CONF_RANK[b] ? a : b;
}

export interface AnalysisInput {
  ingredientsText: string | null;
  /** Open Food Facts ingredient tags, normalized (no "en:" prefix). */
  offIngredientTags?: string[];
  /** Open Food Facts label tags, e.g. ["en:organic"]. */
  offLabelTags?: string[];
  /** Claims literally printed on the photographed label. */
  printedClaims?: string[];
  /** Open Food Facts NOVA processing group, 1..4. */
  novaGroup?: number | null;
}

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function findAlias(haystack: string, aliases: string[]): string | null {
  for (const a of aliases) {
    const alias = norm(a);
    // Word-ish boundary so "corn" doesn't match "popcorn" spuriously but
    // "corn syrup" still matches.
    const re = new RegExp(`(^|[^a-z])${escapeRegExp(alias)}([^a-z]|$)`, "i");
    if (re.test(haystack)) return a;
  }
  return null;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ---------------------------------------------------------------------------
// Ingredient detection
// ---------------------------------------------------------------------------
export function detectIngredients(input: AnalysisInput): Finding[] {
  const text = input.ingredientsText ? norm(input.ingredientsText) : "";
  const tagText = (input.offIngredientTags ?? []).join(" ").toLowerCase();
  const haveText = text.length > 0;
  const haveTags = tagText.length > 0;

  const findings: Finding[] = [];
  let order = 0;

  for (const rule of INGREDIENT_RULES) {
    const matchInText = haveText ? findAlias(text, rule.aliases) : null;
    const matchInTags = haveTags ? findAlias(tagText, rule.aliases) : null;

    let confidence: Confidence;
    let source: string | undefined;
    let note: string | undefined;

    if (matchInText) {
      confidence = "verified";
      source = "Label";
      note = `Listed on the ingredient panel ("${matchInText}").`;
    } else if (matchInTags) {
      confidence = "verified";
      source = "Open Food Facts";
      note = `Present in the Open Food Facts ingredient record ("${matchInTags}").`;
    } else if (haveText || haveTags) {
      confidence = "not_detected";
      source = haveText ? "Label" : "Open Food Facts";
    } else {
      confidence = "unknown";
      note = "Ingredient list was not legible.";
    }

    findings.push({
      id: `ing-${rule.slug}`,
      label: rule.label,
      kind: "ingredient",
      confidence,
      source,
      note,
    });
    order += 1;
  }

  // Ultra-processed indicator — synthesized, not a single ingredient.
  findings.push(ultraProcessedFinding(input, findings));

  // Sort: verified findings first, then the rest, preserving rule order within.
  return findings.sort(
    (a, b) => CONF_RANK[b.confidence] - CONF_RANK[a.confidence],
  );
}

function ultraProcessedFinding(
  input: AnalysisInput,
  ingredientFindings: Finding[],
): Finding {
  const additiveSlugs = new Set([
    "ing-artificial_color",
    "ing-artificial_sweetener",
    "ing-preservative",
    "ing-gum_stabilizer",
    "ing-natural_flavor",
  ]);
  const additiveHits = ingredientFindings.filter(
    (f) => additiveSlugs.has(f.id) && f.confidence === "verified",
  ).length;

  if (input.novaGroup === 4) {
    return {
      id: "ing-ultra_processed",
      label: "Ultra-processed (indicators)",
      kind: "ingredient",
      confidence: "verified",
      source: "Open Food Facts",
      note: "Classified NOVA group 4 (ultra-processed) by Open Food Facts.",
    };
  }
  if (additiveHits >= 2) {
    return {
      id: "ing-ultra_processed",
      label: "Ultra-processed (indicators)",
      kind: "ingredient",
      confidence: "likely",
      source: "Label",
      note: `Multiple industrial additives detected (${additiveHits}).`,
    };
  }
  if (input.ingredientsText) {
    return {
      id: "ing-ultra_processed",
      label: "Ultra-processed (indicators)",
      kind: "ingredient",
      confidence: additiveHits === 1 ? "possible" : "not_detected",
      source: "Label",
      note: additiveHits === 1 ? "One industrial additive detected." : undefined,
    };
  }
  return {
    id: "ing-ultra_processed",
    label: "Ultra-processed (indicators)",
    kind: "ingredient",
    confidence: "unknown",
    note: "Not enough of the ingredient list was legible to judge.",
  };
}

// ---------------------------------------------------------------------------
// Claim interpretation
// ---------------------------------------------------------------------------
export function interpretClaims(input: AnalysisInput): Finding[] {
  const printed = (input.printedClaims ?? []).map(norm).join(" | ");
  const offLabels = (input.offLabelTags ?? []).map((t) => t.toLowerCase());
  const text = input.ingredientsText ? norm(input.ingredientsText) : "";
  const reported = new Set(DEFAULT_REPORTED_CLAIMS);
  const findings: Finding[] = [];

  for (const rule of CLAIM_RULES) {
    const printedMatch = printed ? findAlias(printed, rule.aliases) : null;
    const offMatch = rule.offTags.some((t) => offLabels.includes(t));

    const finding = rateClaim(rule, {
      printedMatch,
      offMatch,
      ingredientsText: text,
    });

    // Only emit a finding if the claim is present somewhere, is confirmable
    // from the ingredient list, or is in the always-reported set.
    if (
      printedMatch ||
      offMatch ||
      rule.confirmableFromIngredients ||
      reported.has(rule.slug)
    ) {
      findings.push(finding);
    }
  }

  return findings.sort(
    (a, b) => CONF_RANK[b.confidence] - CONF_RANK[a.confidence],
  );
}

function rateClaim(
  rule: ClaimRule,
  ctx: { printedMatch: string | null; offMatch: boolean; ingredientsText: string },
): Finding {
  // Claims confirmable directly from the ingredient list (whole grain).
  if (rule.slug === "whole_grain") {
    const inList = ctx.ingredientsText
      ? findAlias(ctx.ingredientsText, rule.aliases)
      : null;
    if (inList) {
      return claimFinding(rule, "verified", "Label", "Confirmed from the ingredient list.");
    }
    if (ctx.printedMatch) {
      return claimFinding(rule, "possible", "Label", "Claimed on the package but not reflected in the ingredient list.");
    }
    return claimFinding(rule, "not_detected", "Label");
  }

  // Certification-style claims: a printed claim is only "possible" on its own;
  // corroboration by a second source bumps it to "likely". Trace never marks
  // these "verified" without a certification number it cannot see in a photo.
  if (ctx.printedMatch && ctx.offMatch) {
    return claimFinding(rule, "likely", "Label + Open Food Facts", "Printed on the package and present in the public record, but not independently certified here.");
  }
  if (ctx.printedMatch) {
    return claimFinding(rule, "possible", "Label", "Printed on the package; could not be independently verified.");
  }
  if (ctx.offMatch) {
    return claimFinding(rule, "possible", "Open Food Facts", "Listed in the public record but not seen on the photographed label.");
  }
  return claimFinding(rule, "not_detected", "Label + Open Food Facts");
}

function claimFinding(
  rule: ClaimRule,
  confidence: Confidence,
  source: string,
  note?: string,
): Finding {
  return { id: `claim-${rule.slug}`, label: rule.label, kind: "claim", confidence, source, note };
}

// ---------------------------------------------------------------------------
// Open questions + "what to verify next"
// ---------------------------------------------------------------------------
export function deriveQuestions(
  input: AnalysisInput,
  identityConfidence: Confidence,
): Finding[] {
  const text = input.ingredientsText ? norm(input.ingredientsText) : "";
  const questions: Finding[] = [];

  if (identityConfidence === "unknown" || identityConfidence === "not_detected") {
    questions.push(q("identity", "Product identity", "No barcode match and not enough detail to identify the product."));
  }
  if (!input.ingredientsText) {
    questions.push(q("ingredients", "Full ingredient list", "The ingredient panel was not legible in the photo."));
  }
  if (text.includes("oat")) {
    questions.push(q("glyphosate", "Oat sourcing / glyphosate residue", "Oats are commonly desiccated with glyphosate; no testing data is published on the label."));
  }
  if (text.includes("honey")) {
    questions.push(q("honey", "Honey origin", "Country of origin is not stated on the label."));
  }
  if (text.includes("palm")) {
    questions.push(q("palm", "Palm oil sourcing", "Sustainability of the palm oil is not indicated."));
  }
  return questions;
}

function q(slug: string, label: string, note: string): Finding {
  return { id: `q-${slug}`, label, kind: "question", confidence: "unknown", note };
}

export function deriveVerifyNext(
  ingredientFindings: Finding[],
  claimFindings: Finding[],
  questions: Finding[],
): string[] {
  const out: string[] = [];

  for (const c of claimFindings) {
    if (c.confidence === "possible" || c.confidence === "likely") {
      const rule = CLAIM_RULES.find((r) => `claim-${r.slug}` === c.id);
      if (rule?.verifyHint) out.push(rule.verifyHint);
    }
  }
  if (questions.some((x) => x.id === "q-glyphosate")) {
    out.push("Ask the brand whether their oats are tested for glyphosate.");
  }
  if (ingredientFindings.some((f) => f.id === "ing-natural_flavor" && f.confidence === "verified")) {
    out.push("Ask the manufacturer what the natural flavoring is made from.");
  }
  if (ingredientFindings.some((f) => f.id === "ing-seed_oil" && f.confidence === "verified")) {
    out.push("Confirm whether the oil is expeller-pressed if that matters to you.");
  }
  if (questions.some((x) => x.id === "q-identity" || x.id === "q-ingredients")) {
    out.push("Re-scan with the barcode and ingredient panel in clear focus.");
  }

  // De-dupe while preserving order, cap at a tidy number.
  return Array.from(new Set(out)).slice(0, 5);
}

// ---------------------------------------------------------------------------
// Plain-English summary
// ---------------------------------------------------------------------------
export function buildSummary(opts: {
  productName: string;
  identityConfidence: Confidence;
  identitySource?: string;
  ingredients: Finding[];
  claims: Finding[];
}): string {
  const { identityConfidence, ingredients, claims, identitySource } = opts;
  const verifiedIng = ingredients.filter((f) => f.confidence === "verified");
  const has = (id: string) => verifiedIng.some((f) => f.id === id);

  const parts: string[] = [];

  if (identityConfidence === "verified") {
    parts.push(
      `This product is identifiable${identitySource ? ` (confirmed in ${identitySource})` : ""} and its ingredient panel is readable.`,
    );
  } else if (identityConfidence === "unknown" || identityConfidence === "not_detected") {
    parts.push("This product could not be confidently identified from the image.");
  } else {
    parts.push("This product is partially identifiable.");
  }

  const flagged: string[] = [];
  if (has("ing-added_sugar")) flagged.push("added sugar");
  if (has("ing-seed_oil")) flagged.push("a seed oil");
  if (has("ing-soy")) flagged.push("soy");
  if (has("ing-artificial_color")) flagged.push("artificial color");
  if (has("ing-ultra_processed")) flagged.push("ultra-processed indicators");
  if (flagged.length) {
    parts.push(`It contains ${listToProse(flagged)}.`);
  }

  const verifiedClaims = claims.filter((c) => c.confidence === "verified" || c.confidence === "likely");
  const notFoundClaims = claims.filter((c) => c.confidence === "not_detected");
  if (verifiedClaims.length) {
    parts.push(`Supported claims: ${listToProse(verifiedClaims.map((c) => c.label.toLowerCase()))}.`);
  }
  if (notFoundClaims.length) {
    parts.push(
      `No evidence was found for ${listToProse(notFoundClaims.map((c) => c.label.toLowerCase()))} — neither printed nor in the public record.`,
    );
  }

  return parts.join(" ");
}

function listToProse(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}
