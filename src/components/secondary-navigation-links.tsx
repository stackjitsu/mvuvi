"use client";

import Link from "next/link";
import { MvuviIcon } from "@/components/mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

const links: Array<{
  href: string;
  icon: "plus" | "observation" | "catch" | "shield" | "reports";
  label: MessageKey;
}> = [
  { href: "/catches", icon: "catch", label: "Historical catch notes" },
  {
    href: "/observations",
    icon: "observation",
    label: "Historical observations",
  },
  { href: "/demo", icon: "reports", label: "Interactive demo" },
];

export function SecondaryNavigationLinks({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const { t } = useReporterLocale();

  return (
    <details className="mt-5 border-t border-border pt-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-ink-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
        {t("More services")}
        <span aria-hidden="true" className="text-lg leading-none">
          +
        </span>
      </summary>
      <nav aria-label={t("More services")} className="mt-2 grid gap-1">
        {links.map((link) => (
          <Link
            className="flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            href={link.href}
            key={link.href}
            onClick={onNavigate}
          >
            <MvuviIcon
              aria-hidden="true"
              className="shrink-0"
              name={link.icon}
              size={18}
            />
            {t(link.label)}
          </Link>
        ))}
      </nav>
    </details>
  );
}
