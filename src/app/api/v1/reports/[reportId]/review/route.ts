import { reviewApi } from "@/server/application/reviews/runtime";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
) {
  return reviewApi.reporterSummary(request, (await context.params).reportId);
}
