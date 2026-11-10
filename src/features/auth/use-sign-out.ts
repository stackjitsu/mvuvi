"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/features/auth/auth-client";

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
