"use client";

import { usePathname } from "next/navigation";

/**
 * Builds a sign-in link that remembers where the user was heading back to.
 * Used by 401/session-expired recovery CTAs so signed-in users return to the
 * same screen after re-authenticating — no manual navigation for the users.
 */
export function useSignInHref(): string {
  const pathname = usePathname() ?? "/dashboard";
  return `/sign-in?next=${encodeURIComponent(pathname)}`;
}
