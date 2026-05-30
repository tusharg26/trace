// Open Food Facts client. No API key required. We keep the surface small:
// look up by barcode, and fall back to a name search. Network/HTTP failures
// resolve to null so the analysis pipeline degrades gracefully.

export interface OffProduct {
  barcode: string | null;
  productName: string | null;
  brand: string | null;
  ingredientsText: string | null;
  labelsTags: string[]; // e.g. "en:organic", "en:no-gluten"
  ingredientsTags: string[];
  novaGroup: number | null; // 1..4 processing level (4 = ultra-processed)
  imageUrl: string | null;
  raw: unknown;
}

const BASE = "https://world.openfoodfacts.org";
const UA = "Trace/0.1 (food sourcing transparency; +https://example.com)";
const FIELDS =
  "code,product_name,brands,ingredients_text,labels_tags,ingredients_tags,nova_group,image_url";

function mapProduct(p: any, fallbackBarcode?: string | null): OffProduct {
  return {
    barcode: p?.code ?? fallbackBarcode ?? null,
    productName: p?.product_name || null,
    brand: p?.brands || null,
    ingredientsText: p?.ingredients_text || null,
    labelsTags: Array.isArray(p?.labels_tags) ? p.labels_tags : [],
    ingredientsTags: Array.isArray(p?.ingredients_tags) ? p.ingredients_tags : [],
    novaGroup: typeof p?.nova_group === "number" ? p.nova_group : null,
    imageUrl: p?.image_url || null,
    raw: p ?? null,
  };
}

export async function lookupByBarcode(
  barcode: string,
): Promise<OffProduct | null> {
  const code = barcode.replace(/\s+/g, "");
  if (!code) return null;
  try {
    const res = await fetch(
      `${BASE}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`,
      { headers: { "User-Agent": UA }, next: { revalidate: 60 * 60 } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.status !== 1 || !data?.product) return null;
    return mapProduct(data.product, code);
  } catch {
    return null;
  }
}

export async function searchByName(name: string): Promise<OffProduct | null> {
  const q = name.trim();
  if (!q) return null;
  try {
    const url =
      `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}` +
      `&search_simple=1&action=process&json=1&page_size=1&fields=${FIELDS}`;
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      next: { revalidate: 60 * 60 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const first = data?.products?.[0];
    return first ? mapProduct(first) : null;
  } catch {
    return null;
  }
}

/** Try barcode first, then name. Returns the best available match or null. */
export async function lookupProduct(
  barcode: string | null,
  name: string | null,
): Promise<OffProduct | null> {
  if (barcode) {
    const byCode = await lookupByBarcode(barcode);
    if (byCode) return byCode;
  }
  if (name) return searchByName(name);
  return null;
}
