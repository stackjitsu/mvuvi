export type FieldWorkspaceAccess = {
  bmu: boolean;
};

export function preferredWorkspace(
  access: FieldWorkspaceAccess,
): "/bmu" | "/fisher" {
  return access.bmu ? "/bmu" : "/fisher";
}
