import { redirect } from "next/navigation";

export default async function LegacyReviewerReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  redirect(`/review/${encodeURIComponent(reportId)}`);
}
