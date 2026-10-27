import { ReviewerShell } from "@/components/reviewer-shell";
import { requireReviewer } from "@/features/reviews/require-reviewer";
import { ReviewerQueue } from "@/features/reviews/reviewer-queue";

export default async function ReviewerQueuePage() {
  const identity = await requireReviewer();
  return (
    <ReviewerShell email={identity.email} userId={identity.userId}>
      <ReviewerQueue />
    </ReviewerShell>
  );
}
