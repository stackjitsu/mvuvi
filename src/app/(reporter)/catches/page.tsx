import { ReporterShell } from "@/components/reporter-shell";
import { CatchLog } from "@/features/field-inputs/catch-log";
import { requireReporter } from "@/features/auth/require-reporter";

export default async function CatchesPage() {
  const identity = await requireReporter();

  return (
    <ReporterShell email={identity.email}>
      <CatchLog />
    </ReporterShell>
  );
}
