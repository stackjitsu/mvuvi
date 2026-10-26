"use client";

import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReporterNavigation({ email }: { email?: string }) {
  const { t } = useReporterLocale();

  return (
    <div>
      <p className="mb-2 text-sm text-slate-600">
        {email
          ? t("Private reports for {email}", { email })
          : t("Your private reports")}
      </p>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <nav
          aria-label={t("Reporter navigation")}
          className="flex flex-wrap items-center gap-2 text-sm font-semibold"
        >
          <Link
            className="rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100"
            href="/dashboard"
          >
            {t("Reports")}
          </Link>
          <Link
            className="rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100"
            href="/species-demo"
          >
            {t("Fish species demo")}
          </Link>
          <Link
            className="rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100"
            href="/image-analysis-demo"
          >
            {t("Two-model demo")}
          </Link>
          <a
            className="rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100"
            href="/offline"
          >
            {t("Offline workspace")}
          </a>
          <Link
            className="rounded-lg bg-teal-800 px-3 py-2 text-white hover:bg-teal-900"
            href="/reports/new"
          >
            {t("New report")}
          </Link>
        </nav>
        <LocaleSwitcher />
      </div>
    </div>
  );
}
