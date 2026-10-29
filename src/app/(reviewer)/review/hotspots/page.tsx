import { ReviewerShell } from "@/components/reviewer-shell";
import { requireReviewer } from "@/features/reviews/require-reviewer";
import { ReviewerForbidden } from "@/features/reviews/review-feedback";
import { ReviewerIssueMap } from "@/features/reviews/reviewer-issue-map";

export default async function ReviewIssueMapPage() {
  const identity = await requireReviewer();
  if (!identity) return <ReviewerForbidden />;
  return (
    <ReviewerShell userId={identity.userId}>
      <ReviewerIssueMap />
    </ReviewerShell>
  );
}
