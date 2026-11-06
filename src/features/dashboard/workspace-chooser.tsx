"use client";

import Link from "next/link";
import { MvuviIcon } from "@/components/mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function WorkspaceChooser({
  access,
}: {
  access: { bmu: boolean; environment: boolean };
}) {
  const { t } = useReporterLocale();
  const workspaces = [
    ...(access.bmu
      ? [
          {
            href: "/bmu",
            icon: "catch" as const,
            title: t("BMU landing station"),
            description: t("Record fish landings, trip details and weights."),
          },
        ]
      : []),
    ...(access.environment
      ? [
          {
            href: "/environment",
            icon: "observation" as const,
            title: t("Coastal waste evidence"),
            description: t(
              "Review assigned images and prepare evidence referrals.",
            ),
          },
        ]
      : []),
    {
      href: "/fisher",
      icon: "reports" as const,
      title: t("Fisher account"),
      description: t(
        "See your linked landings, catch weights and sale details.",
      ),
    },
  ];

  return (
    <main className="mx-auto min-h-[calc(100dvh-5rem)] max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-strong">
          {t("Mvuvi coastal operations")}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ocean-deep sm:text-4xl">
          {t("Choose your workspace")}
        </h1>
        <p className="mt-3 text-base leading-7 text-ink-muted">
          {t(
            "Open the work area assigned to you. Each workspace shows only the records and actions you are allowed to use.",
          )}
        </p>
      </header>
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {workspaces.map((workspace) => (
          <Link
            className="group flex min-h-52 flex-col rounded-2xl border border-border bg-surface p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
            href={workspace.href}
            key={workspace.href}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
              <MvuviIcon aria-hidden="true" name={workspace.icon} size={24} />
            </span>
            <h2 className="mt-5 text-xl font-semibold text-ocean-deep">
              {workspace.title}
            </h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-ink-muted">
              {workspace.description}
            </p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-strong">
              {t("Open workspace")}
              <MvuviIcon aria-hidden="true" name="arrow" size={16} />
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-8 max-w-3xl rounded-xl border-l-4 border-signal bg-sand/50 p-4 text-sm leading-6 text-ink-muted">
        {t(
          "BMU membership and KeFS details shown in Mvuvi are not official registration or verification.",
        )}
      </p>
    </main>
  );
}
