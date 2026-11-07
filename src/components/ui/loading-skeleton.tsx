import { cn } from "@/lib/utils";

/**
 * Branded skeleton placeholders for pages whose data is still resolving.
 * Server- and client-component safe (pure markup, no hooks).
 */
export function SkeletonBlock({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-xl bg-surface-muted motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export function SkeletonGroup({
  rows = 3,
  showHeader = false,
  className,
}: {
  rows?: number;
  showHeader?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6",
        className,
      )}
      role="presentation"
    >
      {showHeader ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-5 w-56" />
          <SkeletonBlock className="h-3.5 w-80" />
        </div>
      ) : null}
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, row) => (
          <SkeletonBlock key={row} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
      role="presentation"
    >
      {Array.from({ length: count }, (_, card) => (
        <SkeletonBlock key={card} className="h-44 w-full" />
      ))}
    </div>
  );
}
