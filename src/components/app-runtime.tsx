"use client";

import { useEffect, type ReactNode } from "react";
import { LocaleProvider } from "@/features/locale/locale-provider";

export function AppRuntime({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(
            registrations
              .filter(
                (registration) =>
                  registration.scope === `${window.location.origin}/`,
              )
              .map((registration) => registration.unregister()),
          ),
        )
        .catch(() => undefined);
      return;
    }
    void navigator.serviceWorker
      .register("/service-worker.js", { scope: "/" })
      .catch(() => undefined);
  }, []);

  return <LocaleProvider>{children}</LocaleProvider>;
}
