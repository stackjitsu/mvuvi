import { ReporterShell } from "@/components/reporter-shell";
import { ReportForm } from "@/features/reports/report-form";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function NewReportPage({
  searchParams,
}: {
  searchParams: Promise<{ draftId?: string | string[] }>;
}) {
  const identity = await requireReporter();
  const params = await searchParams;
  const draftId = Array.isArray(params.draftId)
    ? params.draftId[0]
    : params.draftId;

  return (
    <ReporterShell userId={identity.userId}>
      <ReportForm
        backHref="/dashboard"
        draftId={draftId}
        key={draftId ?? "new"}
        userId={identity.userId}
      />
    </ReporterShell>
  );
}
