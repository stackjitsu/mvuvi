"use client";

import { useEffect, useState } from "react";
import { ReportForm } from "./report-form";
import { ReportDraftList } from "./report-draft-list";
import { reportDraftStore } from "./report-draft-storage";
import { subscribeToReporterAccountChanges } from "./reporter-account-changes";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { translateKnownOrFallback } from "@/features/locale/messages";

type OfflineRoute = { draftId: string | null; creating: boolean };

export function OfflineDraftHome() {
  const { t, locale } = useReporterLocale();
  const [userId, setUserId] = useState<string | null>(null);
  const [route, setRoute] = useState<OfflineRoute | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkingReporter, setCheckingReporter] = useState(true);

  useEffect(() => {
    let active = true;
    let reporterRead = 0;
    const readRoute = () => {
      const query = new URLSearchParams(window.location.search);
      setRoute({
        draftId: query.get("draftId"),
        creating: query.get("new") === "1",
      });
    };

    const syncReporter = async () => {
      const readId = ++reporterRead;
      setUserId(null);
      setError(null);
      setCheckingReporter(true);
      try {
        const rememberedId = await reportDraftStore.rememberedReporter();
        if (active && readId === reporterRead) setUserId(rememberedId);
      } catch (storageError) {
        if (active && readId === reporterRead) {
          setError(
            storageError instanceof Error
              ? storageError.message
              : "Local draft storage could not be opened.",
          );
        }
      } finally {
        if (active && readId === reporterRead) setCheckingReporter(false);
      }
    };

    readRoute();
    void syncReporter();
    const unsubscribeFromReporterChanges = subscribeToReporterAccountChanges(
      () => void syncReporter(),
    );

    window.addEventListener("popstate", readRoute);
    return () => {
      active = false;
      reporterRead += 1;
      unsubscribeFromReporterChanges();
      window.removeEventListener("popstate", readRoute);
    };
  }, []);

  const editing = Boolean(route && (route.draftId || route.creating));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <a
            className="text-xl font-bold tracking-tight text-teal-900"
            href="/offline"
          >
            Mvuvi
          </a>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              {t(
                "Offline draft workspace · server reports are not stored here.",
              )}
            </p>
            <LocaleSwitcher />
          </div>
        </header>

        {error ? (
          <p
            className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
            role="alert"
          >
            {translateKnownOrFallback(
              locale,
              error,
              "Local draft storage could not be opened.",
            )}
          </p>
        ) : null}

        {!userId && checkingReporter && !error ? (
          <p
            className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600"
            role="status"
          >
            {t("Checking this device for a reporter account…")}
          </p>
        ) : null}

        {!userId && !checkingReporter && !error ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h1 className="text-xl font-bold text-slate-950">
              {t("No reporter account is available offline")}
            </h1>
            <p className="mt-2 leading-6 text-slate-600">
              {t(
                "Sign in while connected to open this device’s drafts. Mvuvi does not store credentials or private server pages for offline use.",
              )}
            </p>
            <a
              className="mt-4 inline-block font-semibold text-teal-900 underline"
              href="/sign-in"
            >
              {t("Sign in when online")}
            </a>
          </section>
        ) : null}

        {userId && editing ? (
          <ReportForm
            backHref="/offline"
            draftId={route?.draftId ?? undefined}
            key={route?.draftId ?? "new"}
            userId={userId}
          />
        ) : null}

        {userId && !editing ? (
          <>
            <h1 className="mb-4 text-2xl font-bold text-slate-950">
              {t("Offline reporting")}
            </h1>
            <p className="mb-4 leading-6 text-slate-600">
              {t(
                "Create or reopen local drafts below. Submission is only available after you reconnect and choose to submit.",
              )}
            </p>
            <a
              className="inline-flex rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white hover:bg-teal-900"
              href="/offline?new=1"
            >
              {t("Create a local draft")}
            </a>
            <ReportDraftList offline userId={userId} />
          </>
        ) : null}
      </div>
    </main>
  );
}
