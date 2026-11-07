import { AuthPanel } from "@/components/auth-panel";
import { SignInForm } from "@/features/auth/auth-form";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; next?: string }>;
}) {
  const { reset, next } = await searchParams;

  return (
    <AuthPanel footerKind="sign-in">
      <SignInForm resetComplete={reset === "complete"} next={next} />
    </AuthPanel>
  );
}
