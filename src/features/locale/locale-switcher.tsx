"use client";

import { useReporterLocale } from "./locale-provider";

export function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useReporterLocale();

  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted">
      <span className={compact ? "sr-only" : undefined}>{t("Language")}</span>
      <select
        aria-label={t("Select language")}
        className="min-h-11 rounded border border-border bg-surface px-2 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
