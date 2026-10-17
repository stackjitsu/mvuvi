import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/db/client";
import { createAuth } from "./config";
import { sendAuthEmail } from "./email";

if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET must be configured in production.");
}

export const auth = createAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
    transaction: true,
  }),
  sendEmail: sendAuthEmail,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  production: process.env.NODE_ENV === "production",
  onEmailDeliveryFailure: (kind) => {
    console.error(`Mvuvi ${kind} email delivery failed.`);
  },
});
