import { ReviewerShell } from "@/components/reviewer-shell";
import { ReviewerForbidden } from "@/features/reviews/review-feedback";
import { ReviewerQueue } from "@/features/reviews/reviewer-queue";
import { requireReviewer } from "@/features/reviews/require-reviewer";

export default async function ReviewQueuePage() {
  const identity = await requireReviewer();
  if (!identity) return <ReviewerForbidden />;
  return (
    <ReviewerShell userId={identity.userId}>
      <ReviewerQueue />
    </ReviewerShell>
  );
}
