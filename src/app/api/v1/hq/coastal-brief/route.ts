import { getReviewerIdentity } from "@/server/auth/reviewer-identity";
import { createReviewerCoastalBriefApi } from "@/server/application/coastal-brief/reviewer-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const api = createReviewerCoastalBriefApi(getReviewerIdentity);

export const GET = api.get;
