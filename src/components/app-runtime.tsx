"use client";

import { useEffect, type ReactNode } from "react";
import { LocaleProvider } from "@/features/locale/locale-provider";

export function AppRuntime({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .register("/service-worker.js", { scope: "/" })
      .catch(() => undefined);
  }, []);

  return <LocaleProvider>{children}</LocaleProvider>;
}
