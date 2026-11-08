import type { ReactNode } from "react";

export type SiteMetric = {
  label: string;
  value: string;
  /** The count that drives this person's next action; shown first and large. */
  emphasis?: boolean;
};

// Station header shared by the BMU and coastal-waste workspaces. The site is
// the title, the person's role is stated plainly, and the count that needs
// action reads as a sentence rather than a dashboard tile.
export function SiteHeader({
  workspace,
  role,
  siteName,
  purpose,
  metrics,
  siteSelect,
}: {
  workspace: string;
  role: string | null;
  siteName: string;
  purpose: string;
  metrics: SiteMetric[];
  siteSelect?: ReactNode;
}) {
  const lead = metrics.find((metric) => metric.emphasis);
  const rest = metrics.filter((metric) => metric !== lead);
  return (
    <header className="border-b border-border pb-5">
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <span className="font-medium text-ink">{workspace}</span>
        {role && (
          <span className="rounded-md border border-border bg-surface px-2 py-0.5 text-sm text-ink">
            {role}
          </span>
        )}
      </p>
      <h1 className="mt-2 text-2xl font-semibold leading-tight text-ink sm:text-3xl">
        {siteName}
      </h1>
      <p className="mt-2 max-w-2xl text-base leading-7 text-ink-muted">
        {purpose}
      </p>
      {siteSelect && <div className="mt-4 max-w-md">{siteSelect}</div>}
      {(lead || rest.length > 0) && (
        <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
          {lead && (
            <p className="flex items-baseline gap-2 text-ink">
              <span className="font-plate text-5xl font-bold leading-none tabular-nums">
                {lead.value}
              </span>
              <span className="text-base font-medium">{lead.label}</span>
            </p>
          )}
          {rest.length > 0 && (
            <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
              {rest.map((metric) => (
                <div className="flex items-baseline gap-1.5" key={metric.label}>
                  <dt className="order-2">{metric.label}</dt>
                  <dd className="order-1 font-plate text-xl font-bold tabular-nums text-ink">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </header>
  );
}
