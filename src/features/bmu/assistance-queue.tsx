"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Item = {
  id: string;
  landingId: string;
  status: string;
  createdAt: string;
  landing: {
    participant: { displayName: string; externalReference: string | null };
  };
};

export function AssistanceQueue({ siteId }: { siteId: string }) {
  const { t, locale } = useReporterLocale();
  const [state, setState] = useState<{
    siteId: string;
    items: Item[] | null;
    error: boolean;
  }>({ siteId, items: null, error: false });
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/v1/ops/sites/${encodeURIComponent(siteId)}/assistance`, {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unavailable");
        return response.json() as Promise<{ items: Item[] }>;
      })
      .then((result) => setState({ siteId, items: result.items, error: false }))
      .catch(() => {
        if (!controller.signal.aborted)
          setState({ siteId, items: null, error: true });
      });
    return () => controller.abort();
  }, [siteId]);
  return (
    <Card aria-labelledby="assistance-queue-heading">
      <CardHeader>
        <CardTitle as="h2" id="assistance-queue-heading">
          {t("Assistance requests")}
        </CardTitle>
        <CardDescription>
          {t(
            "Generic site requests only. No financial details are shared and no message has been sent.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {state.siteId !== siteId || (!state.items && !state.error) ? (
          <p className="text-sm text-ink-muted" role="status">
            {t("Loading…")}
          </p>
        ) : state.error ? (
          <p className="text-sm text-danger" role="alert">
            {t("Assistance requests could not be loaded.")}
          </p>
        ) : state.items?.length === 0 ? (
          <p className="text-sm text-ink-muted">
            {t("No assistance requests at this site.")}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {state.items?.map((item) => (
              <li className="py-3 text-sm first:pt-0" key={item.id}>
                <span className="font-semibold">
                  {item.landing.participant.displayName}
                </span>
                {item.landing.participant.externalReference
                  ? ` · ${item.landing.participant.externalReference}`
                  : ""}
                <span className="block text-xs text-ink-muted">
                  {t("Landing")}: {item.landingId} ·{" "}
                  {new Date(item.createdAt).toLocaleString(
                    locale === "sw" ? "sw-KE" : "en-KE",
                    { timeZone: "Africa/Nairobi" },
                  )}{" "}
                  · {t("Request saved")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
