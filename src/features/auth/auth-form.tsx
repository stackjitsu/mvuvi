"use client";

import {
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import { useRouter } from "next/navigation";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import { signInErrorMessage } from "./sign-in-error";
import {
  validateAuthForm,
  type AuthValidationErrors,
  type AuthValidationField,
} from "./auth-validation";
import { authClient } from "./auth-client";
import { Button } from "@/components/ui/button";

type FormStatus = {
  error?: MessageKey;
  success?: MessageKey;
};

function AuthFormFrame({
  title,
  description,
  children,
  status,
  onSubmit,
  submitLabel,
  busy,
  notice,
}: {
  title: MessageKey;
  description: MessageKey;
  children: ReactNode;
  status: FormStatus;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel: MessageKey;
  busy: boolean;
  notice?: MessageKey;
}) {
  const { t } = useReporterLocale();

  return (
    <form
      className="space-y-5"
      method="post"
      noValidate
      onSubmit={onSubmit}
    >
      <div>
        <p className="text-sm font-medium text-[var(--color-ink-muted)]">
          {t("Mvuvi account")}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--color-ink)]">
          {t(title)}
        </h1>
        <p className="mt-3 max-w-md leading-7 text-[var(--color-ink-muted)]">
          {t(description)}
        </p>
      </div>

      {notice ? (
        <p
          className="border-l-4 border-[var(--color-signal)] bg-[#fff7e8] px-4 py-3 text-sm text-[#6f481d]"
          role="status"
        >
          {t(notice)}
        </p>
      ) : null}

      {children}

      {status.error ? (
        <p
          className="border-l-4 border-[var(--color-danger)] bg-[#fff1f1] px-4 py-3 text-sm text-[#7f2828]"
          role="alert"
        >
          {t(status.error)}
        </p>
      ) : null}
      {status.success ? (
        <p
          className="border-l-4 border-[var(--color-brand)] bg-[var(--color-brand-soft)] px-4 py-3 text-sm text-[var(--color-brand-strong)]"
          role="status"
        >
          {t(status.success)}
        </p>
      ) : null}

      <Button
        className="w-full disabled:cursor-wait"
        disabled={busy}
        type="submit"
      >
        {busy ? t("Please wait…") : t(submitLabel)}
      </Button>
    </form>
  );
}

export function RegistrationForm() {
  const [status, setStatus] = useState<FormStatus>({});
  const [fieldErrors, setFieldErrors] = useState<AuthValidationErrors>({});
  const [busy, setBusy] = useState(false);
  const { t } = useReporterLocale();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({});

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const errors = validateAuthForm("register", { name, email, password });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
        callbackURL: "/verify-email",
      });

      if (result.error) {
        setStatus({
          error:
            "We could not create the account. Check your details and try again.",
        });
        return;
      }

      setStatus({
        success:
          "If this email can be registered, a verification link is on its way. Open it to activate your Mvuvi account, then sign in. BMU or environmental staff access is assigned separately.",
      });
    } catch {
      setStatus({
        error:
          "We could not create the account. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFormFrame
      busy={busy}
      description="Create your personal Mvuvi account. BMU and environmental staff access must be assigned separately."
      onSubmit={submit}
      status={status}
      submitLabel="Create Mvuvi account"
      title="Join Mvuvi"
    >
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="register-name"
      >
        {t("Name")}
        <input
          aria-describedby={
            fieldErrors.name ? "register-name-error" : undefined
          }
          aria-invalid={Boolean(fieldErrors.name)}
          autoComplete="name"
          className={inputClassName}
          id="register-name"
          maxLength={100}
          name="name"
          onChange={() => clearAuthFieldError(setFieldErrors, "name")}
          required
        />
        <AuthFieldError error={fieldErrors.name} id="register-name-error" />
      </label>
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="register-email"
      >
        {t("Email address")}
        <input
          aria-describedby={
            fieldErrors.email ? "register-email-error" : undefined
          }
          aria-invalid={Boolean(fieldErrors.email)}
          autoComplete="email"
          className={inputClassName}
          id="register-email"
          name="email"
          onChange={() => clearAuthFieldError(setFieldErrors, "email")}
          required
          type="email"
        />
        <AuthFieldError error={fieldErrors.email} id="register-email-error" />
      </label>
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="register-password"
      >
        {t("Password")}
        <input
          aria-describedby={`register-password-help${fieldErrors.password ? " register-password-error" : ""}`}
          aria-invalid={Boolean(fieldErrors.password)}
          autoComplete="new-password"
          className={inputClassName}
          id="register-password"
          maxLength={128}
          minLength={8}
          name="password"
          onChange={() => clearAuthFieldError(setFieldErrors, "password")}
          required
          type="password"
        />
        <span
          className="block font-normal text-ink-muted"
          id="register-password-help"
        >
          {t("Use 8–128 characters.")}
        </span>
        <AuthFieldError
          error={fieldErrors.password}
          id="register-password-error"
        />
      </label>
    </AuthFormFrame>
  );
}

export function SignInForm({
  resetComplete = false,
  next,
}: {
  resetComplete?: boolean;
  next?: string;
}) {
  const [status, setStatus] = useState<FormStatus>({});
  const [fieldErrors, setFieldErrors] = useState<AuthValidationErrors>({});
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { t } = useReporterLocale();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({});

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const errors = validateAuthForm("sign-in", { email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);

    try {
      const result = await authClient.signIn.email({
        email,
        password,
      });

      if (result.error) {
        setStatus({
          error: signInErrorMessage(result.error.code),
        });
        return;
      }

      const session = await authClient.getSession();
      const user = session.data?.user;
      const reviewer =
        user?.emailVerified === true &&
        "role" in user &&
        user.role === "reviewer";
      const safeNext =
        next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
      router.replace(safeNext ?? (reviewer ? "/review" : "/dashboard"));
      router.refresh();
    } catch {
      setStatus({
        error: "We could not sign you in. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFormFrame
      busy={busy}
      description="Sign in to open your fishing, BMU or coastal-waste workspace."
      onSubmit={submit}
      status={status}
      notice={
        resetComplete
          ? "Your password has been changed. Sign in with your new password."
          : undefined
      }
      submitLabel="Sign in"
      title="Welcome back"
    >
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="sign-in-email"
      >
        {t("Email address")}
        <input
          aria-describedby={
            fieldErrors.email ? "sign-in-email-error" : undefined
          }
          aria-invalid={Boolean(fieldErrors.email)}
          autoComplete="email"
          className={inputClassName}
          id="sign-in-email"
          name="email"
          onChange={() => clearAuthFieldError(setFieldErrors, "email")}
          required
          type="email"
        />
        <AuthFieldError error={fieldErrors.email} id="sign-in-email-error" />
      </label>
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="sign-in-password"
      >
        {t("Password")}
        <input
          aria-describedby={
            fieldErrors.password ? "sign-in-password-error" : undefined
          }
          aria-invalid={Boolean(fieldErrors.password)}
          autoComplete="current-password"
          className={inputClassName}
          id="sign-in-password"
          name="password"
          onChange={() => clearAuthFieldError(setFieldErrors, "password")}
          required
          type="password"
        />
        <AuthFieldError
          error={fieldErrors.password}
          id="sign-in-password-error"
        />
      </label>
    </AuthFormFrame>
  );
}

export function RequestPasswordResetForm() {
  const [status, setStatus] = useState<FormStatus>({});
  const [fieldErrors, setFieldErrors] = useState<AuthValidationErrors>({});
  const [busy, setBusy] = useState(false);
  const { t } = useReporterLocale();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({});

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const errors = validateAuthForm("request-reset", { email });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);

    try {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (result.error) {
        setStatus({
          error: "We could not process that request. Please try again.",
        });
        return;
      }

      setStatus({
        success:
          "If an account matches that address, a password-reset link has been sent.",
      });
    } catch {
      setStatus({
        error:
          "We could not process that request. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFormFrame
      busy={busy}
      description="We’ll send a one-time password-reset link if an account matches your email."
      onSubmit={submit}
      status={status}
      submitLabel="Send reset link"
      title="Reset your password"
    >
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="reset-request-email"
      >
        {t("Email address")}
        <input
          aria-describedby={
            fieldErrors.email ? "reset-request-email-error" : undefined
          }
          aria-invalid={Boolean(fieldErrors.email)}
          autoComplete="email"
          className={inputClassName}
          id="reset-request-email"
          name="email"
          onChange={() => clearAuthFieldError(setFieldErrors, "email")}
          required
          type="email"
        />
        <AuthFieldError
          error={fieldErrors.email}
          id="reset-request-email-error"
        />
      </label>
    </AuthFormFrame>
  );
}

export function ResetPasswordForm({
  token,
  linkExpired = false,
}: {
  token: string | undefined;
  linkExpired?: boolean;
}) {
  const [status, setStatus] = useState<FormStatus>({});
  const [fieldErrors, setFieldErrors] = useState<AuthValidationErrors>({});
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { t } = useReporterLocale();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({});

    if (!token) {
      setStatus({
        error: "This reset link is missing or invalid. Request a new one.",
      });
      return;
    }

    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmation = String(form.get("confirmation") ?? "");
    const errors = validateAuthForm("reset-password", {
      password,
      confirmation,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      const result = await authClient.resetPassword({
        newPassword: password,
        token,
      });

      if (result.error) {
        setStatus({
          error: "This reset link is invalid or expired. Request a new one.",
        });
        return;
      }

      router.replace("/sign-in?reset=complete");
    } catch {
      setStatus({
        error:
          "We could not change the password. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFormFrame
      busy={busy}
      description="Choose a new password for your Mvuvi account."
      onSubmit={submit}
      status={status}
      notice={
        linkExpired
          ? "That reset link may have expired. You can request another one below."
          : undefined
      }
      submitLabel="Save new password"
      title="Choose a new password"
    >
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="reset-password"
      >
        {t("New password")}
        <input
          aria-describedby={
            fieldErrors.password ? "reset-password-error" : undefined
          }
          aria-invalid={Boolean(fieldErrors.password)}
          autoComplete="new-password"
          className={inputClassName}
          id="reset-password"
          maxLength={128}
          minLength={8}
          name="password"
          onChange={() => clearAuthFieldError(setFieldErrors, "password")}
          required
          type="password"
        />
        <AuthFieldError
          error={fieldErrors.password}
          id="reset-password-error"
        />
      </label>
      <label
        className="block space-y-2 text-sm font-medium text-ink"
        htmlFor="reset-password-confirmation"
      >
        {t("Confirm new password")}
        <input
          aria-describedby={
            fieldErrors.confirmation
              ? "reset-password-confirmation-error"
              : undefined
          }
          aria-invalid={Boolean(fieldErrors.confirmation)}
          autoComplete="new-password"
          className={inputClassName}
          id="reset-password-confirmation"
          maxLength={128}
          minLength={8}
          name="confirmation"
          onChange={() => clearAuthFieldError(setFieldErrors, "confirmation")}
          required
          type="password"
        />
        <AuthFieldError
          error={fieldErrors.confirmation}
          id="reset-password-confirmation-error"
        />
      </label>
    </AuthFormFrame>
  );
}

export function EmailVerificationInstructions() {
  const { t } = useReporterLocale();

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-strong">
        {t("Check your inbox")}
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">
        {t("Verify your email")}
      </h1>
      <p className="leading-7 text-ink-muted">
        {t(
          "Open the one-time link sent to your email address. Once verified, come back here to sign in to Mvuvi.",
        )}
      </p>
    </div>
  );
}

function AuthFieldError({
  error,
  id,
}: {
  error: MessageKey | undefined;
  id: string;
}) {
  const { t } = useReporterLocale();
  return error ? (
    <span className="block font-normal text-danger" id={id} role="alert">
      {t(error)}
    </span>
  ) : null;
}

function clearAuthFieldError(
  setFieldErrors: Dispatch<SetStateAction<AuthValidationErrors>>,
  field: AuthValidationField,
) {
  setFieldErrors((current) => {
    if (!current[field]) return current;
    const next = { ...current };
    delete next[field];
    return next;
  });
}

const inputClassName =
  "min-h-12 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-base text-[var(--color-ink)] outline-none transition-colors placeholder:text-ink-muted focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/20";
