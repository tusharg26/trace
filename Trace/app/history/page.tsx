import Link from "next/link";
import { getHistory } from "@/lib/data/reports";
import { ConfidenceBadge } from "@/components/trace/confidence-badge";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";

// History reflects scans created at runtime.
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const history = await getHistory();

  return (
    <div className="animate-fade-in">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium">Scan history</h1>
          <p className="mt-1.5 text-[13px] text-muted">
            Every report is saved to your account.
          </p>
        </div>
        <Link href="/scan">
          <Button variant="outline" size="sm">
            New scan
          </Button>
        </Link>
      </div>

      {history.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-line-2 py-16 text-center">
          <p className="text-[14px] text-foreground">No scans yet</p>
          <p className="mx-auto mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-muted">
            Scan your first label to start building a verifiable record of what
            you buy.
          </p>
          <Link href="/scan" className="mt-5 inline-block">
            <Button size="sm">Scan a label</Button>
          </Link>
        </div>
      ) : (
        <ul className="mt-8">
          {history.map((scan) => (
            <li key={scan.id}>
              <Link
                href={`/report/${scan.id}`}
                className="flex items-center justify-between gap-4 border-b border-line py-4 transition-colors hover:bg-surface/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] text-foreground">
                    {scan.productName}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-faint">
                    {scan.brand ?? "Unidentified"} · {timeAgo(scan.createdAt)}
                  </p>
                </div>
                <ConfidenceBadge level={scan.topConfidence} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
