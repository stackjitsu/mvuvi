import { memoryAdapter, type MemoryDB } from "better-auth/adapters/memory";
import {
  createAuth,
  type AuthEmail,
  type AuthEmailKind,
} from "../../src/server/auth/config";
import { createAuthRouteHandlers } from "../../src/app/api/auth/route-handlers";

export const testBaseUrl = "http://localhost:3000";

export function createTestAuth(
  production = false,
  options: {
    sendEmail?: (message: AuthEmail) => Promise<void>;
    onEmailDeliveryFailure?: (kind: AuthEmailKind) => void;
    trustedOrigins?: string[];
  } = {},
) {
  const database: MemoryDB = {
    user: [],
    session: [],
    account: [],
    verification: [],
  };
  const emails: AuthEmail[] = [];

  const auth = createAuth({
    database: memoryAdapter(database),
    sendEmail:
      options.sendEmail ??
      (async (message) => {
        emails.push(message);
      }),
    baseURL: testBaseUrl,
    trustedOrigins: options.trustedOrigins,
    secret: "a-test-only-secret-with-at-least-32-characters",
    production,
    validateSchema: false,
    onEmailDeliveryFailure: options.onEmailDeliveryFailure,
  });

  return { auth, database, emails };
}

export async function sendJson(
  auth: ReturnType<typeof createTestAuth>["auth"],
  path: string,
  body: Record<string, unknown>,
  cookie?: string,
  origin = testBaseUrl,
) {
  return createAuthRouteHandlers(auth).POST(
    new Request(`${testBaseUrl}/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin,
        referer: origin,
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
    }),
  );
}

export async function sendGet(
  auth: ReturnType<typeof createTestAuth>["auth"],
  path: string,
  cookie?: string,
) {
  return createAuthRouteHandlers(auth).GET(
    new Request(`${testBaseUrl}/api/auth${path}`, {
      method: "GET",
      headers: {
        origin: testBaseUrl,
        ...(cookie ? { cookie } : {}),
      },
    }),
  );
}

export async function verifyEmail(
  auth: ReturnType<typeof createTestAuth>["auth"],
  emailUrl: string,
) {
  return createAuthRouteHandlers(auth).GET(new Request(emailUrl));
}

export async function waitForEmailDelivery() {
  await new Promise<void>((resolve) => setImmediate(resolve));
}

export function sessionCookie(response: Response) {
  const setCookie = response.headers.get("set-cookie");

  if (!setCookie) {
    throw new Error("The successful sign-in response did not set a cookie.");
  }

  return setCookie.split(";")[0]!;
}
