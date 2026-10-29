import {
  ReporterAuthorizationError,
  type AuthenticatedUser,
} from "@/server/auth/reporter-identity";
import { ApplicationApiError } from "./errors";

export type ReportViewerIdentity = {
  userId: string;
  role: "reporter" | "reviewer";
};

export function toReportViewerIdentity(
  user: (AuthenticatedUser & { emailVerified?: boolean }) | null,
): ReportViewerIdentity {
  if (!user) {
    throw new ReporterAuthorizationError(401, "Authentication is required.");
  }
  if (
    (user.role !== "reporter" && user.role !== "reviewer") ||
    (user.role === "reviewer" && user.emailVerified !== true)
  ) {
    throw new ApplicationApiError(
      403,
      "REPORT_ACCESS_REQUIRED",
      "Authorized report access is required.",
    );
  }
  return { userId: user.id, role: user.role };
}

export async function getReportViewerIdentity(
  headers: Headers,
): Promise<ReportViewerIdentity> {
  const { auth } = await import("@/server/auth/index");
  const session = await auth.api.getSession({ headers });
  return toReportViewerIdentity(session?.user ?? null);
}
