import { AuthPanel } from "@/components/auth-panel";
import { EmailVerificationInstructions } from "@/features/auth/auth-form";

export default function VerifyEmailPage() {
  return (
    <AuthPanel footerKind="verify">
      <EmailVerificationInstructions />
    </AuthPanel>
  );
}
