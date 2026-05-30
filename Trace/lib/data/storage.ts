// Uploads a scanned label image to Supabase Storage and returns a signed URL.
// No-ops (returns null) when storage isn't configured.

import { env, features } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase/server";

export async function uploadScanImage(
  bytes: Uint8Array,
  mimeType: string,
  userId: string | null,
): Promise<{ path: string; url: string | null } | null> {
  if (!features.supabase) return null;
  const db = getServiceClient();
  if (!db) return null;

  const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const prefix = userId ?? "anonymous";
  const path = `${prefix}/${crypto.randomUUID()}.${ext}`;

  const { error } = await db.storage
    .from(env.storageBucket)
    .upload(path, bytes, { contentType: mimeType, upsert: false });
  if (error) return null;

  const { data: signed } = await db.storage
    .from(env.storageBucket)
    .createSignedUrl(path, 60 * 60 * 24 * 7);

  return { path, url: signed?.signedUrl ?? null };
}
