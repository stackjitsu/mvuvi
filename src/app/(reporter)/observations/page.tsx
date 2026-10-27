import { ReporterShell } from "@/components/reporter-shell";
import { ObservationLog } from "@/features/field-inputs/observation-log";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function ObservationsPage() {
  const identity = await requireReporter();

  return (
    <ReporterShell email={identity.email} userId={identity.userId}>
      <ObservationLog />
    </ReporterShell>
  );
}
