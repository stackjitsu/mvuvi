import { SkeletonGroup } from "@/components/ui/loading-skeleton";

export default function ReviewLoading() {
  return (
    <div className="space-y-5">
      <SkeletonGroup rows={3} showHeader />
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonGroup rows={4} />
        <SkeletonGroup rows={4} />
      </div>
    </div>
  );
}
