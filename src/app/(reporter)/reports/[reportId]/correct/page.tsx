import { redirect } from "next/navigation";

export default async function RetiredCorrectionPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  redirect(`/reports/${encodeURIComponent(reportId)}`);
}
