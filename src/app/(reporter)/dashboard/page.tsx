import { redirect } from "next/navigation";
import { requireReporter } from "@/features/auth/require-reporter";
import { getFieldWorkspaceAccess } from "@/server/auth/workspace-access";
import { preferredWorkspace } from "@/server/auth/workspace-access-policy";

export default async function ReporterDashboardPage() {
  const identity = await requireReporter();
  const access = await getFieldWorkspaceAccess(identity.userId);
  redirect(preferredWorkspace(access));
}
