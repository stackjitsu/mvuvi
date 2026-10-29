import { reviewApi } from "@/server/application/reviews/runtime";
export const runtime = "nodejs";
export async function GET(request: Request) {
  return reviewApi.list(request);
}
