import type { Confidence } from "./types";

// Central definition of the five confidence levels. Trace stays monochrome, so
// meaning is carried by (a) a status glyph, (b) fill vs. outline, and (c) text
// brightness — never by color. The glyph is what makes the levels readable at a
// glance without a color key.

export type GlyphKind = "filled" | "ring-filled" | "hollow" | "dashed" | "struck";

export interface ConfidenceConfig {
  level: Confidence;
  label: string; // display label, e.g. "Verified"
  glyph: GlyphKind;
  description: string; // plain-English meaning, used on the landing legend
  /** Tailwind classes for the badge chip. */
  chip: string;
  /** Tailwind classes for the glyph/text color. */
  tone: string;
}

export const CONFIDENCE: Record<Confidence, ConfidenceConfig> = {
  verified: {
    level: "verified",
    label: "Verified",
    glyph: "filled",
    description: "Confirmed directly from the label or a public record.",
    chip: "bg-foreground text-bg border-foreground",
    tone: "text-foreground",
  },
  likely: {
    level: "likely",
    label: "Likely",
    glyph: "ring-filled",
    description: "Strongly implied by the ingredient list or available data.",
    chip: "bg-transparent text-foreground border-[#5A5A5A]",
    tone: "text-foreground",
  },
  possible: {
    level: "possible",
    label: "Possible",
    glyph: "hollow",
    description: "Plausible but not confirmed.",
    chip: "bg-transparent text-[#C9C9C9] border-[#3A3A3A] border-dashed",
    tone: "text-[#C9C9C9]",
  },
  unknown: {
    level: "unknown",
    label: "Unknown",
    glyph: "dashed",
    description: "Not enough data to make a call.",
    chip: "bg-transparent text-faint border-[#2A2A2A] border-dashed",
    tone: "text-faint",
  },
  not_detected: {
    level: "not_detected",
    label: "Not detected",
    glyph: "struck",
    description: "Searched the available sources and found no evidence.",
    chip: "bg-transparent text-[#5E5E5E] border-[#222222] border-dotted",
    tone: "text-[#5E5E5E]",
  },
};

export const CONFIDENCE_ORDER: Confidence[] = [
  "verified",
  "likely",
  "possible",
  "unknown",
  "not_detected",
];
