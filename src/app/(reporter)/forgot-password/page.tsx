import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";
import { RequestPasswordResetForm } from "@/features/auth/auth-form";

export default function ForgotPasswordPage() {
  return (
    <AuthPanel
      footer={
        <Link
          className="font-semibold text-teal-800 hover:underline"
          href="/sign-in"
        >
          Back to sign in
        </Link>
      }
    >
      <RequestPasswordResetForm />
    </AuthPanel>
  );
}
