"use client";

import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { CoastalHorizonScene } from "@/components/coastal-horizon-scene";
import { MvuviMark, MvuviIcon } from "@/components/mvuvi-mark";
import { buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReportEntry() {
  const { t } = useReporterLocale();

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-8">
          <Link
            aria-label={t("Mvuvi home")}
            className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ocean-deep sm:text-xl"
            href="/"
          >
            <MvuviMark className="text-brand" size={30} />
            Mvuvi Net
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <nav
              aria-label={t("Primary navigation")}
              className="hidden items-center gap-5 text-sm font-semibold text-ink-muted md:flex"
            >
              <a className="hover:text-brand-strong" href="#home">
                {t("Home")}
              </a>
              <a className="hover:text-brand-strong" href="#workflows">
                {t("About")}
              </a>
              <Link className="hover:text-brand-strong" href="/demo">
                {t("Interactive demo")}
              </Link>
            </nav>
            <LocaleSwitcher compact />
            <Link
              className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-semibold text-brand-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-4"
              href="/sign-in"
            >
              {t("Sign in")}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-8 sm:pb-14">
        <section
          aria-labelledby="public-entry-heading"
          className="grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] lg:gap-14 lg:py-14"
          id="home"
        >
          <div className="motion-enter max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-strong sm:text-sm">
              {t("Built for Kenya’s coastal fishing communities")}
            </p>
            <h1
              className="mt-4 max-w-[18ch] text-4xl font-semibold leading-tight tracking-tight text-ocean-deep [text-wrap:balance] sm:text-5xl lg:text-6xl"
              id="public-entry-heading"
            >
              {t("Better landing records. Clearer coastal evidence.")}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-ink-muted sm:text-lg sm:leading-8">
              {t(
                "Mvuvi connects BMU-assisted landing records for fishers with a separate coastal-waste evidence workflow for environmental teams.",
              )}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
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
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-border bg-surface px-5 font-semibold text-brand-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                href="/demo"
              >
                {t("Interactive demo")}
              </Link>
            </div>
            <p className="mt-5 max-w-2xl border-l-4 border-brand bg-brand-soft px-4 py-3 text-sm leading-6 text-ink-muted sm:px-5">
              {t(
                "Fishers can use BMU-assisted landing records without collecting coastal-waste evidence. Staff and partners use separate, assigned workspaces.",
              )}
            </p>
          </div>

          <div className="motion-enter">
            <figure className="relative overflow-hidden rounded-[2rem] border border-brand/20 shadow-[0_24px_60px_-24px_rgb(7_61_46/0.35)]">
              <CoastalHorizonScene
                aria-hidden="true"
                className="block aspect-[4/3] w-full"
              />
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-5 sm:pb-7">
                <span className="rounded-3xl border border-white/70 bg-surface/95 p-4 text-center shadow-sm sm:p-5">
                  <MvuviMark className="text-brand" size={48} />
                  <p className="mt-2 text-lg font-semibold text-ocean-deep sm:text-xl">
                    {t("Two workflows. One coastal focus.")}
                  </p>
                </span>
              </figcaption>
            </figure>
            <p className="mt-2 text-xs text-ink-muted">
              {t("Illustrative coastal graphic; not field evidence.")}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="workflows-heading"
          className="scroll-mt-6 space-y-4"
          id="workflows"
        >
          <div>
            <h2
              className="text-2xl font-semibold tracking-tight text-ocean-deep sm:text-3xl"
              id="workflows-heading"
            >
              {t("Two separate workflows")}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
              {t(
                "Access depends on your account and assigned site. The two workflows do not share private fisher finance or environmental review decisions.",
              )}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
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
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-border pt-5 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl leading-6">
            {t(
              "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.",
            )}
          </p>
          <Link
            className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            href="/demo"
          >
            {t("Interactive demo")}
            <MvuviIcon aria-hidden="true" name="arrow" size={16} />
          </Link>
        </footer>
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
    <Card className="gap-4 py-5 sm:gap-6 sm:py-6">
      <CardHeader className="flex-row items-start gap-4 space-y-0">
        <CardAction>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
            <MvuviIcon aria-hidden="true" name={icon} size={23} />
          </span>
        </CardAction>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm leading-6 text-ink-muted">{description}</p>
      </CardContent>
    </Card>
  );
}
