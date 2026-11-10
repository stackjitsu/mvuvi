import { redirect } from "next/navigation";

// The reviewer dashboard only previewed the waste-report queue, which was
// removed. The issue map (field observations and marine weather) remains.
export default function ReviewPage() {
  redirect("/review/hotspots");
}
