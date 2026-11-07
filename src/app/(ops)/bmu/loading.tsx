import { SkeletonGroup } from "@/components/ui/loading-skeleton";

export default function BmuLoading() {
  return (
    <div className="space-y-5">
      <SkeletonGroup rows={2} showHeader />
      <SkeletonGroup rows={4} />
    </div>
  );
}
