"use client";

import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { MvuviMark, MvuviIcon } from "@/components/mvuvi-mark";
import { buttonClassName } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReportEntry() {
  const { t } = useReporterLocale();

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-8">
          <Link
            className="flex items-center gap-2 text-xl font-semibold tracking-tight text-ocean-deep"
            href="/"
          >
            <MvuviMark className="text-brand" size={30} />
            Mvuvi
          </Link>
          <LocaleSwitcher compact />
        </div>
      </header>

      <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl items-center gap-8 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] lg:gap-14 lg:py-16">
        <section className="motion-enter max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-strong">
            {t("Built for Kenya’s coastal fishing communities")}
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-ocean-deep sm:text-5xl lg:text-6xl">
            {t("Simpler fish landings. Better coastal waste evidence.")}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-ink-muted">
            {t(
              "Mvuvi connects BMU-assisted landing records for fishers with a separate coastal-waste evidence workflow for environmental teams.",
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              className={buttonClassName(
                "primary",
                "regular",
                "w-full sm:w-auto",
              )}
              href="/sign-in"
            >
              {t("Sign in to my Mvuvi workspace")}
            </Link>
            <Link
              className={buttonClassName(
                "secondary",
                "regular",
                "w-full sm:w-auto",
              )}
              href="/reports/new"
            >
              {t("Report coastal waste")}
            </Link>
          </div>
          <Link
            className={`${buttonClassName("quiet", "regular", "mt-3 w-full sm:mt-4 sm:w-auto")} gap-2`}
            href="/demo"
          >
            {t("Try the interactive judge demo")}
            <span aria-hidden="true">→</span>
          </Link>
          <p className="mt-7 max-w-2xl border-l-4 border-brand bg-seafoam px-5 py-4 text-sm leading-6 text-ink-muted">
            {t(
              "Fishers can use BMU-assisted landing records without collecting coastal-waste evidence. Staff and partners use separate, assigned workspaces.",
            )}
          </p>
        </section>

        <aside className="rounded-[1.75rem] bg-ocean-deep p-5 text-white shadow-[0_24px_60px_rgba(10,60,75,0.16)] sm:p-8">
          <div className="flex items-center gap-3">
            <MvuviMark className="text-seafoam" size={38} />
            <div>
              <p className="text-sm font-semibold text-seafoam">Mvuvi</p>
              <h2 className="text-xl font-semibold sm:text-2xl">
                {t("Two workflows. One coastal focus.")}
              </h2>
            </div>
          </div>
          <div className="mt-7 space-y-3">
            <NicheCard
              icon="catch"
              title={t("BMU-assisted fish landings")}
              description={t(
                "A shared station records the fisher, trip and catch weight. The fisher can later check linked landing and sale details.",
              )}
            />
            <NicheCard
              icon="observation"
              title={t("Coastal waste evidence")}
              description={t(
                "Assigned teams preserve original images, review observations and prepare referral files. Preparation does not send them.",
              )}
            />
          </div>
          <p className="mt-5 text-xs leading-5 text-white/70">
            {t(
              "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.",
            )}
          </p>
        </aside>
      </div>
    </main>
  );
}

function NicheCard({
  icon,
  title,
  description,
}: {
  icon: "catch" | "observation";
  title: string;
  description: string;
}) {
  return (
    <article className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-seafoam text-ocean-deep">
        <MvuviIcon aria-hidden="true" name={icon} size={23} />
      </span>
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-white/75">{description}</p>
      </div>
    </article>
  );
}
