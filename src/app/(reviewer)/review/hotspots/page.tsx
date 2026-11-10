import { HqTopBar } from "@/features/reviews/hq-top-bar";
import { requireReviewer } from "@/features/reviews/require-reviewer";
import { ReviewerForbidden } from "@/features/reviews/review-feedback";
import { ReviewerIssueMap } from "@/features/reviews/reviewer-issue-map";

export default async function ReviewIssueMapPage() {
  const identity = await requireReviewer();
  if (!identity) return <ReviewerForbidden />;
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <HqTopBar email={identity.email} />
      <main
        className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-6 sm:px-8 lg:px-16 lg:pt-10"
        id="main-content"
      >
        <ReviewerIssueMap />
      </main>
    </div>
  );
}
