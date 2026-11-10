import { redirect } from "next/navigation";
import { requireReporter } from "@/features/auth/require-reporter";
import { BmuWorkspace } from "@/features/bmu/bmu-workspace";
import { getFieldWorkspaceAccess } from "@/server/auth/workspace-access";

export default async function BmuPage() {
  const identity = await requireReporter();
  const access = await getFieldWorkspaceAccess(identity.userId);
  if (!access.bmu) redirect("/dashboard");
  return <BmuWorkspace email={identity.email} />;
}
