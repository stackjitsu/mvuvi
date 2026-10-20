import { AuthPanel } from "@/components/auth-panel";
import { ResetPasswordForm } from "@/features/auth/auth-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;

  return (
    <AuthPanel footerKind="reset">
      <ResetPasswordForm token={token} linkExpired={Boolean(error)} />
    </AuthPanel>
  );
}
