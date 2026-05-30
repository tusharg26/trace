import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, features } from "@/lib/env";

// Server-only Supabase client using the service role key. Never import this
// into a client component. Returns null when Supabase is not configured so
// callers can fall back to mock mode without throwing.

let cached: SupabaseClient | null = null;

export function getServiceClient(): SupabaseClient | null {
  if (!features.supabase) return null;
  if (cached) return cached;
  cached = createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
