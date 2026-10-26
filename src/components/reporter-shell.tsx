import type { ReactNode } from "react";
import { ReporterNavigation } from "./reporter-navigation";
import { ReporterRuntime } from "./reporter-runtime";

export function ReporterShell({
  children,
  email,
  userId,
}: {
  children: ReactNode;
  email?: string;
  userId: string;
}) {
  return (
    <main className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)] sm:grid sm:grid-cols-[15rem_minmax(0,1fr)]">
      <ReporterRuntime userId={userId} />
      <ReporterNavigation email={email} userId={userId} />
      <div className="min-w-0">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
          {children}
        </div>
      </div>
    </main>
  );
}
