import type { auth } from "./index";

export type AuthenticatedUser = {
  id: string;
  email: string;
  role?: string | null;
};

export type ReporterIdentity = {
  userId: string;
  email: string;
  role: "reporter";
};

export class ReporterAuthorizationError extends Error {
  constructor(
    readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = "ReporterAuthorizationError";
  }
}

export function toReporterIdentity(
  user: AuthenticatedUser | null,
): ReporterIdentity {
  if (!user) {
    throw new ReporterAuthorizationError(401, "Authentication is required.");
  }

  if (user.role !== "reporter") {
    throw new ReporterAuthorizationError(403, "Reporter access is required.");
  }

  return {
    userId: user.id,
    email: user.email,
    role: "reporter",
  };
}

export async function getReporterIdentity(
  headers: Headers,
): Promise<ReporterIdentity> {
  const { auth: authInstance } = await import("./index");
  const session = await authInstance.api.getSession({ headers });

  return toReporterIdentity(session?.user ?? null);
}

export type ReporterSession = typeof auth.$Infer.Session;
