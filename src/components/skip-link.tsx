"use client";

import { useReporterLocale } from "@/features/locale/locale-provider";

// Keyboard users jump straight past the top bar; pages give <main> this id.
export function SkipLink() {
  const { t } = useReporterLocale();
  return (
    <a className="skip-link" href="#main-content">
      {t("Skip to main content")}
    </a>
  );
}
