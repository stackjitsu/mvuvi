"use client";

import Link from "next/link";
import { CoastalPresentationScene } from "@/components/coastal-presentation-scene";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";
import {
  EnvironmentalWorkflowPreview,
  FisherAccountPreview,
} from "./product-workflow-previews";

export function JudgeDemoHub() {
  const { t } = useReporterLocale();
  return (
    <main className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex justify-end">
          <LocaleSwitcher />
        </div>
        <header className="grid items-center gap-8 overflow-hidden rounded-[1.75rem] bg-ocean-deep p-6 text-white sm:p-9 lg:grid-cols-2">
          <div className="space-y-5">
            <Badge
              className="border-white/25 bg-white/10 text-white"
              variant="outline"
            >
              {t("Synthetic preview")}
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
              {t("Mvuvi-operated coastal service")}
            </h1>
            <p className="max-w-xl text-base leading-7 text-white/85">
              {t(
                "Mvuvi supports fishers and assigned teams with landing records, coastal information, and reviewed environmental evidence.",
              )}
            </p>
            <p className="text-sm leading-6 text-white/80">
              {t(
                "This preview is fictional and does not access, save, or send real records. Sign in to use an assigned workspace.",
              )}
            </p>
            <Link
              className={buttonClassName("secondary", "regular")}
              href="/sign-in"
            >
              {t("Sign in to my Mvuvi workspace")}
            </Link>
          </div>
          <div className="min-w-0 rounded-2xl border border-white/15 bg-seafoam/10 p-3">
            <CoastalPresentationScene />
          </div>
        </header>
        <section aria-labelledby="journey-title" className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-strong">
              {t("Synthetic workflow walkthrough")}
            </p>
            <h2
              className="mt-1 text-2xl font-semibold text-ocean-deep"
              id="journey-title"
            >
              {t("Explore the service")}
            </h2>
          </div>
          <Tabs defaultValue="landing">
            <TabsList
              aria-label={t("Explore the service")}
              className="grid grid-cols-2 rounded-2xl border border-border bg-surface p-2 lg:grid-cols-4"
            >
              <TabsTrigger value="landing">
                {t("BMU landing station")}
              </TabsTrigger>
              <TabsTrigger value="fisher">
                {t("Fisher account snapshot")}
              </TabsTrigger>
              <TabsTrigger value="coast">{t("Coastal outlook")}</TabsTrigger>
              <TabsTrigger value="environment">
                {t("Environmental evidence")}
              </TabsTrigger>
            </TabsList>
            <div className="pt-5">
              <TabsContent value="landing">
                <MotionReveal>
                  <Card>
                    <CardHeader>
                      <Badge className="self-start" variant="warning">
                        {t("Synthetic preview")}
                      </Badge>
                      <CardTitle>
                        {t("Assisted landing and separate checking")}
                      </CardTitle>
                      <CardDescription>
                        {t(
                          "A Mvuvi attendant records a participant, trip and species weights; a separate authorised checker reviews the record.",
                        )}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="rounded-xl border border-border bg-canvas p-4 text-sm leading-6 text-ink-muted">
                        {t(
                          "Manual and browser-generated samples are available locally. No physical scale or live simulator connection is claimed.",
                        )}
                      </p>
                      <p className="text-sm leading-6 text-ink-muted">
                        {t(
                          "Model suggestions are optional and remain separate from the saved species. The workspace offers a nonfinancial JSON weighing record.",
                        )}
                      </p>
                      <Link
                        className={buttonClassName("secondary", "compact")}
                        href="/sign-in"
                      >
                        {t("Open an assigned workspace")}
                      </Link>
                    </CardContent>
                  </Card>
                </MotionReveal>
              </TabsContent>
              <TabsContent value="fisher">
                <MotionReveal>
                  <FisherAccountPreview />
                </MotionReveal>
              </TabsContent>
              <TabsContent value="coast">
                <MotionReveal>
                  <Card>
                    <CardHeader>
                      <CardTitle>{t("Weather and sea conditions")}</CardTitle>
                      <CardDescription>
                        {t(
                          "The fisher workspace offers coarse-area weather and wave forecasts with source and update times. Forecasts do not guarantee safe conditions.",
                        )}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm text-ink-muted">
                      <p>
                        {t(
                          "Tides unavailable: no verified tide source is connected.",
                        )}
                      </p>
                      <p>{t("No GPS used; area is selected manually.")}</p>
                    </CardContent>
                  </Card>
                </MotionReveal>
              </TabsContent>
              <TabsContent value="environment">
                <MotionReveal>
                  <EnvironmentalWorkflowPreview />
                </MotionReveal>
              </TabsContent>
            </div>
          </Tabs>
        </section>
      </div>
    </main>
  );
}
