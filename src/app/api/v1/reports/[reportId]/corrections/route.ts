import { reportApi } from "@/server/application/reports/runtime";
import {
  retiredSelfServiceResponse,
  selfServiceRetired,
} from "@/server/application/retired-self-service";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ reportId: string }> };

export async function POST(request: Request, context: RouteContext) {
  if (selfServiceRetired()) return retiredSelfServiceResponse();
  const { reportId } = await context.params;
  return reportApi.correction(request, reportId);
}
