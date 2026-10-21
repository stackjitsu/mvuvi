import { OpsConsole } from "@/features/ops/pipeline-console";
import { opsConsoleToken } from "@/server/application/ops/access";

export const dynamic = "force-dynamic";

export default async function OpsConsolePage() {
  const enabled = Boolean(opsConsoleToken());

  return <OpsConsole enabled={enabled} />;
}
