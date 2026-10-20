import { AuthPanel } from "@/components/auth-panel";
import { RegistrationForm } from "@/features/auth/auth-form";

export default function RegisterPage() {
  return (
    <AuthPanel footerKind="register">
      <RegistrationForm />
    </AuthPanel>
  );
}
