import { reviewApi } from "@/server/application/reviews/runtime";
export const runtime = "nodejs";
type Context = { params: Promise<{ reportId: string }> };
export async function GET(request: Request, context: Context) {
  return reviewApi.photo(request, (await context.params).reportId);
}
