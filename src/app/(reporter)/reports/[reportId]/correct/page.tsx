import { ReporterShell } from "@/components/reporter-shell";
import { CorrectionForm } from "@/features/reports/correction-form";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function CorrectReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const identity = await requireReporter();
  const { reportId } = await params;

  return (
    <ReporterShell userId={identity.userId}>
      <CorrectionForm reportId={reportId} />
    </ReporterShell>
  );
}
