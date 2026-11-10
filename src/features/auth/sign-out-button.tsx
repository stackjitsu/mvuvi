"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/auth-client";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function useSignOut() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  async function signOut() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await authClient.signOut();
      if (response.error) {
        setFailed(true);
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return { busy, failed, signOut };
}

export function SignOutButton() {
  const { t } = useReporterLocale();
  const { busy, failed, signOut } = useSignOut();

  return (
    <div className="text-right">
      {failed ? (
        <p className="mb-2 text-sm text-danger" role="alert">
          {t("Sign-out failed. Check your connection and try again.")}
        </p>
      ) : null}
      <Button
        className="w-full sm:w-auto"
        size="compact"
        variant="secondary"
        disabled={busy}
        onClick={signOut}
        type="button"
      >
        {busy ? t("Signing out…") : t("Sign out")}
      </Button>
    </div>
  );
}
