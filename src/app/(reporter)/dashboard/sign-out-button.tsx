"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/features/auth/auth-client";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const router = useRouter();

  async function signOut() {
    setBusy(true);
    setError(false);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(true);
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="text-right">
      {error ? (
        <p className="mb-2 text-sm text-red-800" role="alert">
          Sign out failed. Check your connection and try again.
        </p>
      ) : null}
      <button
        className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        disabled={busy}
        onClick={signOut}
        type="button"
      >
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
