import { ReporterShell } from "@/components/reporter-shell";
import { TwoModelPhotoDemo } from "@/features/image-analysis/two-model-photo-demo";
import { requireReporter } from "@/features/reports/require-reporter";

export default async function TwoModelImageDemoPage() {
  const identity = await requireReporter();

  return (
    <ReporterShell email={identity.email} userId={identity.userId}>
      <TwoModelPhotoDemo />
    </ReporterShell>
  );
}
