// Central configuration + feature detection. Trace is designed to run with
// zero credentials (mock mode) so the frontend is fully usable before any
// backend is provisioned. Each integration turns "live" the moment its
// environment variables are present.

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
  usdaApiKey: process.env.USDA_FDC_API_KEY ?? "",
  storageBucket: process.env.SUPABASE_STORAGE_BUCKET ?? "scans",
};

export const features = {
  /** Database + storage available (server-side, needs service role). */
  get supabase() {
    return Boolean(env.supabaseUrl && env.supabaseServiceKey);
  },
  /** Public Supabase client (browser reads). */
  get supabasePublic() {
    return Boolean(env.supabaseUrl && env.supabaseAnonKey);
  },
  /** Claude vision extraction available. */
  get claude() {
    return Boolean(env.anthropicApiKey);
  },
  /** USDA FoodData Central enrichment available. */
  get usda() {
    return Boolean(env.usdaApiKey);
  },
};

/** True when no live backend is configured — the app serves seeded data. */
export function isMockMode(): boolean {
  return !features.supabase && !features.claude;
}
