import { reviewApi } from "@/server/application/reviews/runtime";
export const runtime = "nodejs";
type Context = { params: Promise<{ reportId: string }> };
export async function GET(request: Request, context: Context) {
  return reviewApi.history(request, (await context.params).reportId);
}
export async function POST(request: Request, context: Context) {
  return reviewApi.append(request, (await context.params).reportId);
}
