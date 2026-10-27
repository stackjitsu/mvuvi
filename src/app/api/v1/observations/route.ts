import { fieldInputApi } from "@/server/application/field-inputs/runtime";

export const runtime = "nodejs";

export const GET = fieldInputApi.listObservations;
export const POST = fieldInputApi.createObservation;
