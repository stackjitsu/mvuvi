import { describe, expect, it } from "vitest";
import {
  createTestAuth,
  sendGet,
  sendJson,
  sessionCookie,
  verifyEmail,
  waitForEmailDelivery,
} from "../helpers/create-test-auth";

const account = {
  name: "Amina M",
  email: "amina@example.test",
  password: "coastal-password-48",
};

function emailToken(url: string) {
  const parsedUrl = new URL(url);
  const token =
    parsedUrl.searchParams.get("token") ??
    parsedUrl.pathname.split("/").filter(Boolean).at(-1);

  if (!token) {
    throw new Error(`No token was included in the test email URL: ${url}`);
  }

  return token;
}

async function registerAndVerify(
  testAuth: ReturnType<typeof createTestAuth>,
  email = account.email,
) {
  const registration = await sendJson(testAuth.auth, "/sign-up/email", {
    ...account,
    email,
  });

  expect(registration.status).toBe(200);
  await waitForEmailDelivery();

  const verificationMessage = testAuth.emails.find((message) =>
    message.subject.startsWith("Verify your Mvuvi"),
  );
  expect(verificationMessage).toBeDefined();

  const verificationUrl = verificationMessage!.text.match(/https?:\/\/\S+/)![0];
  const verification = await verifyEmail(testAuth.auth, verificationUrl);
  expect([200, 302, 303, 307]).toContain(verification.status);

  return registration.json();
}

describe("reporter account flows", () => {
  it("records verification email delivery failure without verifying the account", async () => {
    const deliveryFailures: string[] = [];
    const testAuth = createTestAuth(false, {
      sendEmail: async () => {
        throw new Error("SMTP unavailable");
      },
      onEmailDeliveryFailure: (kind) => deliveryFailures.push(kind),
    });

    const registration = await sendJson(testAuth.auth, "/sign-up/email", {
      ...account,
    });

    expect(registration.status).toBe(200);
    await waitForEmailDelivery();
    expect(testAuth.database.user).toHaveLength(1);
    expect(testAuth.database.user[0]?.emailVerified).toBe(false);
    expect(deliveryFailures).toEqual(["verification"]);
  });

  it("keeps duplicate signup responses generic while delivering registration email", async () => {
    const testAuth = createTestAuth();
    const firstRegistration = await sendJson(testAuth.auth, "/sign-up/email", {
      ...account,
    });
    const firstBody = await firstRegistration.json();

    await waitForEmailDelivery();
    const verificationEmails = testAuth.emails.filter((message) =>
      message.subject.startsWith("Verify your Mvuvi"),
    );
    expect(firstRegistration.status).toBe(200);
    expect(verificationEmails).toHaveLength(1);

    const duplicateRegistration = await sendJson(
      testAuth.auth,
      "/sign-up/email",
      { ...account },
    );
    const duplicateBody = await duplicateRegistration.json();
    const comparableBody = (body: typeof firstBody) => {
      const stableUser = Object.fromEntries(
        Object.entries(body.user).filter(
          ([field]) => !["id", "createdAt", "updatedAt"].includes(field),
        ),
      );

      return { ...body, user: stableUser };
    };

    expect(duplicateRegistration.status).toBe(firstRegistration.status);
    const firstComparableBody = comparableBody(firstBody);
    const duplicateComparableBody = comparableBody(duplicateBody);
    const differingUserFields = Object.keys(firstComparableBody.user).filter(
      (field) =>
        JSON.stringify(firstComparableBody.user[field]) !==
        JSON.stringify(duplicateComparableBody.user[field]),
    );

    expect(Object.keys(duplicateBody).sort()).toEqual(
      Object.keys(firstBody).sort(),
    );
    expect(Object.keys(duplicateComparableBody.user).sort()).toEqual(
      Object.keys(firstComparableBody.user).sort(),
    );
    expect(duplicateBody.token === firstBody.token).toBe(true);
    expect(differingUserFields).toEqual([]);
    expect(testAuth.database.user).toHaveLength(1);
    expect(
      testAuth.emails.filter((message) =>
        message.subject.startsWith("Verify your Mvuvi"),
      ),
    ).toHaveLength(1);
  });

  it("returns the same password-reset response for known and unknown emails", async () => {
    const testAuth = createTestAuth();
    await registerAndVerify(testAuth);

    const knownEmailResponse = await sendJson(
      testAuth.auth,
      "/request-password-reset",
      {
        email: account.email,
        redirectTo: "http://localhost:3000/reset-password",
      },
    );
    const knownEmailBody = await knownEmailResponse.json();
    await waitForEmailDelivery();

    const unknownEmailResponse = await sendJson(
      testAuth.auth,
      "/request-password-reset",
      {
        email: "unknown-account@example.test",
        redirectTo: "http://localhost:3000/reset-password",
      },
    );
    const unknownEmailBody = await unknownEmailResponse.json();
    await waitForEmailDelivery();

    expect(knownEmailResponse.status).toBe(200);
    expect(unknownEmailResponse.status).toBe(knownEmailResponse.status);
    expect(knownEmailBody).toEqual(unknownEmailBody);
    expect(knownEmailBody.status).toBe(true);
    expect(
      testAuth.emails.filter((message) =>
        message.subject.startsWith("Reset your Mvuvi"),
      ),
    ).toHaveLength(1);
  });

  it("registers a reporter, requires email verification, and establishes a stable server session", async () => {
    const testAuth = createTestAuth();
    const registration = await sendJson(testAuth.auth, "/sign-up/email", {
      ...account,
      role: "admin",
      isAdmin: true,
      permissions: ["review", "manage-users"],
    });

    expect(registration.status).toBe(200);
    const createdUser = testAuth.database.user[0];
    expect(createdUser).toMatchObject({
      email: account.email,
      emailVerified: false,
      role: "reporter",
    });
    expect(createdUser).not.toHaveProperty("isAdmin");

    await waitForEmailDelivery();
    const verificationMessage = testAuth.emails.find((message) =>
      message.subject.startsWith("Verify your Mvuvi"),
    );
    expect(verificationMessage).toBeDefined();

    const unverifiedSignIn = await sendJson(testAuth.auth, "/sign-in/email", {
      email: account.email,
      password: account.password,
    });
    expect(unverifiedSignIn.status).toBe(403);

    const verificationUrl =
      verificationMessage!.text.match(/https?:\/\/\S+/)![0];
    const verificationResponse = await verifyEmail(
      testAuth.auth,
      verificationUrl,
    );
    expect([200, 302, 303, 307]).toContain(verificationResponse.status);
    expect(createdUser.emailVerified).toBe(true);

    const signIn = await sendJson(testAuth.auth, "/sign-in/email", {
      email: account.email,
      password: account.password,
    });
    expect(signIn.status).toBe(200);
    const cookie = sessionCookie(signIn);
    expect(signIn.headers.get("set-cookie")).toMatch(/httponly/i);
    expect(signIn.headers.get("set-cookie")).toMatch(/samesite=lax/i);

    const sessionResponse = await sendGet(
      testAuth.auth,
      "/get-session",
      cookie,
    );
    const session = await sessionResponse.json();
    expect(session.user).toMatchObject({
      id: createdUser.id,
      role: "reporter",
    });
    expect(session.session.userId).toBe(createdUser.id);
    expect(testAuth.database.session).toHaveLength(1);

    const signOut = await sendJson(testAuth.auth, "/sign-out", {}, cookie);
    expect(signOut.status).toBe(200);
    expect(testAuth.database.session).toHaveLength(0);

    const endedSession = await sendGet(testAuth.auth, "/get-session", cookie);
    expect(await endedSession.json()).toBeNull();
  });

  it("allows sign-in from an explicitly configured alternate browser origin", async () => {
    const alternateOrigin = "http://localhost:3001";
    const testAuth = createTestAuth(false, {
      trustedOrigins: [alternateOrigin],
    });
    await registerAndVerify(testAuth);

    const response = await sendJson(
      testAuth.auth,
      "/sign-in/email",
      { email: account.email, password: account.password },
      undefined,
      alternateOrigin,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/httponly/i);
  });

  it("rejects invalid registration data and invalid credentials", async () => {
    const testAuth = createTestAuth();

    const invalidEmail = await sendJson(testAuth.auth, "/sign-up/email", {
      ...account,
      email: "not-an-email",
    });
    const shortPassword = await sendJson(testAuth.auth, "/sign-up/email", {
      ...account,
      email: "short-password@example.test",
      password: "short",
    });

    expect(invalidEmail.status).toBeGreaterThanOrEqual(400);
    expect(shortPassword.status).toBeGreaterThanOrEqual(400);
    expect(testAuth.database.user).toHaveLength(0);

    await registerAndVerify(testAuth);
    const invalidCredentials = await sendJson(testAuth.auth, "/sign-in/email", {
      email: account.email,
      password: "incorrect-password",
    });
    expect(invalidCredentials.status).toBeGreaterThanOrEqual(400);
    expect(invalidCredentials.headers.get("set-cookie")).toBeNull();
  });

  it("uses a single-use reset email, changes the password, and revokes active sessions", async () => {
    const testAuth = createTestAuth();
    await registerAndVerify(testAuth);

    const signIn = await sendJson(testAuth.auth, "/sign-in/email", {
      email: account.email,
      password: account.password,
    });
    const priorSessionCookie = sessionCookie(signIn);

    const resetRequest = await sendJson(
      testAuth.auth,
      "/request-password-reset",
      {
        email: account.email,
        redirectTo: "http://localhost:3000/reset-password",
      },
    );
    expect(resetRequest.status).toBe(200);
    await waitForEmailDelivery();

    const resetMessage = testAuth.emails.find((message) =>
      message.subject.startsWith("Reset your Mvuvi"),
    );
    expect(resetMessage).toBeDefined();
    const resetLink = resetMessage!.text.match(/https?:\/\/\S+/)![0];
    const resetLanding = await verifyEmail(testAuth.auth, resetLink);
    expect([302, 303, 307]).toContain(resetLanding.status);
    const resetPageUrl = resetLanding.headers.get("location");
    expect(resetPageUrl).toContain("/reset-password");
    const resetToken = emailToken(resetPageUrl!);

    const reset = await sendJson(testAuth.auth, "/reset-password", {
      token: resetToken,
      newPassword: "new-coastal-password-91",
    });
    expect(reset.status).toBe(200);

    const invalidatedSession = await sendGet(
      testAuth.auth,
      "/get-session",
      priorSessionCookie,
    );
    expect(await invalidatedSession.json()).toBeNull();

    const oldPasswordSignIn = await sendJson(testAuth.auth, "/sign-in/email", {
      email: account.email,
      password: account.password,
    });
    expect(oldPasswordSignIn.status).toBeGreaterThanOrEqual(400);

    const newPasswordSignIn = await sendJson(testAuth.auth, "/sign-in/email", {
      email: account.email,
      password: "new-coastal-password-91",
    });
    expect(newPasswordSignIn.status).toBe(200);

    const reusedToken = await sendJson(testAuth.auth, "/reset-password", {
      token: resetToken,
      newPassword: "another-coastal-password-72",
    });
    expect(reusedToken.status).toBeGreaterThanOrEqual(400);
  });

  it("marks production session cookies Secure and HttpOnly", async () => {
    const testAuth = createTestAuth(true);
    await registerAndVerify(testAuth);

    const signIn = await sendJson(testAuth.auth, "/sign-in/email", {
      email: account.email,
      password: account.password,
    });

    expect(signIn.status).toBe(200);
    expect(signIn.headers.get("set-cookie")).toMatch(/secure/i);
    expect(signIn.headers.get("set-cookie")).toMatch(/httponly/i);
  });
});
