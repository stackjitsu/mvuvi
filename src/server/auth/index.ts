import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/db/client";
import { createAuth } from "./config";
import { sendAuthEmail } from "./email";

if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET must be configured in production.");
}

function readAdditionalTrustedOrigins(): string[] {
  return (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0)
    .map((origin) => {
      let parsed: URL;
      try {
        parsed = new URL(origin);
      } catch {
        throw new Error(
          "BETTER_AUTH_TRUSTED_ORIGINS must contain exact HTTP(S) origins.",
        );
      }
      if (
        (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
        parsed.origin !== origin ||
        parsed.username !== "" ||
        parsed.password !== ""
      ) {
        throw new Error(
          "BETTER_AUTH_TRUSTED_ORIGINS must contain exact HTTP(S) origins without paths or credentials.",
        );
      }
      return origin;
    });
}

export const auth = createAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
    transaction: true,
  }),
  sendEmail: sendAuthEmail,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  trustedOrigins: readAdditionalTrustedOrigins(),
  secret: process.env.BETTER_AUTH_SECRET,
  production: process.env.NODE_ENV === "production",
  onEmailDeliveryFailure: (kind) => {
    console.error(`Mvuvi ${kind} email delivery failed.`);
  },
});
