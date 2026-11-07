import { SkeletonGroup } from "@/components/ui/loading-skeleton";

/** Segment-level navigation fallback while data resolves. */
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1536px] space-y-5 px-4 pb-10 pt-6 sm:px-8 sm:pt-8">
      <SkeletonGroup rows={3} showHeader />
    </div>
  );
}
