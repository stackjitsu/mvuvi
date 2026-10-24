import { createHash, timingSafeEqual } from "node:crypto";

/**
 * The ops console is a local development view of the classification pipeline.
 * It is gated by a shared token from the environment instead of a product role,
 * so it never grants reporter, reviewer, or admin capabilities and never
 * touches the Slice 2 reviewer surface.
 */
export const OPS_CONSOLE_TOKEN_HEADER = "x-ops-console-token";

export function opsConsoleToken(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const token = env.OPS_CONSOLE_TOKEN?.trim();
  return token && token.length > 0 ? token : null;
}

export function readOpsConsoleToken(headers: Headers): string | null {
  const header = headers.get(OPS_CONSOLE_TOKEN_HEADER)?.trim();
  if (header) return header;

  const authorization = headers.get("authorization")?.trim() ?? "";
  if (authorization.toLowerCase().startsWith("bearer ")) {
    const value = authorization.slice("bearer ".length).trim();
    return value.length > 0 ? value : null;
  }

  return null;
}

export function isOpsConsoleAuthorized(
  headers: Headers,
  expectedToken: string,
): boolean {
  const provided = readOpsConsoleToken(headers);
  if (!provided) return false;
  return constantTimeEquals(provided, expectedToken);
}

function constantTimeEquals(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left).digest();
  const rightDigest = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}
