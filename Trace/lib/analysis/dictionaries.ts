// Detection dictionaries for the rules engine. Kept in sync with the
// public.ingredients / public.certifications seed data. Aliases are matched
// case-insensitively against the ingredient text and Open Food Facts tags.

export interface IngredientRule {
  slug: string;
  label: string;
  aliases: string[];
  /** A few words explaining why this is flagged, used in the finding note. */
  rationale?: string;
}

export const INGREDIENT_RULES: IngredientRule[] = [
  {
    slug: "seed_oil",
    label: "Seed oil",
    aliases: [
      "canola oil", "rapeseed oil", "soybean oil", "sunflower oil", "high oleic sunflower oil",
      "safflower oil", "corn oil", "cottonseed oil", "grapeseed oil", "rice bran oil",
      "vegetable oil",
    ],
  },
  {
    slug: "added_sugar",
    label: "Added sugar",
    aliases: [
      "cane sugar", "brown sugar", "high fructose corn syrup", "corn syrup", "glucose syrup",
      "agave", "maple syrup", "dextrose", "fruit juice concentrate", "molasses", "invert sugar",
      "sugar", "honey",
    ],
  },
  {
    slug: "soy",
    label: "Soy",
    aliases: ["soy lecithin", "soy protein", "soybean oil", "soybean", "soya", "textured vegetable protein", "soy"],
  },
  {
    slug: "corn",
    label: "Corn derivatives",
    aliases: ["high fructose corn syrup", "corn syrup", "corn starch", "modified corn starch", "maltodextrin", "dextrose", "corn", "maize"],
  },
  {
    slug: "artificial_color",
    label: "Artificial colors",
    aliases: ["red 40", "yellow 5", "yellow 6", "blue 1", "blue 2", "red 3", "tartrazine", "allura red", "fd&c", "artificial color", "artificial colour"],
  },
  {
    slug: "artificial_sweetener",
    label: "Artificial sweeteners",
    aliases: ["aspartame", "sucralose", "acesulfame", "saccharin", "neotame"],
  },
  {
    slug: "preservative",
    label: "Preservatives",
    aliases: ["sodium benzoate", "potassium sorbate", "bha", "bht", "tbhq", "sodium nitrite", "sodium nitrate", "calcium propionate", "sulfur dioxide", "sorbic acid", "celery powder"],
  },
  {
    slug: "gum_stabilizer",
    label: "Gums / stabilizers",
    aliases: ["xanthan gum", "guar gum", "carrageenan", "locust bean gum", "cellulose gum", "gellan gum", "pectin", "soy lecithin", "sunflower lecithin"],
  },
  {
    slug: "natural_flavor",
    label: "Natural flavor",
    aliases: ["natural flavor", "natural flavors", "natural flavour", "natural flavours", "natural flavoring"],
  },
];

export interface ClaimRule {
  slug: string;
  label: string;
  /** Phrases that indicate the claim is printed on the package. */
  aliases: string[];
  /** Open Food Facts labels_tags that corroborate the claim. */
  offTags: string[];
  /** Whether the claim can be confirmed/denied straight from the ingredient list. */
  confirmableFromIngredients?: boolean;
  verifyHint: string;
}

export const CLAIM_RULES: ClaimRule[] = [
  {
    slug: "organic",
    label: "Organic",
    aliases: ["organic", "certified organic", "usda organic"],
    offTags: ["en:organic", "en:eu-organic", "en:us-organic"],
    verifyHint: "No organic certification number was found — check the packaging for one.",
  },
  {
    slug: "non_gmo",
    label: "Non-GMO",
    aliases: ["non-gmo", "non gmo", "no gmo", "gmo free"],
    offTags: ["en:non-gmo", "en:no-gmos"],
    verifyHint: "Look for Non-GMO Project verification rather than an unbacked label claim.",
  },
  {
    slug: "grass_fed",
    label: "Grass-fed",
    aliases: ["grass-fed", "grass fed", "100% grass-fed"],
    offTags: ["en:grass-fed"],
    verifyHint: "Confirm the cattle are grass-finished, not only grass-fed, and ask for the certifier.",
  },
  {
    slug: "pasture_raised",
    label: "Pasture-raised",
    aliases: ["pasture-raised", "pasture raised", "pastured"],
    offTags: ["en:pasture-raised"],
    verifyHint: "Definitions of pasture-raised vary — confirm the standard behind the claim.",
  },
  {
    slug: "no_antibiotics",
    label: "No antibiotics",
    aliases: ["no antibiotics", "raised without antibiotics", "antibiotic free", "antibiotic-free"],
    offTags: ["en:no-antibiotics"],
    verifyHint: "Ask whether the no-antibiotics claim is third-party verified.",
  },
  {
    slug: "no_hormones",
    label: "No added hormones",
    aliases: ["no hormones", "no added hormones", "hormone free", "hormone-free", "no growth hormones"],
    offTags: ["en:no-added-hormones"],
    verifyHint: "Hormones are prohibited in pork/poultry by law, so the claim means less there.",
  },
  {
    slug: "whole_grain",
    label: "Whole grain",
    aliases: ["whole grain", "whole grains", "whole wheat", "whole grain oats"],
    offTags: ["en:whole-grains"],
    confirmableFromIngredients: true,
    verifyHint: "",
  },
];

/** Claims we always report on (showing 'not detected' when absent). */
export const DEFAULT_REPORTED_CLAIMS = ["organic", "non_gmo", "grass_fed"];
