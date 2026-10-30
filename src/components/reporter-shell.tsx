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
        <div className="motion-enter w-full max-w-[1536px] px-4 pb-28 pt-6 sm:px-8 sm:pt-8 lg:pb-8">
          {children}
        </div>
      </div>
    </main>
  );
}
