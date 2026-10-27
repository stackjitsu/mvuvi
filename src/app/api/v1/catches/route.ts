import { fieldInputApi } from "@/server/application/field-inputs/runtime";

export const runtime = "nodejs";

export const GET = fieldInputApi.listCatches;
export const POST = fieldInputApi.createCatch;
