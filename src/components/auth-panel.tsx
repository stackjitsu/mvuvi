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
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-100 via-slate-50 to-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-white/80 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
        <div className="mb-5 flex justify-end">
          <LocaleSwitcher />
        </div>
        {children}
        <div className="mt-6 border-t border-slate-200 pt-5 text-sm leading-6 text-slate-600">
          <AuthFooter kind={footerKind} />
        </div>
        <p className="mt-7 text-center text-xs text-slate-500">
          <Link
            className="font-semibold text-teal-800 hover:underline"
            href="/"
          >
            {t("Mvuvi home")}
          </Link>
        </p>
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
