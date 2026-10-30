import { ReporterShell } from "@/components/reporter-shell";
import { BlueEconomySandbox } from "@/features/dashboard/blue-economy-sandbox";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function ConceptSandboxPage() {
  const identity = await requireReporter();

  return (
    <ReporterShell email={identity.email} userId={identity.userId}>
      <BlueEconomySandbox />
    </ReporterShell>
  );
}
