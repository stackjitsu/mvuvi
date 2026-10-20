"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { reportDraftStore } from "./report-draft-storage";
import { subscribeToReporterAccountChanges } from "./reporter-account-changes";
import {
  reporterAccountMatches,
  type ReporterAccountScopeStatus,
} from "./reporter-account-scope";

type ScopeState = {
  userId: string | null;
  status: ReporterAccountScopeStatus;
};

export function useReporterAccountScope(
  userId: string | null,
  {
    onAccountChange,
    onAccountMismatch,
  }: {
    onAccountChange?: () => void;
    onAccountMismatch?: () => void;
  } = {},
): {
  status: ReporterAccountScopeStatus;
  isCurrentAccount: () => boolean;
} {
  const initialStatus = userId === null ? "ready" : "checking";
  const [scope, setScope] = useState<ScopeState>({
    userId,
    status: initialStatus,
  });
  const scopeRef = useRef<ScopeState>({ userId, status: initialStatus });

  const isCurrentAccount = useCallback(
    () =>
      userId !== null &&
      scopeRef.current.userId === userId &&
      scopeRef.current.status === "ready",
    [userId],
  );

  useEffect(() => {
    if (!userId) return;

    let active = true;
    let verification = 0;

    const verifyRememberedAccount = async () => {
      const currentVerification = ++verification;
      try {
        const rememberedReporterId =
          await reportDraftStore.rememberedReporter();
        if (!active || currentVerification !== verification) return;

        const status = reporterAccountMatches(userId, rememberedReporterId)
          ? "ready"
          : "changed";
        const nextScope = { userId, status } satisfies ScopeState;
        scopeRef.current = nextScope;
        setScope(nextScope);
        if (status === "changed") {
          onAccountMismatch?.();
        }
      } catch {
        if (!active || currentVerification !== verification) return;

        const nextScope: ScopeState = { userId, status: "changed" };
        scopeRef.current = nextScope;
        setScope(nextScope);
        onAccountMismatch?.();
      }
    };

    const checkAccount = () => {
      const nextScope: ScopeState = { userId, status: "checking" };
      scopeRef.current = nextScope;
      setScope(nextScope);
      onAccountChange?.();
      void verifyRememberedAccount();
    };

    const unsubscribe = subscribeToReporterAccountChanges(checkAccount);
    checkAccount();

    return () => {
      active = false;
      verification += 1;
      unsubscribe();
    };
  }, [onAccountChange, onAccountMismatch, userId]);

  return {
    status: scope.userId === userId ? scope.status : "checking",
    isCurrentAccount,
  };
}
