import { reportApi } from "@/server/application/reports/runtime";

export const runtime = "nodejs";

export const GET = reportApi.list;
export const POST = reportApi.create;
