import { betterAuth, type BetterAuthOptions } from "better-auth";

export type AuthEmail = {
  to: string;
  subject: string;
  text: string;
};

export type AuthEmailKind = "verification" | "password-reset";

type AuthDatabase = NonNullable<BetterAuthOptions["database"]>;

type CreateAuthDependencies = {
  database: AuthDatabase;
  sendEmail: (message: AuthEmail) => Promise<void>;
  baseURL: string;
  trustedOrigins?: string[];
  secret?: string;
  production?: boolean;
  validateSchema?: boolean;
  onEmailDeliveryFailure?: (kind: AuthEmailKind) => void;
};

export function createAuth(dependencies: CreateAuthDependencies) {
  const {
    database,
    sendEmail,
    baseURL,
    secret,
    production = false,
  } = dependencies;

  const send = async (kind: AuthEmailKind, message: AuthEmail) => {
    try {
      await sendEmail(message);
    } catch (error) {
      dependencies.onEmailDeliveryFailure?.(kind);
      throw error;
    }
  };

  return betterAuth({
    appName: "Mvuvi",
    baseURL,
    trustedOrigins: [
      ...new Set([baseURL, ...(dependencies.trustedOrigins ?? [])]),
    ],
    ...(secret ? { secret } : {}),
    database,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "reporter",
          input: false,
          returned: true,
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await send("password-reset", {
          to: user.email,
          subject: "Reset your Mvuvi password",
          text: `Use this one-time link to reset your Mvuvi password: ${url}`,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }) => {
        await send("verification", {
          to: user.email,
          subject: "Verify your Mvuvi email address",
          text: `Use this one-time link to verify your Mvuvi email address: ${url}`,
        });
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: false,
      },
    },
    advanced: {
      useSecureCookies: production,
      defaultCookieAttributes: {
        httpOnly: true,
        secure: production,
        sameSite: "lax",
      },
      database: {
        validateSchema: dependencies.validateSchema ?? true,
      },
    },
  });
}
