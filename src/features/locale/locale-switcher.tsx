"use client";

import { useReporterLocale } from "./locale-provider";

export function LocaleSwitcher() {
  const { locale, setLocale, t } = useReporterLocale();

  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
      <span>{t("Language")}</span>
      <select
        aria-label={t("Select language")}
        className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900 focus:border-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-800/20"
        onChange={(event) =>
          setLocale(event.currentTarget.value === "sw" ? "sw" : "en")
        }
        value={locale}
      >
        <option value="en">English</option>
        <option value="sw">Kiswahili</option>
      </select>
    </label>
  );
}
