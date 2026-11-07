import { redirect } from "next/navigation";
import { BmuWorkspace } from "@/features/bmu/bmu-workspace";
import { FieldOperationsShell } from "@/components/field-operations-shell";
import { requireReporter } from "@/features/reports/require-reporter";
import { getFieldWorkspaceAccess } from "@/server/auth/workspace-access";

export default async function BmuLandingStationPage() {
  const identity = await requireReporter();
  const access = await getFieldWorkspaceAccess(identity.userId);
  if (!access.bmu) redirect("/dashboard");
  return (
    <FieldOperationsShell
      access={access}
      email={identity.email}
      userId={identity.userId}
    >
      <BmuWorkspace
        allowLocalSimulator={process.env.NODE_ENV !== "production"}
      />
    </FieldOperationsShell>
  );
}
