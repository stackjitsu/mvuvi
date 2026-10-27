import { ReviewerShell } from "@/components/reviewer-shell";
import { requireReviewer } from "@/features/reviews/require-reviewer";
import { ReviewerReportDetail } from "@/features/reviews/reviewer-report-detail";

export default async function ReviewerReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const identity = await requireReviewer();
  const { reportId } = await params;
  return (
    <ReviewerShell email={identity.email} userId={identity.userId}>
      <ReviewerReportDetail reportId={reportId} />
    </ReviewerShell>
  );
}
