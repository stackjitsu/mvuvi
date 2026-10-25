"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";

export type AuthFooterKind =
  "register" | "sign-in" | "forgot" | "reset" | "verify";

export function AuthPanel({
  children,
  footerKind,
}: {
  children: ReactNode;
  footerKind: AuthFooterKind;
}) {
  const { t } = useReporterLocale();

  return (
    <main className="min-h-screen bg-[var(--color-canvas)] px-4 py-6 text-[var(--color-ink)] sm:px-8 sm:py-10">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-5xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] sm:min-h-[calc(100vh-5rem)] sm:grid-cols-[minmax(15rem,0.8fr)_minmax(20rem,1fr)]">
        <aside className="hidden bg-[var(--color-brand-strong)] p-10 text-white sm:flex sm:flex-col sm:justify-between">
          <div>
            <div className="flex items-center gap-3 text-lg font-semibold tracking-tight">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 text-sm">
                M
              </span>
              Mvuvi
            </div>
            <p className="mt-24 max-w-xs text-3xl font-medium leading-tight">
              Keep the coast visible, one observation at a time.
            </p>
          </div>
          <p className="max-w-xs text-sm leading-6 text-white/75">
            Private reporting for communities working with changing
            connectivity.
          </p>
        </aside>
        <section className="flex min-w-0 flex-col p-6 sm:p-10">
          <div className="mb-8 flex justify-between gap-4">
            <div className="flex items-center gap-2 text-base font-semibold tracking-tight sm:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-brand-soft)] text-sm text-[var(--color-brand-strong)]">
                M
              </span>
              Mvuvi
            </div>
            <div className="ml-auto">
              <LocaleSwitcher />
            </div>
          </div>
          {children}
          <div className="mt-6 border-t border-[var(--color-border)] pt-5 text-sm leading-6 text-[var(--color-ink-muted)]">
            <AuthFooter kind={footerKind} />
          </div>
          <p className="mt-7 text-center text-xs text-[var(--color-ink-muted)]">
            <Link
              className="font-semibold text-teal-800 hover:underline"
              href="/"
            >
              {t("Mvuvi home")}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

function AuthFooter({ kind }: { kind: AuthFooterKind }) {
  const { t } = useReporterLocale();

  switch (kind) {
    case "register":
      return (
        <>
          {t("Already registered?")}{" "}
          <Link
            className="font-semibold text-teal-800 hover:underline"
            href="/sign-in"
          >
            {t("Sign in")}
          </Link>
        </>
      );
    case "sign-in":
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            {t("New to Mvuvi?")}{" "}
            <Link
              className="font-semibold text-teal-800 hover:underline"
              href="/register"
            >
              {t("Create an account")}
            </Link>
          </span>
          <Link
            className="font-semibold text-teal-800 hover:underline"
            href="/forgot-password"
          >
            {t("Forgot password?")}
          </Link>
        </div>
      );
    case "forgot":
      return (
        <Link
          className="font-semibold text-teal-800 hover:underline"
          href="/sign-in"
        >
          {t("Back to sign in")}
        </Link>
      );
    case "reset":
      return (
        <Link
          className="font-semibold text-teal-800 hover:underline"
          href="/forgot-password"
        >
          {t("Request another reset link")}
        </Link>
      );
    case "verify":
      return (
        <Link
          className="font-semibold text-teal-800 hover:underline"
          href="/sign-in"
        >
          {t("Continue to sign in")}
        </Link>
      );
  }
}
