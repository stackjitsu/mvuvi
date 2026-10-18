import { ReporterShell } from "@/components/reporter-shell";
import { ReportForm } from "@/features/reports/report-form";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function NewReportPage() {
  await requireReporter();

  return (
    <ReporterShell>
      <ReportForm />
    </ReporterShell>
  );
}
