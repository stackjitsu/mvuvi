"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReportForm } from "./report-form";
import { ReportDraftList } from "./report-draft-list";
import { reportDraftStore } from "./report-draft-storage";
import { subscribeToReporterAccountChanges } from "./reporter-account-changes";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { MvuviMark } from "@/components/mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { translateKnownOrFallback } from "@/features/locale/messages";
import { buttonClassName } from "@/components/ui/button";
import { useSignInHref } from "@/features/auth/use-sign-in-href";

type OfflineRoute = { draftId: string | null; creating: boolean };

export function OfflineDraftHome() {
  const { t, locale } = useReporterLocale();
  const signInHref = useSignInHref();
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
    <main className="min-h-screen bg-canvas text-ink">
      <header className="flex min-h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2 sm:px-8">
        <Link
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ocean-deep"
          href="/offline"
        >
          <MvuviMark size={28} />
          Mvuvi
        </Link>
        <LocaleSwitcher compact />
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 pb-10 pt-6 sm:px-8 sm:pt-8">
        <p className="mb-6 max-w-3xl border-b border-border pb-4 text-sm leading-6 text-ink-muted">
          {t("Offline draft workspace · server reports are not stored here.")}
        </p>

        {error ? (
          <p
            className="mb-4 rounded-xl border border-danger/25 bg-danger/5 p-4 text-sm leading-6 text-danger"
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
            className="rounded-xl border border-border bg-surface px-5 py-4 text-ink-muted"
            role="status"
          >
            {t("Checking this device for a reporter account…")}
          </p>
        ) : null}

        {!userId && !checkingReporter && !error ? (
          <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <h1 className="text-xl font-semibold text-ink sm:text-2xl">
              {t("No reporter account is available offline")}
            </h1>
            <p className="mt-2 leading-6 text-ink-muted">
              {t(
                "Sign in while connected to open this device’s drafts. Mvuvi does not store credentials or private server pages for offline use.",
              )}
            </p>
            <Link
              className={buttonClassName("secondary", "regular", "mt-4")}
              href={signInHref}
            >
              {t("Sign in when online")}
            </Link>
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
            <h1 className="mb-4 text-2xl font-semibold tracking-tight text-ocean-deep sm:text-3xl">
              {t("Offline reporting")}
            </h1>
            <p className="mb-4 max-w-2xl leading-7 text-ink-muted">
              {t(
                "Create or reopen local drafts below. Submission is only available after you reconnect and choose to submit.",
              )}
            </p>
            <Link
              className={buttonClassName("primary", "regular")}
              href="/offline?new=1"
            >
              {t("Create a local draft")}
            </Link>
            <div className="mt-8">
              <ReportDraftList offline userId={userId} />
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
