"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { useSignOut } from "./sign-out-button";

// Two letters from the email's local part: "amina.said@…" → "AS".
export function initialsFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._+-]+/u).filter(Boolean);
  const letters =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`
      : (parts[0] ?? "").slice(0, 2);
  return letters.toUpperCase() || "?";
}

export function UserMenu({
  email,
  role,
}: {
  email: string;
  role: string | null;
}) {
  const { t } = useReporterLocale();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const { busy, failed, signOut } = useSignOut();

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="relative" ref={container}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={t("Account menu for {email}", { email })}
        className="flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-2"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-bold text-brand-strong"
        >
          {initialsFromEmail(email)}
        </span>
        {role ? <span className="hidden sm:inline">{role}</span> : null}
      </button>
      {open ? (
        <div
          className="absolute right-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-3 shadow-[0_8px_24px_rgba(14,58,69,0.14)]"
          id={panelId}
        >
          <p className="px-1 text-xs text-ink-muted">{t("Signed in as")}</p>
          <p className="mt-1 break-all px-1 text-sm font-medium text-ink">
            {email}
          </p>
          {role ? (
            <p className="mt-1 px-1 text-sm text-ink-muted sm:hidden">{role}</p>
          ) : null}
          {failed ? (
            <p className="mt-2 px-1 text-sm text-danger" role="alert">
              {t("Sign-out failed. Check your connection and try again.")}
            </p>
          ) : null}
          <button
            className="mt-3 flex min-h-11 w-full items-center rounded-lg border border-border px-3 text-left text-sm font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-70"
            disabled={busy}
            onClick={() => void signOut()}
            type="button"
          >
            {busy ? t("Signing out…") : t("Sign out")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
