import { redirect } from "next/navigation";
import { FieldOperationsShell } from "@/components/field-operations-shell";
import { WorkspaceChooser } from "@/features/dashboard/workspace-chooser";
import { requireReporter } from "@/features/reports/require-reporter";
import { getFieldWorkspaceAccess } from "@/server/auth/workspace-access";
import { preferredWorkspace } from "@/server/auth/workspace-access-policy";

export default async function ReporterDashboardPage() {
  const identity = await requireReporter();
  const access = await getFieldWorkspaceAccess(identity.userId);
  const destination = preferredWorkspace(access);

  if (destination) redirect(destination);
  if (!access.bmu && !access.environment) redirect("/fisher");

  return (
    <FieldOperationsShell
      access={access}
      email={identity.email}
      userId={identity.userId}
    >
      <WorkspaceChooser access={access} />
    </FieldOperationsShell>
  );
}
