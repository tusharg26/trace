import type { ExtractedLabel } from "@/lib/types";

// A representative extraction used in mock mode (no Claude key configured) so
// the full pipeline — rules engine, lookups, report builder — runs for real
// against realistic input instead of returning a canned report.
export const SAMPLE_EXTRACTED_LABEL: ExtractedLabel = {
  productName: "Oat-Based Granola",
  brand: "Generic Brand",
  barcode: "8523900012 4",
  ingredientsRaw:
    "Whole grain oats, cane sugar, sunflower oil, honey, almonds, natural flavor, soy lecithin, salt.",
  allergens: ["Contains: almonds, soy"],
  claims: ["Whole grain", "Made with real honey"],
  nutrition: [
    { label: "Serving size", value: "2/3 cup (55g)" },
    { label: "Calories", value: "240" },
    { label: "Total sugars", value: "12g" },
    { label: "Added sugars", value: "9g" },
    { label: "Protein", value: "5g" },
  ],
  ocrConfidence: 0.92,
};
