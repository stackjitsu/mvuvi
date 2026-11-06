"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { MvuviMark } from "./mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { OceanHorizon } from "./ocean-horizon";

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
    <main className="min-h-screen bg-canvas text-ink lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(28rem,0.95fr)]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-ocean-deep text-white lg:flex">
        <OceanHorizon className="pointer-events-none absolute inset-x-0 bottom-0 h-80 w-full" />
        <div className="relative z-10 flex w-full flex-col justify-between px-10 py-10 xl:px-16 xl:py-14">
          <div className="flex items-center gap-3 text-xl font-semibold tracking-tight">
            <MvuviMark className="text-seafoam" size={38} />
            Mvuvi
          </div>
          <div className="mb-20 max-w-xl">
            <p className="text-sm font-semibold text-seafoam">
              {t("Mvuvi coastal fisheries and environment")}
            </p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
              {t("Landing records and coastal evidence, with separate access.")}
            </h2>
            <p className="mt-5 max-w-md text-lg leading-8 text-white/80">
              {t(
                "Fishers check their own linked landing and sale details. Assigned teams use separate BMU or coastal-waste workspaces.",
              )}
            </p>
          </div>
          <p className="text-sm text-white/75">
            {t("Built around Kenya’s coastal fishing communities.")}
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 items-center justify-center px-4 py-6 sm:px-8 sm:py-10 lg:py-12">
        <section className="motion-enter w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-[0_20px_60px_rgba(10,60,75,0.10)] sm:p-10">
          <div className="mb-8 flex items-center justify-between gap-4">
            <Link
              className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ocean-deep"
              href="/"
            >
              <MvuviMark className="text-brand" size={30} />
              Mvuvi
            </Link>
            <LocaleSwitcher compact />
          </div>
          {children}
          <div className="mt-6 border-t border-border pt-5 text-sm leading-6 text-ink-muted">
            <AuthFooter kind={footerKind} />
          </div>
          <p className="mt-7 text-center text-xs text-ink-muted">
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
