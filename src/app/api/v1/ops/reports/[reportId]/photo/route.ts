import { opsApi } from "@/server/application/ops/runtime";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ reportId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { reportId } = await context.params;
  return opsApi.photo(request, reportId);
}
