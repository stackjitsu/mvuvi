import { redirect } from "next/navigation";

// Historical drafts remain on the device; new self-report submission is retired.
export default function NewReportPage() {
  redirect("/dashboard");
}
