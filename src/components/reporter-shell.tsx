import type { ReactNode } from "react";
import { ReporterNavigation } from "./reporter-navigation";
import { ReporterRuntime } from "./reporter-runtime";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";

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
    <main className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)] lg:flex">
      <ReporterRuntime userId={userId} />
      <ReporterNavigation email={email} userId={userId} />
      <div className="min-w-0 flex-1">
        <header className="hidden min-h-16 items-center justify-end border-b border-border bg-surface px-8 lg:flex">
          <LocaleSwitcher />
        </header>
        <div className="w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </div>
      </div>
    </main>
  );
}
