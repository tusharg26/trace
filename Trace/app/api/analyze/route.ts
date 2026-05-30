import { NextResponse } from "next/server";
import { analyzeImage } from "@/lib/analysis/pipeline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic"];

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image provided." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Image is too large (max 10 MB)." }, { status: 413 });
    }
    const mimeType = file.type || "image/jpeg";
    if (!ALLOWED.includes(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported image type. Use JPG, PNG, or WebP." },
        { status: 415 },
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());

    // TODO(auth): derive userId from the Supabase session once auth is wired.
    const userId: string | null = null;

    const report = await analyzeImage({ bytes, mimeType, userId });

    return NextResponse.json({ id: report.id }, { status: 200 });
  } catch (err) {
    console.error("[/api/analyze]", err);
    return NextResponse.json(
      { error: "Analysis failed. Please try again." },
      { status: 500 },
    );
  }
}
