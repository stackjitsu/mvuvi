import { fieldInputApi } from "@/server/application/field-inputs/runtime";
import { retiredSelfServiceResponse } from "@/server/application/retired-self-service";

export const runtime = "nodejs";

export const GET = fieldInputApi.listObservations;
export const POST = retiredSelfServiceResponse;
