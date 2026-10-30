"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MvuviMark } from "./mvuvi-mark";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReviewerShell({
  children,
  userId,
}: {
  children: ReactNode;
  userId: string;
}) {
  const { t } = useReporterLocale();
  const pathname = usePathname();
  const items = [
    { href: "/review", label: t("Dashboard") },
    { href: "/review/queue", label: t("Review queue") },
    { href: "/review/hotspots", label: t("Issue map") },
    { href: "/review/response-sandbox", label: t("Agency response sandbox") },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-ocean-deep bg-ocean-deep text-white">
        <div className="mx-auto flex min-h-16 max-w-[1536px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <Link
            href="/review"
            className="flex min-h-11 shrink-0 items-center gap-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-focus"
          >
            <MvuviMark className="text-seafoam" size={28} /> Mvuvi
          </Link>
          <nav
            aria-label={t("Mvuvi reviewer")}
            className="order-last flex w-full flex-wrap items-center gap-1 border-t border-white/20 pt-2 sm:order-none sm:ml-auto sm:w-auto sm:border-0 sm:pt-0"
          >
            {items.map((item) => {
              const isReportDetail =
                typeof pathname === "string" &&
                pathname.startsWith("/review/") &&
                ![
                  "/review/queue",
                  "/review/hotspots",
                  "/review/response-sandbox",
                ].includes(pathname);
              const active =
                pathname === item.href ||
                (item.href === "/review/queue" && isReportDetail);
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-lg border-b-2 px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:transition-colors ${active ? "border-seafoam bg-white/10 text-white" : "border-transparent text-white/80 hover:bg-white/10 hover:text-white"}`}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <span
            className="hidden max-w-40 truncate text-xs text-white/70 lg:block"
            title={userId}
          >
            {userId}
          </span>
          <div className="ml-auto shrink-0 rounded-lg bg-white px-2 py-1 text-ink sm:ml-0">
            <LocaleSwitcher compact />
          </div>
        </div>
      </header>
      <main className="mx-auto min-w-0 max-w-[1536px] bg-surface px-4 py-6 sm:px-6 lg:mt-2 lg:rounded-2xl lg:border lg:border-border lg:px-8 lg:py-8">
        <div className="motion-enter mx-auto max-w-[1400px] space-y-5">
          {children}
        </div>
      </main>
    </div>
  );
}
