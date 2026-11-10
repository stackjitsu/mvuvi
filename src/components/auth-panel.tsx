"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AppTopBar } from "@/components/app-top-bar";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";

export type AuthFooterKind = "sign-in" | "forgot" | "reset" | "verify";

const footerLink =
  "font-semibold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

// Sign-in, password and verification pages: the same top bar as the apps and
// one flat column, so staff land on the look they will work in.
export function AuthPanel({
  children,
  footerKind,
}: {
  children: ReactNode;
  footerKind: AuthFooterKind;
}) {
  const { t } = useReporterLocale();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <AppTopBar
        actions={<LocaleSwitcher compact />}
        homeLabel={t("Mvuvi home")}
      />
      <main className="flex flex-1 justify-center px-4 pb-16 pt-12 sm:px-8 sm:pt-20">
        <div className="w-full max-w-[26rem]">
          {children}
          <div className="mt-8 border-t border-border pt-5 text-sm leading-6 text-ink-muted">
            <AuthFooter kind={footerKind} />
          </div>
        </div>
      </main>
      <footer className="border-t border-border px-4 py-5 text-center text-xs leading-5 text-ink-muted sm:px-8">
        {t(
          "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.",
        )}
      </footer>
    </div>
  );
}

function AuthFooter({ kind }: { kind: AuthFooterKind }) {
  const { t } = useReporterLocale();

  switch (kind) {
    case "sign-in":
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            {t("For account access, ask the Mvuvi team for assistance.")}
          </span>
          <Link className={footerLink} href="/forgot-password">
            {t("Forgot password?")}
          </Link>
        </div>
      );
    case "forgot":
      return (
        <Link className={footerLink} href="/sign-in">
          {t("Back to sign in")}
        </Link>
      );
    case "reset":
      return (
        <Link className={footerLink} href="/forgot-password">
          {t("Request another reset link")}
        </Link>
      );
    case "verify":
      return (
        <Link className={footerLink} href="/sign-in">
          {t("Continue to sign in")}
        </Link>
      );
  }
}
