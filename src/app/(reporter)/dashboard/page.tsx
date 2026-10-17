import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";
import { SignOutButton } from "./sign-out-button";

export default async function ReporterDashboardPage() {
  let identity;

  try {
    identity = await getReporterIdentity(await headers());
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) {
      redirect("/sign-in");
    }

    throw error;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">
              Reporter account
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Welcome, {identity.email}
            </h1>
          </div>
          <SignOutButton />
        </div>
        <p className="mt-6 max-w-2xl leading-7 text-slate-600">
          Your account is ready. Report creation and report history will appear
          here in the next application slice.
        </p>
        <p className="mt-5 break-all rounded-xl bg-slate-50 p-4 font-mono text-xs text-slate-500">
          Reporter ID: {identity.userId}
        </p>
      </section>
    </main>
  );
}
