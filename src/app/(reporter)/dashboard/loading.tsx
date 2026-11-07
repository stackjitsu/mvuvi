import { SkeletonGroup } from "@/components/ui/loading-skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-5">
      <SkeletonGroup rows={2} showHeader />
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonGroup rows={3} />
        <SkeletonGroup rows={3} />
      </div>
    </div>
  );
}
