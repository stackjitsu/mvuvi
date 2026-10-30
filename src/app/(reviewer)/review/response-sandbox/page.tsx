import { ReviewerShell } from "@/components/reviewer-shell";
import { AgencyResponseSandbox } from "@/features/reviews/agency-response-sandbox";
import { ReviewerForbidden } from "@/features/reviews/review-feedback";
import { requireReviewer } from "@/features/reviews/require-reviewer";

export default async function ResponseSandboxPage() {
  const identity = await requireReviewer();
  if (!identity) return <ReviewerForbidden />;

  return (
    <ReviewerShell userId={identity.userId}>
      <AgencyResponseSandbox />
    </ReviewerShell>
  );
}
