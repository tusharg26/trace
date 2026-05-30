import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { SourcingReport } from "@/lib/types";
import { ConfidenceBadge } from "./confidence-badge";
import { FindingRow } from "./finding-row";
import { SectionLabel } from "./section-label";
import { Card, CardContent } from "@/components/ui/card";

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-9">
      <SectionLabel className="mb-1">{label}</SectionLabel>
      <div>{children}</div>
    </section>
  );
}

export function ReportView({ report }: { report: SourcingReport }) {
  const { identity } = report;
  return (
    <article className="animate-fade-in">
      <SectionLabel className="mb-2">Sourcing report</SectionLabel>
      <h1 className="text-3xl font-medium leading-tight">
        {identity.productName}
      </h1>
      <p className="mt-1.5 text-[13px] text-muted">
        {identity.brand ?? "Brand unidentified"}
        {identity.barcode ? ` · Barcode ${identity.barcode}` : ""}
      </p>
      <div className="mt-3 flex items-center gap-2.5">
        <ConfidenceBadge level={identity.identityConfidence} />
        <span className="text-[12px] text-muted">
          {identity.identityConfidence === "verified"
            ? `Product identity confirmed in ${identity.identitySource}`
            : "Product identity could not be confirmed"}
        </span>
      </div>

      {/* Plain-English summary, pinned directly under the identity so it is the
          first substantive thing read. */}
      <Card className="mt-5">
        <CardContent className="pt-5">
          <p className="text-[14px] leading-relaxed text-foreground">
            {report.summary}
          </p>
        </CardContent>
      </Card>

      {report.ingredients.length > 0 && (
        <Section label="Detected ingredients">
          {report.ingredients.map((f) => (
            <FindingRow key={f.id} finding={f} />
          ))}
        </Section>
      )}

      {report.claims.length > 0 && (
        <Section label="Claims on label">
          {report.claims.map((f) => (
            <FindingRow key={f.id} finding={f} />
          ))}
        </Section>
      )}

      {report.questions.length > 0 && (
        <Section label="Open questions">
          {report.questions.map((f) => (
            <FindingRow key={f.id} finding={f} />
          ))}
        </Section>
      )}

      {report.verifyNext.length > 0 && (
        <section className="mt-9 border-t border-line pt-6">
          <SectionLabel className="mb-3">What to verify next</SectionLabel>
          <ul className="space-y-2.5">
            {report.verifyNext.map((item, i) => (
              <li key={i} className="flex gap-2.5">
                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
                <span className="text-[13px] leading-relaxed text-muted">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5">
        <span className="text-[11px] uppercase tracking-label text-faint">
          Sources
        </span>
        {report.sources.map((s) =>
          s.url ? (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-foreground"
            >
              {s.name}
              <ArrowUpRight className="h-3 w-3" />
            </a>
          ) : (
            <span key={s.name} className="text-[12px] text-muted">
              {s.name}
            </span>
          ),
        )}
      </section>

      <div className="mt-10">
        <Link
          href="/scan"
          className="text-[13px] text-muted underline-offset-4 hover:text-foreground hover:underline"
        >
          Scan another label →
        </Link>
      </div>
    </article>
  );
}
