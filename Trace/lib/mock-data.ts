import type { ScanSummary, SourcingReport } from "./types";

// Mock layer. Everything here is hand-authored sample data so the frontend is
// fully clickable before Supabase / Claude / Open Food Facts are wired in.
// When the API lands, replace these functions with real fetches — the return
// types stay identical.

const REPORTS: Record<string, SourcingReport> = {
  "oat-granola": {
    id: "oat-granola",
    createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    imageUrl: null,
    identity: {
      productName: "Oat-Based Granola",
      brand: "Generic Brand",
      barcode: "852 39 000 124",
      identityConfidence: "verified",
      identitySource: "Open Food Facts",
    },
    summary:
      "This product is identifiable and its ingredient panel is readable. It contains added cane sugar and a seed oil (sunflower), and includes soy. No evidence supports organic, non-GMO, or grass-fed claims — none were printed and no public record was found.",
    ingredients: [
      { id: "i1", label: "Seed oil (sunflower)", kind: "ingredient", confidence: "verified", source: "Label", note: "Listed explicitly in the ingredient panel." },
      { id: "i2", label: "Added sugar (cane sugar)", kind: "ingredient", confidence: "verified", source: "Label", note: "Cane sugar appears as the second ingredient." },
      { id: "i3", label: "Soy (lecithin)", kind: "ingredient", confidence: "verified", source: "Label", note: "Soy lecithin is present; relevant for soy avoidance." },
      { id: "i4", label: "Natural flavor", kind: "ingredient", confidence: "verified", source: "Label", note: "Composition undisclosed by the manufacturer." },
      { id: "i5", label: "Corn derivatives", kind: "ingredient", confidence: "not_detected", source: "Label", note: "No corn-derived ingredient named on the panel." },
      { id: "i6", label: "Artificial colors", kind: "ingredient", confidence: "not_detected", source: "Label" },
      { id: "i7", label: "Gums / stabilizers", kind: "ingredient", confidence: "not_detected", source: "Label" },
    ],
    claims: [
      { id: "c1", label: "Whole grain", kind: "claim", confidence: "verified", source: "Label", note: "Whole grain oats are the first listed ingredient." },
      { id: "c2", label: "Organic", kind: "claim", confidence: "not_detected", source: "Label + OFF", note: "No certification mark or number found." },
      { id: "c3", label: "Non-GMO", kind: "claim", confidence: "not_detected", source: "Label + OFF" },
      { id: "c4", label: "Grass-fed / pasture-raised", kind: "claim", confidence: "not_detected", source: "Label", note: "Not applicable to a plant-based product, and not claimed." },
    ],
    questions: [
      { id: "q1", label: "Oat sourcing / glyphosate residue", kind: "question", confidence: "unknown", note: "Oats are commonly desiccated with glyphosate; no testing data published." },
      { id: "q2", label: "Honey origin", kind: "question", confidence: "unknown", note: "Country of origin not stated on the label." },
    ],
    verifyNext: [
      "Ask the brand whether their oats are tested for glyphosate.",
      "Confirm the sunflower oil is expeller-pressed if that matters to you.",
      "No organic certification number was found — check the packaging for one.",
    ],
    sources: [
      { name: "Open Food Facts", url: "https://world.openfoodfacts.org" },
      { name: "USDA FoodData Central", url: "https://fdc.nal.usda.gov" },
    ],
  },

  "beef-sticks": {
    id: "beef-sticks",
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    identity: {
      productName: "Grass-Fed Beef Sticks",
      brand: "Roam Co.",
      barcode: "194 87 220 551",
      identityConfidence: "verified",
      identitySource: "Open Food Facts",
    },
    summary:
      "Product identity is confirmed and the panel is clean — short ingredient list, no seed oils, no added sugar. The grass-fed claim is printed on the package but could not be independently verified against a certifying body.",
    ingredients: [
      { id: "i1", label: "Seed oil", kind: "ingredient", confidence: "not_detected", source: "Label" },
      { id: "i2", label: "Added sugar", kind: "ingredient", confidence: "not_detected", source: "Label" },
      { id: "i3", label: "Preservatives", kind: "ingredient", confidence: "likely", source: "Label", note: "“Celery powder” is a natural nitrate source used to cure." },
      { id: "i4", label: "Natural flavor", kind: "ingredient", confidence: "verified", source: "Label" },
    ],
    claims: [
      { id: "c1", label: "Grass-fed", kind: "claim", confidence: "possible", source: "Label", note: "Printed on package; no third-party certification found." },
      { id: "c2", label: "No added hormones", kind: "claim", confidence: "likely", source: "Label", note: "Hormones are prohibited in beef labeling claims of this type." },
      { id: "c3", label: "Organic", kind: "claim", confidence: "not_detected", source: "Label + OFF" },
    ],
    questions: [
      { id: "q1", label: "Finishing diet (grass vs. grain-finished)", kind: "question", confidence: "unknown", note: "“Grass-fed” does not always mean grass-finished." },
    ],
    verifyNext: [
      "Ask whether the cattle are grass-finished, not just grass-fed.",
      "Request the certifying body behind the grass-fed claim.",
    ],
    sources: [{ name: "Open Food Facts", url: "https://world.openfoodfacts.org" }],
  },

  "cold-brew": {
    id: "cold-brew",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    identity: {
      productName: "Cold Brew Concentrate",
      brand: null,
      barcode: null,
      identityConfidence: "unknown",
      identitySource: undefined,
    },
    summary:
      "The product could not be identified. No barcode was visible and no matching record was found in Open Food Facts. The few words extracted from the image were not enough to make confident claims. A clearer photo of the ingredient panel would help.",
    ingredients: [
      { id: "i1", label: "Coffee", kind: "ingredient", confidence: "likely", source: "Image text", note: "Word “cold brew” detected; ingredients panel not legible." },
      { id: "i2", label: "Added sugar", kind: "ingredient", confidence: "unknown", source: "Image text" },
      { id: "i3", label: "Seed oil", kind: "ingredient", confidence: "unknown", source: "Image text" },
    ],
    claims: [
      { id: "c1", label: "Organic", kind: "claim", confidence: "unknown", source: "Image text" },
    ],
    questions: [
      { id: "q1", label: "Product identity", kind: "question", confidence: "unknown", note: "No barcode and no database match." },
      { id: "q2", label: "Full ingredient list", kind: "question", confidence: "unknown", note: "Ingredient panel was not readable in the photo." },
    ],
    verifyNext: [
      "Re-scan with the ingredient panel and barcode in clear focus.",
      "If there is no barcode, photograph the brand name and net weight.",
    ],
    sources: [{ name: "Open Food Facts", url: "https://world.openfoodfacts.org" }],
  },
};

const HISTORY: ScanSummary[] = [
  { id: "oat-granola", productName: "Oat-Based Granola", brand: "Generic Brand", topConfidence: "verified", createdAt: REPORTS["oat-granola"].createdAt, imageUrl: null },
  { id: "beef-sticks", productName: "Grass-Fed Beef Sticks", brand: "Roam Co.", topConfidence: "possible", createdAt: REPORTS["beef-sticks"].createdAt, imageUrl: null },
  { id: "cold-brew", productName: "Cold Brew Concentrate", brand: null, topConfidence: "unknown", createdAt: REPORTS["cold-brew"].createdAt, imageUrl: null },
  { id: "tortilla-chips", productName: "Tortilla Chips", brand: "Field Day", topConfidence: "verified", createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), imageUrl: null },
  { id: "protein-bar", productName: "Protein Bar", brand: null, topConfidence: "possible", createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), imageUrl: null },
];

// --- Accessors. Swap these for real data sources later. ---

export function getReport(id: string): SourcingReport | null {
  return REPORTS[id] ?? null;
}

export function getDefaultReport(): SourcingReport {
  return REPORTS["oat-granola"];
}

export function getHistory(): ScanSummary[] {
  return [...HISTORY].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export const SCAN_STEPS: string[] = [
  "Extracting text from image",
  "Identifying product & brand",
  "Searching Open Food Facts",
  "Cross-checking USDA FoodData",
  "Applying certification rules",
];
