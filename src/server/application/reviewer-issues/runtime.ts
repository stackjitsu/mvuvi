import { getReviewerIdentity } from "@/server/auth/reviewer-identity";
import { createReviewerIssueApi } from "./http";

export const reviewerIssueApi = createReviewerIssueApi(getReviewerIdentity);
