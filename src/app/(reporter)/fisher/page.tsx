import { ReporterShell } from "@/components/reporter-shell";
import { ReporterHomeOverview } from "@/features/dashboard/reporter-home-overview";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function FisherHomePage() {
  const identity = await requireReporter();
  return (
    <ReporterShell email={identity.email} userId={identity.userId}>
      <ReporterHomeOverview />
    </ReporterShell>
  );
}
