"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MvuviMark } from "@/components/mvuvi-mark";

/**
 * Segment error boundary. Rolls failed renders/data into a branded recovery
 * card instead of the framework's default crash screen.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-canvas px-4 text-ink">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <MvuviMark className="mx-auto text-brand" size={40} />
        <h2 className="text-xl font-semibold tracking-tight text-ocean-deep">
          Something went wrong
        </h2>
        <p className="text-sm leading-6 text-ink-muted">
          This screen could not be loaded. Your saved work on this device is
          safe — trying again usually fixes it.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 font-semibold text-on-brand hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
            onClick={reset}
            type="button"
          >
            Try again
          </button>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 font-semibold text-brand-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            href="/"
          >
            Go home
          </Link>
        </div>
        {error.digest ? (
          <p className="pt-2 font-mono text-xs text-ink-muted">
            Ref: {error.digest}
          </p>
        ) : null}
      </div>
    </div>
  );
}
