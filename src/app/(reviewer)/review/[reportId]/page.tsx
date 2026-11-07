import { ReviewerShell } from "@/components/reviewer-shell";
import { requireReviewer } from "@/features/reviews/require-reviewer";
import { ReviewerDetail } from "@/features/reviews/reviewer-detail";
import { ReviewerForbidden } from "@/features/reviews/review-feedback";
export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const identity = await requireReviewer(`/review/${(await params).reportId}`);
  if (!identity) return <ReviewerForbidden />;
  const { reportId } = await params;
  return (
    <ReviewerShell userId={identity.userId}>
      <ReviewerDetail key={reportId} reportId={reportId} />
    </ReviewerShell>
  );
}
