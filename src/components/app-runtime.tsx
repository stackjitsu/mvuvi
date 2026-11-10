"use client";

import { useEffect, type ReactNode } from "react";
import { LocaleProvider } from "@/features/locale/locale-provider";
import { Toaster } from "@/components/ui/sonner";

export function AppRuntime({ children }: { children: ReactNode }) {
  useEffect(() => {
    // The offline worker only kept waste-report drafts and was removed with
    // that feature. Unregister any copy a browser installed earlier.
    if (!("serviceWorker" in navigator)) return;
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
  }, []);

  return (
    <LocaleProvider>
      {children}
      <Toaster position="bottom-right" richColors closeButton />
    </LocaleProvider>
  );
}
