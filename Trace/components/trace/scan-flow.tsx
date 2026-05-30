"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, ImageIcon, Upload } from "lucide-react";
import { SCAN_STEPS } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "./section-label";
import { cn } from "@/lib/utils";

type Phase = "idle" | "ready" | "scanning" | "error";

export function ScanFlow() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const onFile = useCallback((f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setPhase("ready");
    setError(null);
  }, []);

  const reset = () => {
    setFile(null);
    setPreview(null);
    setPhase("idle");
    setError(null);
  };

  // Run the analysis: animate the steps while POSTing the image, then route to
  // the returned report. We hold a minimum display time so the steps don't
  // flash by, but never block on it longer than the real request.
  useEffect(() => {
    if (phase !== "scanning" || !file) return;

    let cancelled = false;
    const stepMs = 620;
    setActiveStep(0);
    const stepTimer = setInterval(() => {
      setActiveStep((s) => Math.min(s + 1, SCAN_STEPS.length - 1));
    }, stepMs);

    const minDelay = new Promise((r) => setTimeout(r, stepMs * SCAN_STEPS.length));

    const run = async () => {
      try {
        const body = new FormData();
        body.append("image", file);
        const res = await fetch("/api/analyze", { method: "POST", body });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Analysis failed.");
        await minDelay; // let the animation finish gracefully
        if (cancelled) return;
        router.push(`/report/${data.id}`);
      } catch (e) {
        if (cancelled) return;
        clearInterval(stepTimer);
        setError(e instanceof Error ? e.message : "Analysis failed.");
        setPhase("error");
      }
    };
    run();

    return () => {
      cancelled = true;
      clearInterval(stepTimer);
    };
  }, [phase, file, router]);

  if (phase === "scanning") {
    return (
      <div className="animate-fade-in py-10">
        <SectionLabel className="mb-8">Analyzing</SectionLabel>
        <ul className="space-y-5">
          {SCAN_STEPS.map((label, i) => {
            const done = i <= activeStep;
            return (
              <li
                key={label}
                className={cn(
                  "flex items-center gap-3.5 transition-colors duration-300",
                  done ? "text-foreground" : "text-faint",
                )}
              >
                <span
                  className={cn(
                    "h-2.5 w-2.5 rounded-full border-[1.5px] transition-colors duration-300",
                    done ? "border-foreground bg-foreground" : "border-line-2 bg-transparent",
                  )}
                />
                <span className="text-[14px]">{label}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-8 text-[12px] text-faint">
          Trace only reports what the evidence supports. This usually takes a few
          seconds.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-medium">Upload a label</h1>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
        A packaged food label, ingredient panel, or barcode works best.
      </p>

      {/* Two inputs: one opens the camera directly (mobile), one opens the
          file picker / photo library. Desktop browsers ignore `capture` and
          fall back to the file picker, so both still work everywhere. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />

      {!preview ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "mt-7 flex w-full flex-col items-center rounded-2xl border border-dashed bg-surface px-5 py-10 text-center transition-colors",
            dragging ? "border-foreground/70 bg-surface-2" : "border-line-2",
          )}
        >
          <span className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-line-2">
            <Upload className="h-5 w-5 text-muted" />
          </span>
          <span className="text-[13.5px] text-foreground">
            Take a photo or upload a label
          </span>
          <span className="mt-1 text-[11.5px] text-faint">
            JPG or PNG · or drop an image here
          </span>

          <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5 sm:flex-row">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2"
              onClick={() => cameraRef.current?.click()}
            >
              <Camera className="h-4 w-4" />
              Take photo
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2"
              onClick={() => inputRef.current?.click()}
            >
              <ImageIcon className="h-4 w-4" />
              Upload file
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-7 overflow-hidden rounded-2xl border border-line">
          <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-2.5">
            <span className="text-[11px] uppercase tracking-label text-faint">
              Preview
            </span>
            <button onClick={reset} className="text-[11.5px] text-muted hover:text-foreground">
              Replace
            </button>
          </div>
          <div className="flex items-center justify-center bg-[#0E0E0E] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt={file?.name ?? "Uploaded label"}
              className="max-h-72 w-auto rounded-lg object-contain"
            />
          </div>
          {file?.name && (
            <div className="flex items-center gap-2 border-t border-line px-4 py-2.5">
              <ImageIcon className="h-3.5 w-3.5 text-faint" />
              <span className="truncate text-[12px] text-muted">{file.name}</span>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-xl border border-line bg-surface px-4 py-3 text-[12.5px] text-muted">
          {error}
        </p>
      )}

      <Button
        size="lg"
        className="mt-6 w-full"
        disabled={phase !== "ready" && phase !== "error"}
        onClick={() => setPhase("scanning")}
      >
        {phase === "error" ? "Try again" : "Analyze this label"}
      </Button>

      <p className="mt-3 text-center text-[11.5px] text-faint">
        Trace will tell you what it can verify — and what it can&apos;t.
      </p>
    </div>
  );
}
