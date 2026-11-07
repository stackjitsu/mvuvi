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
        className="mt-6 border border-border bg-surface p-5 text-ink-muted sm:p-6"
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
      className="mt-6 border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink-muted">
            {t("On this device")}
          </p>
          <h2
            className="mt-2 text-xl font-semibold tracking-tight text-ink"
            id="local-drafts-heading"
          >
            {t("Saved local drafts")}
          </h2>
          <p className="mt-1 text-sm leading-5 text-ink-muted">
            {t(
              "Local drafts have not been received by Mvuvi. Only this signed-in account can open them.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            className="inline-flex min-h-11 items-center rounded border border-border px-4 py-2 text-center font-semibold text-ink hover:bg-surface-muted"
            href="/offline"
          >
            {t("Open offline workspace")}
          </a>
          <DraftLink
            className="inline-flex min-h-11 items-center rounded border border-border px-4 py-2 text-center font-semibold text-ink hover:bg-surface-muted"
            href={offline ? "/offline?new=1" : "/reports/new"}
          >
            {t("Create draft")}
          </DraftLink>
        </div>
      </div>

      {error ? (
        <p className="mt-4 text-sm leading-6 text-danger" role="alert">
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
        <p className="mt-4 text-sm text-ink-muted" role="status">
          {t("Loading local drafts…")}
        </p>
      ) : drafts.length === 0 && !error ? (
        <p className="mt-4 border-t border-border pt-4 text-sm text-ink-muted">
          {t("No unsent local drafts.")}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {drafts.map((draft) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-4"
              key={draft.draftId}
            >
              <div>
                <DraftLink
                  className="font-semibold text-brand-strong underline"
                  href={hrefFor(draft.draftId)}
                >
                  {draft.description.trim() ||
                    t("Incomplete waste observation")}
                </DraftLink>
                <p className="mt-1 text-sm text-ink-muted">
                  {t("Local draft · not submitted")}
                  {draft.photoName
                    ? ` · ${draft.photoName}`
                    : t(" · photo not added")}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {t("Last saved {date}", {
                    date: formatDraftDate(draft.updatedAt, locale, t),
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <DraftLink
                  className="inline-flex min-h-11 items-center rounded bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
                  href={hrefFor(draft.draftId)}
                >
                  {t("Reopen")}
                </DraftLink>
                <button
                  className="rounded-lg px-2 py-2 text-sm font-semibold text-danger underline"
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
