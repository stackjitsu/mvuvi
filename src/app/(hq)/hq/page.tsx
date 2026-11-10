import { HqTopBar } from "@/features/hq/hq-top-bar";
import { requireReviewer } from "@/features/hq/require-reviewer";
import { ReviewerForbidden } from "@/features/hq/review-feedback";
import { ReviewerIssueMap } from "@/features/hq/reviewer-issue-map";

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
