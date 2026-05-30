import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ReportNotFound() {
  return (
    <div className="animate-fade-in py-16 text-center">
      <h1 className="text-2xl font-medium">Report not found</h1>
      <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-muted">
        We couldn&apos;t find a sourcing report for that scan. It may have been
        removed, or the link is incomplete.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Link href="/scan">
          <Button>Scan a label</Button>
        </Link>
        <Link href="/history">
          <Button variant="outline">View history</Button>
        </Link>
      </div>
    </div>
  );
}
