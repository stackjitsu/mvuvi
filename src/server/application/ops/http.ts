import { isOpsConsoleAuthorized, opsConsoleToken } from "./access";
import type { OpsPipelineSnapshot } from "./pipeline";

export type OpsApiDependencies = {
  readPipeline: (limit?: number) => Promise<OpsPipelineSnapshot>;
};

export function createOpsApi({ readPipeline }: OpsApiDependencies) {
  return {
    async pipeline(request: Request): Promise<Response> {
      const expectedToken = opsConsoleToken();
      if (!expectedToken) {
        return jsonResponse(
          {
            error: {
              code: "OPS_CONSOLE_DISABLED",
              message:
                "The ops console is disabled because OPS_CONSOLE_TOKEN is not configured.",
            },
          },
          404,
        );
      }

      if (!isOpsConsoleAuthorized(request.headers, expectedToken)) {
        return jsonResponse(
          {
            error: {
              code: "OPS_CONSOLE_UNAUTHORIZED",
              message: "A valid ops console token is required.",
            },
          },
          401,
        );
      }

      const url = new URL(request.url);
      const limit = Number(url.searchParams.get("limit") ?? "");

      try {
        const snapshot = await readPipeline(
          Number.isFinite(limit) ? limit : undefined,
        );
        return jsonResponse(snapshot);
      } catch {
        return jsonResponse(
          {
            error: {
              code: "INTERNAL_ERROR",
              message: "The pipeline snapshot could not be read.",
            },
          },
          500,
        );
      }
    },
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
