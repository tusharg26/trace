import { CONFIDENCE, type GlyphKind } from "@/lib/confidence";
import type { Confidence } from "@/lib/types";
import { cn } from "@/lib/utils";

// A small SVG glyph that encodes confidence without color. The progression
// reads as "how solid is the evidence": filled → ring → hollow → dashed →
// struck-through.
export function ConfidenceGlyph({
  kind,
  size = 12,
  className,
}: {
  kind: GlyphKind;
  size?: number;
  className?: string;
}) {
  const c = size / 2;
  const r = size / 2 - 1.5;
  const stroke = "currentColor";
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {kind === "filled" && <circle cx={c} cy={c} r={r} fill={stroke} />}
      {kind === "ring-filled" && (
        <>
          <circle cx={c} cy={c} r={r} fill="none" stroke={stroke} strokeWidth={1.5} />
          <circle cx={c} cy={c} r={r / 2.1} fill={stroke} />
        </>
      )}
      {kind === "hollow" && (
        <circle cx={c} cy={c} r={r} fill="none" stroke={stroke} strokeWidth={1.5} />
      )}
      {kind === "dashed" && (
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={1.5}
          strokeDasharray="2.2 2.2"
        />
      )}
      {kind === "struck" && (
        <>
          <circle cx={c} cy={c} r={r} fill="none" stroke={stroke} strokeWidth={1.5} />
          <line
            x1={c - r * 0.72}
            y1={c + r * 0.72}
            x2={c + r * 0.72}
            y2={c - r * 0.72}
            stroke={stroke}
            strokeWidth={1.5}
          />
        </>
      )}
    </svg>
  );
}

export function ConfidenceBadge({
  level,
  className,
}: {
  level: Confidence;
  className?: string;
}) {
  const cfg = CONFIDENCE[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium uppercase tracking-[0.06em]",
        cfg.chip,
        className,
      )}
    >
      <ConfidenceGlyph kind={cfg.glyph} size={11} />
      {cfg.label}
    </span>
  );
}
