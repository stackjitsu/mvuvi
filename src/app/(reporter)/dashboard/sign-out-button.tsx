"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/features/auth/auth-client";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { translateKnownOrFallback } from "@/features/locale/messages";
import { reportDraftStore } from "@/features/reports/report-draft-storage";
import { rememberedReporterConflicts } from "@/features/reports/reporter-account-scope";
import {
  checkDraftsBeforeSignOut,
  signOutWithDraftDecision,
} from "@/features/reports/reporter-sign-out";

const ACCOUNT_CHANGED_MESSAGE =
  "Your account changed in another tab. Refresh this page before signing out; no drafts were removed.";

export function SignOutButton({ userId }: { userId: string }) {
  const { t, locale } = useReporterLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftCount, setDraftCount] = useState(0);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const router = useRouter();

  async function beginSignOut() {
    setBusy(true);
    setError(null);
    try {
      const check = await checkDraftsBeforeSignOut(userId, reportDraftStore);
      if (check.accountChanged) {
        setError(ACCOUNT_CHANGED_MESSAGE);
        return;
      }

      if (check.drafts.length > 0) {
        setDraftCount(check.drafts.length);
        setConfirmDiscard(true);
        return;
      }
    } catch {
      setError(
        "Could not check local drafts. Sign-out is paused so unsent work is not removed unexpectedly.",
      );
      return;
    } finally {
      setBusy(false);
    }

    await finishSignOut(true, false);
  }

  async function finishSignOut(discard: boolean, hadDrafts = true) {
    setBusy(true);
    setError(null);
    try {
      const rememberedReporterId = await reportDraftStore.rememberedReporter();
      if (rememberedReporterConflicts(userId, rememberedReporterId)) {
        setConfirmDiscard(false);
        setError(ACCOUNT_CHANGED_MESSAGE);
        return;
      }

      const result = await signOutWithDraftDecision({
        userId,
        choice: discard ? "discard" : "cancel",
        store: reportDraftStore,
        signOut: async () => {
          const response = await authClient.signOut();
          return !response.error;
        },
      });
      if ("accountChanged" in result && result.accountChanged) {
        setConfirmDiscard(false);
        setError(ACCOUNT_CHANGED_MESSAGE);
        return;
      }
      if (!result.signedOut) {
        setError(
          discard && hadDrafts
            ? "Your drafts were discarded, but sign-out failed. Your session is still active."
            : "Sign-out failed. Check your connection and try again.",
        );
        return;
      }
      setConfirmDiscard(false);
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setError(
        discard && hadDrafts
          ? "Your drafts may have been discarded, but sign-out could not finish. Check your connection."
          : "Sign-out failed. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="text-right">
      {error ? (
        <p className="mb-2 text-sm text-red-800" role="alert">
          {translateKnownOrFallback(
            locale,
            error,
            "Sign-out failed. Check your connection and try again.",
          )}
        </p>
      ) : null}
      <button
        className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        disabled={busy}
        onClick={beginSignOut}
        type="button"
      >
        {busy ? t("Signing out…") : t("Sign out")}
      </button>

      {confirmDiscard ? (
        <div
          aria-labelledby="discard-drafts-heading"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 text-left"
          role="dialog"
        >
          <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2
              className="text-xl font-bold text-slate-950"
              id="discard-drafts-heading"
            >
              {t("Unsent local drafts")}
            </h2>
            <p className="mt-3 leading-6 text-slate-700">
              {t(
                "You have {count} unsent draft(s) on this device. Cancel keeps your session and drafts. Confirmed discard deletes only this account’s drafts before signing out.",
                { count: draftCount },
              )}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                disabled={busy}
                onClick={() => setConfirmDiscard(false)}
                type="button"
              >
                {t("Cancel")}
              </button>
              <button
                className="rounded-xl bg-red-800 px-4 py-3 font-semibold text-white hover:bg-red-900 disabled:opacity-60"
                disabled={busy}
                onClick={() => void finishSignOut(true, true)}
                type="button"
              >
                {busy ? t("Signing out…") : t("Discard drafts and sign out")}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
