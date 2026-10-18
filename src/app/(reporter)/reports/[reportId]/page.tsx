import { ReporterShell } from "@/components/reporter-shell";
import { ReportDetail } from "@/features/reports/report-detail";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  await requireReporter();
  const { reportId } = await params;

  return (
    <ReporterShell>
      <ReportDetail reportId={reportId} />
    </ReporterShell>
  );
}
