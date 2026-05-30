// USDA FoodData Central client. Requires an API key (DEMO_KEY works for light
// use). Used to corroborate product identity and pull a structured ingredient
// string when Open Food Facts has no record. Failures resolve to null.

import { env, features } from "@/lib/env";

export interface UsdaFood {
  fdcId: number;
  description: string | null;
  brandOwner: string | null;
  ingredients: string | null;
  raw: unknown;
}

const BASE = "https://api.nal.usda.gov/fdc/v1";

export async function searchFood(
  query: string,
  barcode?: string | null,
): Promise<UsdaFood | null> {
  if (!features.usda) return null;
  const q = (barcode || query || "").trim();
  if (!q) return null;
  try {
    const url =
      `${BASE}/foods/search?api_key=${encodeURIComponent(env.usdaApiKey)}` +
      `&query=${encodeURIComponent(q)}&pageSize=1&dataType=Branded`;
    const res = await fetch(url, { next: { revalidate: 60 * 60 } });
    if (!res.ok) return null;
    const data = await res.json();
    const f = data?.foods?.[0];
    if (!f) return null;
    return {
      fdcId: f.fdcId,
      description: f.description ?? null,
      brandOwner: f.brandOwner ?? f.brandName ?? null,
      ingredients: f.ingredients ?? null,
      raw: f,
    };
  } catch {
    return null;
  }
}
