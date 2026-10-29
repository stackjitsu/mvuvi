import { ReporterShell } from "@/components/reporter-shell";
import { requireReporter } from "@/features/reports/require-reporter";
import { RewardsSandbox } from "@/features/rewards/rewards-sandbox";

export default async function RewardsPage() {
  const identity = await requireReporter();
  return (
    <ReporterShell email={identity.email} userId={identity.userId}>
      <RewardsSandbox />
    </ReporterShell>
  );
}
