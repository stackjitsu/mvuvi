import { ReviewerShell } from "@/components/reviewer-shell";
import { requireReviewer } from "@/features/reviews/require-reviewer";
import { ReviewerIssueMap } from "@/features/reviews/reviewer-issue-map";

export default async function ReviewerIssueMapPage() {
  const identity = await requireReviewer();
  return (
    <ReviewerShell email={identity.email} userId={identity.userId}>
      <ReviewerIssueMap />
    </ReviewerShell>
  );
}
