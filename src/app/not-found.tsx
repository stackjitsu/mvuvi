import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-ink">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <p className="font-heading text-6xl font-bold leading-none text-brand">
          404
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-ocean-deep">
          This page does not exist
        </h1>
        <p className="text-sm leading-6 text-ink-muted">
          The link may be outdated, or the record may have been stored on
          another signed-in account.
        </p>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 font-semibold text-on-brand hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          href="/"
        >
          Go to Mvuvi home
        </Link>
      </div>
    </main>
  );
}
