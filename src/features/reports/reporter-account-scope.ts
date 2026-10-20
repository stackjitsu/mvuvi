export type ReporterAccountScopeStatus = "ready" | "checking" | "changed";

export function reporterAccountMatches(
  userId: string,
  rememberedReporterId: string | null,
): boolean {
  return rememberedReporterId === userId;
}

export function rememberedReporterConflicts(
  userId: string,
  rememberedReporterId: string | null,
): boolean {
  return rememberedReporterId !== null && rememberedReporterId !== userId;
}
