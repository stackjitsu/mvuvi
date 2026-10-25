import type { ReactNode } from "react";

/**
 * Provider-neutral location boundary. It intentionally renders no map tiles or
 * external requests; a future provider can replace the visual boundary while
 * the report form keeps its WGS84 contract.
 */
export function MapLocationPicker({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <fieldset className="space-y-4 border-0 p-0">
      <legend className="font-semibold text-[var(--color-ink)]">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-[minmax(10rem,0.7fr)_minmax(0,1.3fr)] sm:items-stretch">
        <div
          aria-hidden="true"
          className="relative min-h-32 overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface-muted)]"
        >
          <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] [background-size:24px_24px]" />
          <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[var(--color-surface)] bg-[var(--color-brand)] shadow-[0_0_0_1px_var(--color-brand)]" />
        </div>
        <div className="flex items-center border-l-2 border-[var(--color-brand-soft)] pl-4 text-sm leading-6 text-[var(--color-ink-muted)]">
          <p>{description}</p>
        </div>
      </div>
      {children}
    </fieldset>
  );
}
