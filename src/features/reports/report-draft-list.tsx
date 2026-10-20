"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { reportDraftStore, type ReportDraft } from "./report-draft-storage";
import { useReporterAccountScope } from "./use-reporter-account-scope";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { translateKnownOrFallback } from "@/features/locale/messages";

export function ReportDraftList({
  userId,
  offline = false,
}: {
  userId: string;
  offline?: boolean;
}) {
  const { t, locale } = useReporterLocale();
  const [draftState, setDraftState] = useState<{
    userId: string;
    drafts: ReportDraft[];
  }>({ userId, drafts: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadVersion = useRef(0);
  const clearDrafts = useCallback(() => {
    loadVersion.current += 1;
    setDraftState({ userId, drafts: [] });
    setLoading(true);
    setError(null);
  }, [userId]);
  const { status: accountStatus, isCurrentAccount } = useReporterAccountScope(
    userId,
    {
      onAccountChange: clearDrafts,
    },
  );
  const drafts = draftState.userId === userId ? draftState.drafts : [];

  const reload = useCallback(async () => {
    if (!isCurrentAccount()) return;
    const currentLoad = ++loadVersion.current;
    setLoading(true);
    setError(null);
    setDraftState({ userId, drafts: [] });
    try {
      const result = await reportDraftStore.list(userId);
      if (currentLoad === loadVersion.current && isCurrentAccount()) {
        setDraftState({ userId, drafts: result });
      }
    } catch (loadError) {
      if (currentLoad === loadVersion.current && isCurrentAccount()) {
        setError(
          loadError instanceof Error
            ? translateKnownOrFallback(
                locale,
                loadError.message,
                "Saved drafts could not be loaded on this device.",
              )
            : t("Saved drafts could not be loaded on this device."),
        );
      }
    } finally {
      if (currentLoad === loadVersion.current) setLoading(false);
    }
  }, [isCurrentAccount, locale, t, userId]);

  useEffect(() => {
    if (accountStatus !== "ready") return;
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [accountStatus, reload]);

  async function removeDraft(draftId: string) {
    if (!isCurrentAccount()) return;
    setError(null);
    try {
      await reportDraftStore.delete(userId, draftId);
      if (isCurrentAccount()) {
        setDraftState((current) => ({
          userId,
          drafts: current.drafts.filter((draft) => draft.draftId !== draftId),
        }));
      }
    } catch (deleteError) {
      if (isCurrentAccount()) {
        setError(
          deleteError instanceof Error
            ? translateKnownOrFallback(
                locale,
                deleteError.message,
                "This draft could not be deleted from this device.",
              )
            : t("This draft could not be deleted from this device."),
        );
      }
    }
  }

  const hrefFor = (draftId: string) =>
    offline
      ? `/offline?draftId=${encodeURIComponent(draftId)}`
      : `/reports/new?draftId=${encodeURIComponent(draftId)}`;

  if (accountStatus !== "ready") {
    return (
      <section
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 text-slate-600 shadow-sm sm:p-6"
        role="status"
      >
        {accountStatus === "checking" ? (
          <p>{t("Checking whether this account is still active…")}</p>
        ) : (
          <p>
            {t(
              "This account changed in another tab. Reload this page or sign in again to continue.",
            )}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="local-drafts-heading"
      className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">
            {t("On this device")}
          </p>
          <h2
            className="mt-1 text-xl font-bold tracking-tight text-slate-950"
            id="local-drafts-heading"
          >
            {t("Saved local drafts")}
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-600">
            {t(
              "Local drafts have not been received by Mvuvi. Only this signed-in account can open them.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            className="rounded-xl border border-slate-300 px-4 py-2 text-center font-semibold text-slate-800 hover:bg-slate-50"
            href="/offline"
          >
            {t("Open offline workspace")}
          </a>
          <DraftLink
            className="rounded-xl border border-teal-800 px-4 py-2 text-center font-semibold text-teal-900 hover:bg-teal-50"
            href={offline ? "/offline?new=1" : "/reports/new"}
          >
            {t("Create draft")}
          </DraftLink>
        </div>
      </div>

      {error ? (
        <p className="mt-4 text-sm leading-6 text-red-800" role="alert">
          {error}{" "}
          <button
            className="font-semibold underline"
            onClick={reload}
            type="button"
          >
            {t("Try again")}
          </button>
        </p>
      ) : null}

      {loading ? (
        <p className="mt-4 text-sm text-slate-600" role="status">
          {t("Loading local drafts…")}
        </p>
      ) : drafts.length === 0 && !error ? (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          {t("No unsent local drafts.")}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {drafts.map((draft) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
              key={draft.draftId}
            >
              <div>
                <DraftLink
                  className="font-semibold text-teal-900 underline"
                  href={hrefFor(draft.draftId)}
                >
                  {draft.description.trim() ||
                    t("Incomplete waste observation")}
                </DraftLink>
                <p className="mt-1 text-sm text-slate-600">
                  {t("Local draft · not submitted")}
                  {draft.photoName
                    ? ` · ${draft.photoName}`
                    : t(" · photo not added")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t("Last saved {date}", {
                    date: formatDraftDate(draft.updatedAt, locale, t),
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <DraftLink
                  className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900"
                  href={hrefFor(draft.draftId)}
                >
                  {t("Reopen")}
                </DraftLink>
                <button
                  className="rounded-lg px-2 py-2 text-sm font-semibold text-red-800 underline"
                  onClick={() => void removeDraft(draft.draftId)}
                  type="button"
                >
                  {t("Delete")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DraftLink({
  children,
  className,
  href,
}: {
  children: ReactNode;
  className: string;
  href: string;
}) {
  return (
    <a className={className} href={href}>
      {children}
    </a>
  );
}

function formatDraftDate(
  value: string,
  locale: "en" | "sw",
  t: (message: "recently") => string,
): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? t("recently")
    : new Intl.DateTimeFormat(locale === "sw" ? "sw-KE" : "en-KE", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}
