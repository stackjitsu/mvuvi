import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";
import { ResetPasswordForm } from "@/features/auth/auth-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;

  return (
    <AuthPanel
      footer={
        <Link
          className="font-semibold text-teal-800 hover:underline"
          href="/forgot-password"
        >
          Request another reset link
        </Link>
      }
    >
      {error ? (
        <p
          className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          That reset link may have expired. You can request another one below.
        </p>
      ) : null}
      <ResetPasswordForm token={token} />
    </AuthPanel>
  );
}
