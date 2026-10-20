"use client";

import { useEffect } from "react";
import { reportDraftStore } from "@/features/reports/report-draft-storage";

export function ReporterRuntime({ userId }: { userId: string }) {
  useEffect(() => {
    void reportDraftStore.rememberReporter(userId).catch(() => undefined);
  }, [userId]);

  return null;
}
