import { redirect } from "next/navigation";
import { FieldOperationsShell } from "@/components/field-operations-shell";
import { EnvironmentalWorkspace } from "@/features/environment/environmental-workspace";
import { requireReporter } from "@/features/reports/require-reporter";
import { getFieldWorkspaceAccess } from "@/server/auth/workspace-access";

export default async function EnvironmentalPage() {
  const identity = await requireReporter();
  const access = await getFieldWorkspaceAccess(identity.userId);
  if (!access.environment) redirect("/dashboard");
  return (
    <FieldOperationsShell
      access={access}
      email={identity.email}
      userId={identity.userId}
    >
      <EnvironmentalWorkspace />
    </FieldOperationsShell>
  );
}
