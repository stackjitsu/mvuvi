import { AuthPanel } from "@/components/auth-panel";
import { RequestPasswordResetForm } from "@/features/auth/auth-form";

export default function ForgotPasswordPage() {
  return (
    <AuthPanel footerKind="forgot">
      <RequestPasswordResetForm />
    </AuthPanel>
  );
}
