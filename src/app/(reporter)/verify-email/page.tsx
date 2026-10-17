import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";

export default function VerifyEmailPage() {
  return (
    <AuthPanel
      footer={
        <Link
          className="font-semibold text-teal-800 hover:underline"
          href="/sign-in"
        >
          Continue to sign in
        </Link>
      }
    >
      <div className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">
          Check your inbox
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
          Verify your email
        </h1>
        <p className="leading-7 text-slate-600">
          Open the one-time link sent to your email address. Once verified, come
          back here to sign in to your reporter account.
        </p>
      </div>
    </AuthPanel>
  );
}
