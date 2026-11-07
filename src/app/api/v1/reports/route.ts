import { reportApi } from "@/server/application/reports/runtime";
import { retiredSelfServiceResponse } from "@/server/application/retired-self-service";

export const runtime = "nodejs";

export const GET = reportApi.list;
export const POST = retiredSelfServiceResponse;
