import { Suspense } from "react";
import { OfflineDraftHome } from "@/features/reports/offline-draft-home";

export const dynamic = "force-static";

export default function OfflinePage() {
  // useSearchParams needs a Suspense boundary on a statically rendered page.
  return (
    <Suspense fallback={null}>
      <OfflineDraftHome />
    </Suspense>
  );
}
