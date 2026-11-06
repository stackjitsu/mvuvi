export type FieldWorkspaceAccess = {
  bmu: boolean;
  environment: boolean;
};

export function preferredWorkspace(
  access: FieldWorkspaceAccess,
): "/bmu" | "/environment" | null {
  if (access.bmu && !access.environment) return "/bmu";
  if (access.environment && !access.bmu) return "/environment";
  return null;
}
