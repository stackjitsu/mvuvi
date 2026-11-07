"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { newUuidV4 } from "@/features/reports/report-draft-storage";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function AssistanceRequest({
  landingId,
  alreadyRequested,
}: {
  landingId: string;
  alreadyRequested: boolean;
}) {
  const { t } = useReporterLocale();
  const key = useRef<string | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  async function submit() {
    if (state === "saving" || state === "saved") return;
    key.current ??= newUuidV4();
    setState("saving");
    try {
      const response = await fetch("/api/v1/assistance", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": key.current,
        },
        body: JSON.stringify({ landingId }),
      });
      if (!response.ok) throw new Error("Request unavailable");
      setState("saved");
    } catch {
      setState("error");
    }
  }
  return (
    <div className="mt-4 border-t border-border pt-4">
      <Button
        disabled={alreadyRequested || state === "saving" || state === "saved"}
        onClick={() => void submit()}
        size="compact"
        variant="secondary"
      >
        {state === "saving"
          ? t("Saving…")
          : alreadyRequested || state === "saved"
            ? t("Request saved")
            : t("Request assistance with this landing")}
      </Button>
      <p className="mt-2 text-xs leading-5 text-ink-muted">
        {t(
          "This saves a generic request for an authorised site coordinator. It does not send a message or change a record.",
        )}
      </p>
      {state === "error" && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {t(
            "The request could not be confirmed. Try again, or ask Mvuvi directly.",
          )}
        </p>
      )}
      {(state === "saved" || alreadyRequested) && (
        <p className="mt-2 text-sm text-brand-strong" role="status">
          {t("Request saved; external contact has not been sent.")}
        </p>
      )}
    </div>
  );
}
