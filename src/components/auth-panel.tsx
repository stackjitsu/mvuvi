import type { ReactNode } from "react";
import Link from "next/link";

export function AuthPanel({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-100 via-slate-50 to-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-white/80 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
        {children}
        {footer ? (
          <div className="mt-6 border-t border-slate-200 pt-5 text-sm leading-6 text-slate-600">
            {footer}
          </div>
        ) : null}
        <p className="mt-7 text-center text-xs text-slate-500">
          <Link
            className="font-semibold text-teal-800 hover:underline"
            href="/"
          >
            Mvuvi home
          </Link>
        </p>
      </div>
    </main>
  );
}
