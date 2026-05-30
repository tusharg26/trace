import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/trace/section-label";
import { ConfidenceGlyph } from "@/components/trace/confidence-badge";
import { CONFIDENCE, CONFIDENCE_ORDER } from "@/lib/confidence";

export default function LandingPage() {
  return (
    <div className="animate-fade-in">
      <section className="pt-10 sm:pt-16">
        <SectionLabel className="mb-6">Food sourcing, verified</SectionLabel>
        <h1 className="max-w-2xl text-4xl font-medium leading-[1.15] sm:text-5xl">
          Know what can actually be verified about your food.
        </h1>
        <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted">
          Upload a label or barcode. Trace extracts what is printed, checks
          public databases, and tells you what is confirmed — and what is still
          unknown. No guessing, no fear-mongering.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link href="/scan">
            <Button size="lg">Scan a label</Button>
          </Link>
          <Link href="/history">
            <Button size="lg" variant="outline">
              View history
            </Button>
          </Link>
        </div>
      </section>

      <section className="mt-20 border-t border-line pt-10">
        <SectionLabel className="mb-6">Every finding is rated</SectionLabel>
        <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
          {CONFIDENCE_ORDER.map((level) => {
            const cfg = CONFIDENCE[level];
            return (
              <div key={level} className="flex items-start gap-3 py-1.5">
                <span className={cfg.tone}>
                  <ConfidenceGlyph kind={cfg.glyph} size={14} />
                </span>
                <div>
                  <p className="text-[13.5px] font-medium text-foreground">
                    {cfg.label}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                    {cfg.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-20 border-t border-line pt-10">
        <SectionLabel className="mb-6">How it works</SectionLabel>
        <ol className="grid gap-8 sm:grid-cols-3">
          {[
            {
              n: "01",
              t: "Upload",
              d: "Photograph a packaged label, ingredient panel, or barcode.",
            },
            {
              n: "02",
              t: "Analyze",
              d: "Trace reads the label and checks Open Food Facts and USDA data.",
            },
            {
              n: "03",
              t: "Understand",
              d: "Get a confidence-rated report with a clear next step.",
            },
          ].map((s) => (
            <li key={s.n}>
              <span className="font-mono text-[12px] text-faint">{s.n}</span>
              <p className="mt-2 text-[15px] font-medium text-foreground">
                {s.t}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                {s.d}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20 mb-4 border-t border-line pt-10">
        <p className="max-w-xl text-[14px] leading-relaxed text-muted">
          Trace will never tell you a product is organic, grass-fed, or
          seed-oil-free unless the evidence supports it. When the data
          isn&apos;t there, it says so.
        </p>
      </section>
    </div>
  );
}
