import { ReporterShell } from "@/components/reporter-shell";
import { ReportDetail } from "@/features/reports/report-detail";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const identity = await requireReporter();
  const { reportId } = await params;

  return (
    <ReporterShell userId={identity.userId}>
      <ReportDetail reportId={reportId} />
    </ReporterShell>
  );
}
