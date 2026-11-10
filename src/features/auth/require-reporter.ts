import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

function signInPath(next?: string): string {
  if (!next) return "/sign-in";
  const safe =
    next.startsWith("/") && !next.startsWith("//") ? next : undefined;
  return safe ? `/sign-in?next=${encodeURIComponent(safe)}` : "/sign-in";
}

export async function requireReporter(next?: string) {
  try {
    return await getReporterIdentity(await headers());
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) redirect(signInPath(next));
    throw error;
  }
}
