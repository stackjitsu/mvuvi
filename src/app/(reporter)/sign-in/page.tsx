import { AuthPanel } from "@/components/auth-panel";
import { SignInForm } from "@/features/auth/auth-form";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const { reset } = await searchParams;

  return (
    <AuthPanel footerKind="sign-in">
      <SignInForm resetComplete={reset === "complete"} />
    </AuthPanel>
  );
}
