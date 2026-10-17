import { toNextJsHandler } from "better-auth/next-js";

type AuthHandler = Parameters<typeof toNextJsHandler>[0];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function normalizeSignupResponse(response: Response) {
  const body: unknown = await response
    .clone()
    .json()
    .catch(() => undefined);

  if (!isRecord(body) || !isRecord(body.user)) {
    return response;
  }

  const user = { ...body.user };
  delete user.image;

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");

  return new Response(JSON.stringify({ ...body, user }), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function createAuthRouteHandlers(auth: AuthHandler) {
  const handlers = toNextJsHandler(auth);

  return {
    ...handlers,
    POST: async (request: Request) => {
      const response = await handlers.POST(request);
      const pathname = new URL(request.url).pathname;

      return pathname.endsWith("/api/auth/sign-up/email")
        ? normalizeSignupResponse(response)
        : response;
    },
  };
}
