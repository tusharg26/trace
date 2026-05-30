"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, features } from "@/lib/env";

// Browser Supabase client using the public anon key. Safe for client
// components. Returns null when not configured.

let cached: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient | null {
  if (!features.supabasePublic) return null;
  if (cached) return cached;
  cached = createClient(env.supabaseUrl, env.supabaseAnonKey);
  return cached;
}
