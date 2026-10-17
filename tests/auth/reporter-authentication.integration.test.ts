import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { Client } from "pg";
import { describe, expect, it } from "vitest";
import { PrismaClient } from "../../src/generated/prisma/client";
import { prismaTransactionOptions } from "../../src/db/transaction-options";
import { createAuth, type AuthEmail } from "../../src/server/auth/config";
import { testBaseUrl, waitForEmailDelivery } from "../helpers/create-test-auth";

const runPostgresIntegration =
  process.env.RUN_POSTGRES_AUTH_INTEGRATION === "1";

describe.skipIf(!runPostgresIntegration)(
  "reporter authentication on PostgreSQL",
  () => {
    it("persists reporter registration, verification, sessions, and password recovery", async () => {
      const connectionString = process.env.DATABASE_URL_UNPOOLED;

      if (!connectionString) {
        throw new Error(
          "DATABASE_URL_UNPOOLED is required for the PostgreSQL auth integration test.",
        );
      }

      const prisma = new PrismaClient({
        transactionOptions: prismaTransactionOptions,
        adapter: new PrismaPg({
          connectionString,
          connectionTimeoutMillis: 5_000,
          max: 1,
        }),
      });
      const runId = randomUUID();
      const email = `mvuvi-postgres-auth-${runId}@example.test`;
      const name = `Mvuvi PostgreSQL auth test ${runId}`;
      const emails: AuthEmail[] = [];
      let ownedUserId: string | undefined;
      let registrationAttempted = false;
      const auth = createAuth({
        database: prismaAdapter(prisma, {
          provider: "postgresql",
          transaction: true,
        }),
        sendEmail: async (message) => {
          emails.push(message);
        },
        baseURL: testBaseUrl,
        secret: "a-test-only-secret-with-at-least-32-characters",
        validateSchema: true,
      });

      const post = (
        path: string,
        body: Record<string, unknown>,
        cookie?: string,
      ) =>
        auth.handler(
          new Request(`${testBaseUrl}/api/auth${path}`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              origin: testBaseUrl,
              referer: testBaseUrl,
              ...(cookie ? { cookie } : {}),
            },
            body: JSON.stringify(body),
          }),
        );
      const get = (path: string, cookie?: string) =>
        auth.handler(
          new Request(`${testBaseUrl}/api/auth${path}`, {
            method: "GET",
            headers: {
              origin: testBaseUrl,
              ...(cookie ? { cookie } : {}),
            },
          }),
        );

      try {
        const collisionGuard = new Client({
          connectionString,
          connectionTimeoutMillis: 5_000,
        });
        let identityAlreadyExists: boolean;
        try {
          await collisionGuard.connect();
          const existingUser = await collisionGuard.query(
            'SELECT 1 FROM "user" WHERE email = $1 LIMIT 1',
            [email],
          );
          identityAlreadyExists = existingUser.rows.length > 0;
        } finally {
          await collisionGuard.end();
        }
        if (identityAlreadyExists) {
          throw new Error(
            "Generated PostgreSQL auth test identity already exists; refusing to modify it.",
          );
        }

        registrationAttempted = true;
        const registration = await post("/sign-up/email", {
          name,
          email,
          password: "integration-test-password-48",
          role: "admin",
          isAdmin: true,
          permissions: ["review", "manage-users"],
        });
        expect(registration.status).toBe(200);
        const registrationBody = await registration.json();
        if (typeof registrationBody.user?.id === "string") {
          ownedUserId = registrationBody.user.id;
        } else {
          const createdUser = await prisma.user.findUnique({
            where: { email },
          });
          ownedUserId = createdUser?.id;
        }
        expect(ownedUserId).toEqual(expect.any(String));

        const unverifiedUser = await prisma.user.findUnique({
          where: { email },
        });
        expect(unverifiedUser).toMatchObject({
          id: ownedUserId,
          name,
          email,
          emailVerified: false,
          role: "reporter",
        });

        await waitForEmailDelivery();
        const verificationMessage = emails.find((message) =>
          message.subject.startsWith("Verify your Mvuvi"),
        );
        expect(verificationMessage).toBeDefined();
        const verificationUrl =
          verificationMessage!.text.match(/https?:\/\/\S+/)?.[0];
        expect(verificationUrl).toBeDefined();

        const verification = await auth.handler(new Request(verificationUrl!));
        expect([200, 302, 303, 307]).toContain(verification.status);
        expect(
          await prisma.user.findUnique({
            where: { email },
            select: { emailVerified: true },
          }),
        ).toEqual({ emailVerified: true });

        const signIn = await post("/sign-in/email", {
          email,
          password: "integration-test-password-48",
        });
        expect(signIn.status).toBe(200);
        const setCookie = signIn.headers.get("set-cookie");
        expect(setCookie).toMatch(/httponly/i);
        const cookie = setCookie!.split(";")[0]!;

        const sessionResponse = await get("/get-session", cookie);
        const session = await sessionResponse.json();
        expect(session.user).toMatchObject({
          id: ownedUserId,
          role: "reporter",
        });
        expect(
          await prisma.session.count({ where: { userId: ownedUserId } }),
        ).toBe(1);

        const originalCredential = await prisma.account.findFirst({
          where: { userId: ownedUserId, providerId: "credential" },
          select: { password: true },
        });
        expect(originalCredential?.password).toEqual(expect.any(String));

        const resetRequest = await post("/request-password-reset", {
          email,
          redirectTo: `${testBaseUrl}/reset-password`,
        });
        expect(resetRequest.status).toBe(200);
        await waitForEmailDelivery();

        const resetMessage = emails.find(
          (message) =>
            message.to === email &&
            message.subject.startsWith("Reset your Mvuvi"),
        );
        expect(resetMessage).toBeDefined();
        const resetLink = resetMessage!.text.match(/https?:\/\/\S+/)?.[0];
        expect(resetLink).toBeDefined();

        const resetLanding = await auth.handler(new Request(resetLink!));
        expect([302, 303, 307]).toContain(resetLanding.status);
        const resetPageUrl = resetLanding.headers.get("location");
        expect(resetPageUrl).toContain("/reset-password");
        const parsedResetPageUrl = new URL(resetPageUrl!, testBaseUrl);
        const resetToken =
          parsedResetPageUrl.searchParams.get("token") ??
          parsedResetPageUrl.pathname.split("/").filter(Boolean).at(-1);
        if (!resetToken) {
          throw new Error("The password reset email did not provide a token.");
        }

        const newPassword = "new-integration-test-password-91";
        const reset = await post("/reset-password", {
          token: resetToken,
          newPassword,
        });
        expect(reset.status).toBe(200);

        const updatedCredential = await prisma.account.findFirst({
          where: { userId: ownedUserId, providerId: "credential" },
          select: { password: true },
        });
        expect(updatedCredential?.password).toEqual(expect.any(String));
        expect(updatedCredential?.password).not.toBe(
          originalCredential?.password,
        );
        expect(updatedCredential?.password).not.toBe(newPassword);

        expect(
          await prisma.session.count({ where: { userId: ownedUserId } }),
        ).toBe(0);
        const revokedSession = await get("/get-session", cookie);
        expect(await revokedSession.json()).toBeNull();

        const oldPasswordSignIn = await post("/sign-in/email", {
          email,
          password: "integration-test-password-48",
        });
        expect(oldPasswordSignIn.status).toBeGreaterThanOrEqual(400);
        expect(oldPasswordSignIn.headers.get("set-cookie")).toBeNull();

        const newPasswordSignIn = await post("/sign-in/email", {
          email,
          password: newPassword,
        });
        expect(newPasswordSignIn.status).toBe(200);
        const newCookie = newPasswordSignIn.headers
          .get("set-cookie")!
          .split(";")[0]!;
        expect(
          await prisma.session.count({ where: { userId: ownedUserId } }),
        ).toBe(1);

        const reusedResetToken = await post("/reset-password", {
          token: resetToken,
          newPassword: "another-integration-test-password-72",
        });
        expect(reusedResetToken.status).toBeGreaterThanOrEqual(400);
        expect(
          await prisma.account.findFirst({
            where: { userId: ownedUserId, providerId: "credential" },
            select: { password: true },
          }),
        ).toEqual(updatedCredential);

        const signOut = await post("/sign-out", {}, newCookie);
        expect(signOut.status).toBe(200);
        expect(
          await prisma.session.count({ where: { userId: ownedUserId } }),
        ).toBe(0);
      } finally {
        try {
          if (!ownedUserId && registrationAttempted) {
            const createdUser = await prisma.user.findUnique({
              where: { email },
              select: { id: true, name: true },
            });
            if (createdUser?.name === name) {
              ownedUserId = createdUser.id;
            }
          }

          if (ownedUserId) {
            await prisma.$transaction([
              prisma.verification.deleteMany({
                where: { identifier: { contains: email } },
              }),
              prisma.user.deleteMany({
                where: { id: ownedUserId, email, name },
              }),
            ]);

            expect(
              await prisma.user.count({ where: { id: ownedUserId } }),
            ).toBe(0);
            expect(
              await prisma.session.count({ where: { userId: ownedUserId } }),
            ).toBe(0);
            expect(
              await prisma.account.count({ where: { userId: ownedUserId } }),
            ).toBe(0);
            expect(
              await prisma.verification.count({
                where: { identifier: { contains: email } },
              }),
            ).toBe(0);
          }
        } finally {
          await prisma.$disconnect();
        }
      }
    }, 60_000);
  },
);
