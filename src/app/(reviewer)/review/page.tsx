import { ReviewerShell } from "@/components/reviewer-shell";
import { requireReviewer } from "@/features/reviews/require-reviewer";
import { ReviewerDashboard } from "@/features/reviews/reviewer-dashboard";
import { ReviewerForbidden } from "@/features/reviews/review-feedback";
export default async function ReviewPage() {
  const identity = await requireReviewer();
  if (!identity) return <ReviewerForbidden />;
  return (
    <ReviewerShell userId={identity.userId}>
      <ReviewerDashboard />
    </ReviewerShell>
  );
}
