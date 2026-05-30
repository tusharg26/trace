// Claude vision client. Sends the uploaded label image to the Anthropic
// Messages API and uses a forced tool call to get strictly-structured
// extraction back. We deliberately instruct the model to transcribe only what
// is visible and to leave fields null when unsure — Trace never invents data.

import { env, features } from "@/lib/env";
import type { ExtractedLabel } from "@/lib/types";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

const EXTRACT_TOOL = {
  name: "record_label",
  description:
    "Record only the information that is actually visible on the food label image.",
  input_schema: {
    type: "object",
    properties: {
      product_name: { type: ["string", "null"], description: "Product name as printed, or null if not visible." },
      brand: { type: ["string", "null"], description: "Brand/manufacturer as printed, or null." },
      barcode: { type: ["string", "null"], description: "Barcode digits if legible, else null." },
      ingredients_raw: { type: ["string", "null"], description: "The full ingredient list verbatim, or null if not legible." },
      allergens: { type: "array", items: { type: "string" }, description: "Declared allergens (e.g. 'Contains: soy, milk')." },
      claims: { type: "array", items: { type: "string" }, description: "Marketing/certification claims literally printed on the package (e.g. 'Organic', 'Non-GMO', 'Grass-Fed')." },
      nutrition: {
        type: "array",
        items: {
          type: "object",
          properties: { label: { type: "string" }, value: { type: "string" } },
          required: ["label", "value"],
        },
        description: "Nutrition facts rows that are legible.",
      },
      ocr_confidence: { type: "number", description: "Your confidence (0..1) that the text was read correctly." },
    },
    required: ["allergens", "claims", "nutrition", "ocr_confidence"],
  },
} as const;

const SYSTEM_PROMPT =
  "You are the extraction step of Trace, a food sourcing transparency tool. " +
  "Transcribe ONLY what is visibly printed on the label. Do not infer, guess, " +
  "or normalize. If a field is not visible or not legible, return null (or an " +
  "empty array). Never fabricate ingredients, claims, or a barcode. Report a " +
  "realistic ocr_confidence between 0 and 1.";

interface RawExtract {
  product_name?: string | null;
  brand?: string | null;
  barcode?: string | null;
  ingredients_raw?: string | null;
  allergens?: string[];
  claims?: string[];
  nutrition?: { label: string; value: string }[];
  ocr_confidence?: number;
}

function normalize(raw: RawExtract): ExtractedLabel {
  return {
    productName: raw.product_name ?? null,
    brand: raw.brand ?? null,
    barcode: raw.barcode ?? null,
    ingredientsRaw: raw.ingredients_raw ?? null,
    allergens: Array.isArray(raw.allergens) ? raw.allergens : [],
    claims: Array.isArray(raw.claims) ? raw.claims : [],
    nutrition: Array.isArray(raw.nutrition) ? raw.nutrition : [],
    ocrConfidence:
      typeof raw.ocr_confidence === "number"
        ? Math.max(0, Math.min(1, raw.ocr_confidence))
        : 0,
  };
}

export async function extractLabel(
  imageBase64: string,
  mediaType: string,
): Promise<ExtractedLabel | null> {
  if (!features.claude) return null;
  try {
    const res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env.anthropicApiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: env.anthropicModel,
        max_tokens: 1500,
        system: SYSTEM_PROMPT,
        tools: [EXTRACT_TOOL],
        tool_choice: { type: "tool", name: "record_label" },
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: { type: "base64", media_type: mediaType, data: imageBase64 },
              },
              {
                type: "text",
                text: "Extract the label fields from this image into the record_label tool.",
              },
            ],
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const toolUse = data?.content?.find((c: any) => c.type === "tool_use");
    if (!toolUse?.input) return null;
    return normalize(toolUse.input as RawExtract);
  } catch {
    return null;
  }
}
