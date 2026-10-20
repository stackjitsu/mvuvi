import { ReporterShell } from "@/components/reporter-shell";
import { ReportHistory } from "@/features/reports/report-history";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function ReporterDashboardPage() {
  const identity = await requireReporter();

  return (
    <ReporterShell email={identity.email} userId={identity.userId}>
      <ReportHistory userId={identity.userId} />
    </ReporterShell>
  );
}
