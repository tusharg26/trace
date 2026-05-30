// Standalone unit tests for the rules engine (pure logic, no I/O).
// Run with: npx tsx scripts/test-rules.mts
import {
  detectIngredients,
  interpretClaims,
  deriveQuestions,
  deriveVerifyNext,
  buildSummary,
  strongerConfidence,
  type AnalysisInput,
} from "../lib/analysis/rules.ts";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}`);
  }
}
function conf(findings: { id: string; confidence: string }[], id: string) {
  return findings.find((f) => f.id === id)?.confidence;
}

const granola: AnalysisInput = {
  ingredientsText:
    "Whole grain oats, cane sugar, sunflower oil, honey, almonds, natural flavor, soy lecithin, salt.",
  printedClaims: ["Whole grain", "Made with real honey"],
  offLabelTags: [],
  novaGroup: null,
};

console.log("Granola label (full ingredient list, no certifications):");
const gIng = detectIngredients(granola);
check("seed oil → verified", conf(gIng, "ing-seed_oil") === "verified");
check("added sugar → verified", conf(gIng, "ing-added_sugar") === "verified");
check("soy → verified", conf(gIng, "ing-soy") === "verified");
check("natural flavor → verified", conf(gIng, "ing-natural_flavor") === "verified");
check("gums/stabilizers (soy lecithin) → verified", conf(gIng, "ing-gum_stabilizer") === "verified");
check("corn → not_detected", conf(gIng, "ing-corn") === "not_detected");
check("artificial colors → not_detected", conf(gIng, "ing-artificial_color") === "not_detected");
check("ultra-processed → likely (2 additives)", conf(gIng, "ing-ultra_processed") === "likely");

const gClaims = interpretClaims(granola);
check("whole grain claim → verified (in ingredients)", conf(gClaims, "claim-whole_grain") === "verified");
check("organic → not_detected (never claimed)", conf(gClaims, "claim-organic") === "not_detected");
check("non-GMO → not_detected", conf(gClaims, "claim-non_gmo") === "not_detected");

const gQ = deriveQuestions(granola, "verified");
check("oats trigger glyphosate question", gQ.some((q) => q.id === "q-glyphosate"));
check("honey triggers origin question", gQ.some((q) => q.id === "q-honey"));

const gVerify = deriveVerifyNext(gIng, gClaims, gQ);
check("verify-next mentions glyphosate", gVerify.some((v) => /glyphosate/i.test(v)));
check("verify-next mentions seed oil pressing", gVerify.some((v) => /expeller-pressed/i.test(v)));

const gSummary = buildSummary({
  productName: "Oat-Based Granola",
  identityConfidence: "verified",
  identitySource: "Open Food Facts",
  ingredients: gIng,
  claims: gClaims,
});
check("summary mentions added sugar", /added sugar/i.test(gSummary));
check("summary mentions seed oil", /seed oil/i.test(gSummary));
check("summary notes unverified organic/non-GMO", /no evidence/i.test(gSummary));

console.log("\nUnreadable label (no ingredient text):");
const blank: AnalysisInput = { ingredientsText: null };
const bIng = detectIngredients(blank);
check("seed oil → unknown (not not_detected)", conf(bIng, "ing-seed_oil") === "unknown");
check("ultra-processed → unknown", conf(bIng, "ing-ultra_processed") === "unknown");
const bQ = deriveQuestions(blank, "unknown");
check("missing ingredients → ingredient-list question", bQ.some((q) => q.id === "q-ingredients"));
check("unknown identity → identity question", bQ.some((q) => q.id === "q-identity"));

console.log("\nGrass-fed claim printed but not certified:");
const beef: AnalysisInput = {
  ingredientsText: "Beef, water, sea salt, celery powder, natural flavor.",
  printedClaims: ["Grass-Fed", "No added hormones"],
  offLabelTags: [],
};
const beefClaims = interpretClaims(beef);
check("grass-fed printed only → possible (not verified)", conf(beefClaims, "claim-grass_fed") === "possible");
const beefIng = detectIngredients(beef);
check("celery powder → preservative verified", conf(beefIng, "ing-preservative") === "verified");
check("no seed oil in beef → not_detected", conf(beefIng, "ing-seed_oil") === "not_detected");

console.log("\nOFF corroboration bumps a claim:");
const corrob: AnalysisInput = {
  ingredientsText: "Tomatoes, water, salt.",
  printedClaims: ["Organic"],
  offLabelTags: ["en:organic"],
};
const cClaims = interpretClaims(corrob);
check("organic printed + OFF tag → likely", conf(cClaims, "claim-organic") === "likely");

console.log("\nHelper:");
check("strongerConfidence(verified, possible) === verified", strongerConfidence("verified", "possible") === "verified");
check("strongerConfidence(unknown, likely) === likely", strongerConfidence("unknown", "likely") === "likely");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
