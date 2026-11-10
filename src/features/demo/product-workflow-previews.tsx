"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function FisherAccountPreview() {
  const { t } = useReporterLocale();

  return (
    <section aria-labelledby="fisher-preview-title" className="space-y-5">
      <header className="max-w-3xl space-y-2">
        <Badge variant="warning">{t("Synthetic dashboard preview")}</Badge>
        <h2
          className="text-2xl font-semibold tracking-tight text-ocean-deep sm:text-3xl"
          id="fisher-preview-title"
        >
          {t("Fisher account snapshot")}
        </h2>
        <p className="text-sm leading-6 text-ink-muted sm:text-base">
          {t(
            "Fisher records are personal; station weight checks and personal finances stay separate.",
          )}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <MotionReveal delay={0}>
          <Card className="h-full border-t-4 border-t-brand">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle as="h3">{t("Personal landing records")}</CardTitle>
                <Badge variant="outline">{t("Fisher account only")}</Badge>
              </div>
              <CardDescription>
                {t(
                  "This is a synthetic interface example, not an account or a saved record.",
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-ink-muted">
                {t(
                  "Capture, verification, and correction history are demonstrated separately; simulated readings are not field measurements.",
                )}
              </p>
            </CardContent>
          </Card>
        </MotionReveal>

        <MotionReveal delay={0.06}>
          <Card className="h-full border-t-4 border-t-signal">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle as="h3">{t("BMU weight-check status")}</CardTitle>
                <Badge variant="warning">{t("Synthetic placeholder")}</Badge>
              </div>
              <CardDescription>
                {t("Separate from fisher finances")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-ink-muted">
                {t("Synthetic sample · not a measurement")}
              </p>
            </CardContent>
          </Card>
        </MotionReveal>

        <MotionReveal delay={0.12}>
          <Card className="h-full border-t-4 border-t-ocean-deep">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle as="h3">
                  {t("Finance details are private")}
                </CardTitle>
                <Badge variant="secondary">{t("Fisher account only")}</Badge>
              </div>
              <CardDescription>
                {t("No financial amount is displayed in this public example.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-ink-muted">
                {t(
                  "Missing financial details remain unknown; no totals are invented.",
                )}
              </p>
            </CardContent>
          </Card>
        </MotionReveal>
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-ocean-deep">
                {t("Example landing")}
              </h3>
              <Badge variant="warning">
                {t("Synthetic sample · not a measurement")}
              </Badge>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
              {t(
                "This is a synthetic interface example, not an account or a saved record.",
              )}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-canvas px-4 py-3 text-sm text-ink-muted">
            {t("No financial amount is displayed in this public example.")}
          </div>
        </div>
      </Card>
    </section>
  );
}
