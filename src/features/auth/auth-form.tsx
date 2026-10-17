"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "./auth-client";

type FormStatus = {
  error?: string;
  success?: string;
};

function AuthFormFrame({
  title,
  description,
  children,
  status,
  onSubmit,
  submitLabel,
  busy,
}: {
  title: string;
  description: string;
  children: ReactNode;
  status: FormStatus;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  busy: boolean;
}) {
  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">
          Mvuvi reporter
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          {title}
        </h1>
        <p className="mt-2 leading-6 text-slate-600">{description}</p>
      </div>

      {children}

      {status.error ? (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {status.error}
        </p>
      ) : null}
      {status.success ? (
        <p
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          {status.success}
        </p>
      ) : null}

      <button
        className="w-full rounded-xl bg-teal-800 px-4 py-3 font-semibold text-white transition hover:bg-teal-900 focus:outline-2 focus:outline-offset-2 focus:outline-teal-800 disabled:cursor-wait disabled:opacity-60"
        disabled={busy}
        type="submit"
      >
        {busy ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}

export function RegistrationForm() {
  const [status, setStatus] = useState<FormStatus>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({});

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (!name || !email || password.length < 8 || password.length > 128) {
      setStatus({
        error:
          "Enter your name and a valid email address. Passwords must be 8–128 characters.",
      });
      return;
    }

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
          "If this email can be registered, a verification link is on its way. Open it to activate your reporter account, then sign in.",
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
      description="Create an account to keep your community reports linked to you."
      onSubmit={submit}
      status={status}
      submitLabel="Create reporter account"
      title="Join Mvuvi"
    >
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        Name
        <input
          autoComplete="name"
          className={inputClassName}
          maxLength={100}
          name="name"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        Email address
        <input
          autoComplete="email"
          className={inputClassName}
          name="email"
          required
          type="email"
        />
      </label>
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        Password
        <input
          autoComplete="new-password"
          className={inputClassName}
          maxLength={128}
          minLength={8}
          name="password"
          required
          type="password"
        />
        <span className="block font-normal text-slate-500">
          Use 8–128 characters.
        </span>
      </label>
    </AuthFormFrame>
  );
}

export function SignInForm() {
  const [status, setStatus] = useState<FormStatus>({});
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({});
    setBusy(true);

    try {
      const form = new FormData(event.currentTarget);
      const result = await authClient.signIn.email({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });

      if (result.error) {
        const isUnverified = result.error.status === 403;
        setStatus({
          error: isUnverified
            ? "Verify your email before signing in. Check your inbox for the verification link."
            : "Email or password was not accepted. Check your details and try again.",
        });
        return;
      }

      router.replace("/dashboard");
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
      description="Sign in to continue to your private reporter space."
      onSubmit={submit}
      status={status}
      submitLabel="Sign in"
      title="Welcome back"
    >
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        Email address
        <input
          autoComplete="email"
          className={inputClassName}
          name="email"
          required
          type="email"
        />
      </label>
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        Password
        <input
          autoComplete="current-password"
          className={inputClassName}
          name="password"
          required
          type="password"
        />
      </label>
    </AuthFormFrame>
  );
}

export function RequestPasswordResetForm() {
  const [status, setStatus] = useState<FormStatus>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({});
    setBusy(true);

    try {
      const form = new FormData(event.currentTarget);
      const result = await authClient.requestPasswordReset({
        email: String(form.get("email") ?? "").trim(),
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
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        Email address
        <input
          autoComplete="email"
          className={inputClassName}
          name="email"
          required
          type="email"
        />
      </label>
    </AuthFormFrame>
  );
}

export function ResetPasswordForm({ token }: { token: string | undefined }) {
  const [status, setStatus] = useState<FormStatus>({});
  const [busy, setBusy] = useState(false);
  const router = useRouter();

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

    if (
      password.length < 8 ||
      password.length > 128 ||
      password !== confirmation
    ) {
      setStatus({
        error: "Enter matching passwords between 8 and 128 characters long.",
      });
      return;
    }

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
      description="Choose a new password for your reporter account."
      onSubmit={submit}
      status={status}
      submitLabel="Save new password"
      title="Choose a new password"
    >
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        New password
        <input
          autoComplete="new-password"
          className={inputClassName}
          maxLength={128}
          minLength={8}
          name="password"
          required
          type="password"
        />
      </label>
      <label className="block space-y-2 text-sm font-medium text-slate-800">
        Confirm new password
        <input
          autoComplete="new-password"
          className={inputClassName}
          maxLength={128}
          minLength={8}
          name="confirmation"
          required
          type="password"
        />
      </label>
    </AuthFormFrame>
  );
}

const inputClassName =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-teal-800 focus:ring-2 focus:ring-teal-800/20";
