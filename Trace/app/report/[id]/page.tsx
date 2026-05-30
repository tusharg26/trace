import { notFound } from "next/navigation";
import { getReport } from "@/lib/data/reports";
import { ReportView } from "@/components/trace/report-view";

// Reports are created at request time, so this route must always be dynamic.
export const dynamic = "force-dynamic";

export default async function ReportPage({
  params,
}: {
  params: { id: string };
}) {
  const report = await getReport(params.id);
  if (!report) notFound();
  return <ReportView report={report} />;
}
