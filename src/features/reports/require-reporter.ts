import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export async function requireReporter() {
  try {
    return await getReporterIdentity(await headers());
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) redirect("/sign-in");
    throw error;
  }
}
