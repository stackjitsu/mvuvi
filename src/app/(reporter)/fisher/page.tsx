import { FisherTopBar } from "@/features/dashboard/fisher-top-bar";
import { ReporterHomeOverview } from "@/features/dashboard/reporter-home-overview";
import { requireReporter } from "@/features/auth/require-reporter";

export default async function FisherHomePage() {
  const identity = await requireReporter();
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <FisherTopBar email={identity.email} />
      <main
        className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-6 sm:px-8 lg:px-16 lg:pt-10"
        id="main-content"
      >
        <ReporterHomeOverview />
      </main>
    </div>
  );
}
