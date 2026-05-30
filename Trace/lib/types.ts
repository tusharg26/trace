// Domain types for Trace. These intentionally mirror the planned Supabase
// schema (users, scans, extracted_labels, products, ingredients,
// certifications, scan_results, restaurant_profiles) so the mock layer and the
// future API layer can share one contract.

export type Confidence =
  | "verified" // confirmed from the label itself or a trusted public record
  | "likely" // strongly implied by the ingredient list / available data
  | "possible" // plausible but not confirmed
  | "unknown" // not enough data to make a call
  | "not_detected"; // searched, found no supporting evidence

export type FindingKind = "ingredient" | "claim" | "question";

export interface Finding {
  id: string;
  label: string;
  kind: FindingKind;
  confidence: Confidence;
  /** Where the conclusion came from, e.g. "Label", "Open Food Facts". */
  source?: string;
  /** One short plain-English line explaining the rating. */
  note?: string;
}

export interface NutritionFact {
  label: string;
  value: string;
}

export interface ExtractedLabel {
  productName: string | null;
  brand: string | null;
  barcode: string | null;
  ingredientsRaw: string | null;
  allergens: string[];
  claims: string[]; // claims literally printed on the package
  nutrition: NutritionFact[];
  /** 0-1 OCR confidence reported by the vision model. */
  ocrConfidence: number;
}

export interface SourcingReport {
  id: string;
  createdAt: string; // ISO timestamp
  imageUrl: string | null;
  identity: {
    productName: string;
    brand: string | null;
    barcode: string | null;
    identityConfidence: Confidence;
    identitySource?: string;
  };
  summary: string; // plain-English, the headline takeaway
  ingredients: Finding[];
  claims: Finding[];
  questions: Finding[]; // open / unknowns
  verifyNext: string[]; // "what to verify next" action items
  sources: { name: string; url?: string }[];
}

export interface ScanSummary {
  id: string;
  productName: string;
  brand: string | null;
  topConfidence: Confidence; // headline rating for the list view
  createdAt: string;
  imageUrl: string | null;
}
