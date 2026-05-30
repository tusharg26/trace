import type { Finding } from "@/lib/types";
import { ConfidenceBadge } from "./confidence-badge";

export function FindingRow({ finding }: { finding: Finding }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[13.5px] text-foreground">{finding.label}</p>
        {finding.note && (
          <p className="mt-0.5 text-[12px] leading-relaxed text-faint">
            {finding.note}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <ConfidenceBadge level={finding.confidence} />
        {finding.source && (
          <span className="text-[10.5px] text-faint">{finding.source}</span>
        )}
      </div>
    </div>
  );
}
