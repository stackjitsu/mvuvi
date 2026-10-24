import { isOpsConsoleAuthorized, opsConsoleToken } from "./access";
import type { OpsPipelineSnapshot } from "./pipeline";

export type OpsPhoto = {
  bytes: Uint8Array;
  mediaType: string;
};

export type OpsApiDependencies = {
  readPipeline: (limit?: number) => Promise<OpsPipelineSnapshot>;
  readPhoto: (reportId: string) => Promise<OpsPhoto | null>;
};

export function createOpsApi({ readPipeline, readPhoto }: OpsApiDependencies) {
  return {
    async pipeline(request: Request): Promise<Response> {
      const gate = guard(request);
      if (gate) return gate;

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

    async photo(request: Request, reportId: string): Promise<Response> {
      const gate = guard(request);
      if (gate) return gate;

      try {
        const photo = await readPhoto(reportId);
        if (!photo) {
          return jsonResponse(
            {
              error: {
                code: "PHOTO_NOT_FOUND",
                message: "The stored report photo could not be read.",
              },
            },
            404,
          );
        }

        return new Response(Buffer.from(photo.bytes), {
          status: 200,
          headers: {
            "Content-Type": photo.mediaType,
            "Content-Length": String(photo.bytes.byteLength),
            "Content-Disposition": "inline",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return jsonResponse(
          {
            error: {
              code: "INTERNAL_ERROR",
              message: "The stored report photo could not be read.",
            },
          },
          500,
        );
      }
    },
  };
}

function guard(request: Request): Response | null {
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

  return null;
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
