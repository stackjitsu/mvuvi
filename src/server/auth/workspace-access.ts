import "server-only";

import { prisma } from "@/db/client";
import type { FieldWorkspaceAccess } from "./workspace-access-policy";

export type { FieldWorkspaceAccess } from "./workspace-access-policy";

export async function getFieldWorkspaceAccess(
  userId: string,
): Promise<FieldWorkspaceAccess> {
  const assignments = await prisma.siteAssignment.findMany({
    where: { userId },
    select: { capabilities: true },
  });
  const capabilities = new Set(
    assignments.flatMap((item) => item.capabilities),
  );
  return {
    bmu:
      capabilities.has("landing_attendant") ||
      capabilities.has("landing_checker"),
    environment:
      capabilities.has("environment_operator") ||
      capabilities.has("environment_reviewer"),
  };
}
