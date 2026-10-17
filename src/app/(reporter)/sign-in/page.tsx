import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";
import { SignInForm } from "@/features/auth/auth-form";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const { reset } = await searchParams;

  return (
    <AuthPanel
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            New to Mvuvi?{" "}
            <Link
              className="font-semibold text-teal-800 hover:underline"
              href="/register"
            >
              Create an account
            </Link>
          </span>
          <Link
            className="font-semibold text-teal-800 hover:underline"
            href="/forgot-password"
          >
            Forgot password?
          </Link>
        </div>
      }
    >
      {reset === "complete" ? (
        <p
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          Your password has been changed. Sign in with your new password.
        </p>
      ) : null}
      <SignInForm />
    </AuthPanel>
  );
}
