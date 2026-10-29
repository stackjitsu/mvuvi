import { reviewApi } from "@/server/application/reviews/runtime";

export const runtime = "nodejs";

// Do not resolve params, parse the body, or probe persistence on this retired API.
// The shared handler authenticates an exact verified reviewer before returning 410.
export async function POST(request: Request) {
  return reviewApi.retired(request);
}
