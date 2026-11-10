import Link from "next/link";
import type { ReactNode } from "react";
import { MvuviMark } from "@/components/mvuvi-mark";

// The one top bar every Mvuvi app uses: the mark and name on the left, an
// optional context (such as the station) after a divider, actions on the right.
export function AppTopBar({
  homeHref = "/",
  homeLabel,
  context,
  actions,
}: {
  homeHref?: string;
  homeLabel: string;
  context?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-16">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            aria-label={homeLabel}
            className="flex shrink-0 items-center gap-2 rounded-md text-lg font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            href={homeHref}
          >
            <MvuviMark className="text-brand" size={28} />
            <span className={context ? "hidden sm:inline" : undefined}>
              Mvuvi
            </span>
          </Link>
          {context ? (
            <>
              <span
                aria-hidden="true"
                className="hidden h-5 w-px shrink-0 bg-border sm:block"
              />
              <div className="min-w-0">{context}</div>
            </>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
