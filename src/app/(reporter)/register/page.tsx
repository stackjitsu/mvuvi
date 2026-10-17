import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";
import { RegistrationForm } from "@/features/auth/auth-form";

export default function RegisterPage() {
  return (
    <AuthPanel
      footer={
        <>
          Already registered?{" "}
          <Link
            className="font-semibold text-teal-800 hover:underline"
            href="/sign-in"
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegistrationForm />
    </AuthPanel>
  );
}
