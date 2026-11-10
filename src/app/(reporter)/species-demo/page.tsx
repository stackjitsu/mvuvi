import { ReporterShell } from "@/components/reporter-shell";
import { FishSpeciesDemo } from "@/features/species/fish-species-demo";
import { requireReporter } from "@/features/auth/require-reporter";

export default async function FishSpeciesDemoPage() {
  const identity = await requireReporter();

  return (
    <ReporterShell email={identity.email}>
      <FishSpeciesDemo />
    </ReporterShell>
  );
}
