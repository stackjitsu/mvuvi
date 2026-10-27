import { fieldInputApi } from "@/server/application/field-inputs/runtime";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ observationId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { observationId } = await context.params;
  return fieldInputApi.observationPhoto(request, observationId);
}
