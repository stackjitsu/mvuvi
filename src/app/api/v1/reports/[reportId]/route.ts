import { reportApi } from "@/server/application/reports/runtime";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ reportId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { reportId } = await context.params;
  return reportApi.detail(request, reportId);
}
