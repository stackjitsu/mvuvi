import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createReviewApi } from "../../src/server/application/reviews/http";
import { encodeCursor } from "../../src/server/application/reviews/validation";
import { toReviewerIdentity } from "../../src/server/auth/reviewer-identity";
import { toReporterIdentity } from "../../src/server/auth/reporter-identity";
import { reviewFixture } from "../reviews/fixture";
import {
  createTestAuth,
  sendJson,
  sessionCookie,
  verifyEmail,
  waitForEmailDelivery,
} from "../helpers/create-test-auth";

async function account(
  test: ReturnType<typeof createTestAuth>,
  name: string,
  verify = true,
) {
  const email = `${name}@example.test`;
  const password = "synthetic-password-48";
  const signup = await sendJson(test.auth, "/sign-up/email", {
    name,
    email,
    password,
    role: "reviewer",
  });
  expect(signup.status).toBe(200);
  await waitForEmailDelivery();
  if (verify) {
    const message = test.emails.find((e) => e.to === email)!;
    await verifyEmail(test.auth, message.text.match(/https?:\/\/\S+/)![0]);
  }
  const row = test.database.user.find((u) => u.email === email)!;
  expect(row.role).toBe("reporter");
  if (!verify) return { row, cookie: "" };
  const signin = await sendJson(test.auth, "/sign-in/email", {
    email,
    password,
  });
  expect(signin.status).toBe(200);
  return { row, cookie: sessionCookie(signin) };
}

describe("reviewer HTTP contract with Better Auth memory sessions", () => {
  it("enforces actual session roles before probes, preserves evidence, publishes owner-only current summary", async () => {
    const test = createTestAuth();
    const a = await account(test, "reporter-a");
    const b = await account(test, "reporter-b");
    const staff = await account(test, "staff");
    const f = await reviewFixture(String(a.row.id), String(staff.row.id));
    const api = createReviewApi({
      identity: async (headers) =>
        toReviewerIdentity(
          (await test.auth.api.getSession({ headers }))?.user ?? null,
        ),
      reporterIdentity: async (headers) =>
        toReporterIdentity(
          (await test.auth.api.getSession({ headers }))?.user ?? null,
        ),
      service: f.service,
      origin: () => "http://localhost:3000",
    });
    const request = (
      path: string,
      cookie = "",
      body?: object,
      idempotencyKey = randomUUID(),
    ) =>
      new Request(`http://localhost:3000/api/v1${path}`, {
        method: body ? "POST" : "GET",
        headers: {
          ...(cookie ? { cookie } : {}),
          origin: "http://localhost:3000",
          "content-type": "application/json",
          "idempotency-key": idempotencyKey,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    const probe = vi.spyOn(f.reports, "findById");
    for (const cookie of ["", a.cookie]) {
      const expected = cookie ? 403 : 401;
      for (const response of [
        await api.list(request("/reviewer/reports?limit=bad", cookie)),
        await api.detail(
          request("/reviewer/reports/invalid", cookie),
          "invalid",
        ),
        await api.photo(
          request("/reviewer/reports/invalid/photo", cookie),
          "invalid",
        ),
        await api.history(
          request("/reviewer/reports/invalid/events?cursor=bad", cookie),
          "invalid",
        ),
        await api.attempts(
          request("/reviewer/reports/invalid/attempts?cursor=bad", cookie),
          "invalid",
        ),
        await api.append(
          request("/reviewer/reports/invalid/events", cookie, {}),
          "invalid",
        ),
      ]) {
        expect(response.status).toBe(expected);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
      }
    }
    expect(probe).not.toHaveBeenCalled();
    expect(f.photos.reads).toBe(0);
    expect(
      (
        await api.reporterSummary(
          request("/reports/invalid/review", ""),
          "invalid",
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await api.reporterSummary(
          request("/reports/invalid/review", b.cookie),
          "invalid",
        )
      ).status,
    ).toBe(422);
    // Fixture-only trusted role mutation. Public signup's crafted role was ignored.
    staff.row.role = "reviewer";
    const list = await api.list(request("/reviewer/reports", staff.cookie));
    expect(list.status).toBe(200);
    const item = (await list.json()).items[0];
    expect(item.photo.href).toBe(
      `/api/v1/reviewer/reports/${f.report.id}/photo`,
    );
    expect(JSON.stringify(item)).not.toContain("reporterId");
    expect(JSON.stringify(item)).not.toContain("photoStorageKey");
    expect(JSON.stringify(item)).not.toContain("@example.test");
    const photo = await api.photo(
      request("/reviewer/reports/photo", staff.cookie),
      f.report.id,
    );
    expect(photo.status).toBe(200);
    expect(photo.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await photo.arrayBuffer())).toEqual(
      f.photos.files.get(f.report.photoStorageKey)!.bytes,
    );
    const key = randomUUID();
    const command = {
      expectedRevision: 0,
      humanClassification: "Plastic",
      decision: { outcome: "verified", reason: "Inspected photo" },
    };
    const write = await api.append(
      request("/reviewer/reports/events", staff.cookie, command, key),
      f.report.id,
    );
    expect(write.status).toBe(201);
    const first = (await write.json()).event;
    expect(first.actor).toEqual({ userId: staff.row.id });
    expect(first.decision.assessedClassification).toEqual({
      eventId: first.id,
      revision: 1,
    });
    const later = await api.append(
      request("/reviewer/reports/events", staff.cookie, {
        expectedRevision: 1,
        humanClassification: "Mixed",
      }),
      f.report.id,
    );
    expect(later.status).toBe(201);
    const retry = await api.append(
      request("/reviewer/reports/events", staff.cookie, command, key),
      f.report.id,
    );
    expect(retry.status).toBe(200);
    expect(retry.headers.get("idempotent-replay")).toBe("true");
    expect((await retry.json()).event).toEqual(first);
    const stale = await api.append(
      request("/reviewer/reports/events", staff.cookie, {
        expectedRevision: 0,
        humanClassification: "Other",
      }),
      f.report.id,
    );
    expect(stale.status).toBe(409);
    const history = await api.history(
      request("/reviewer/reports/events?limit=1", staff.cookie),
      f.report.id,
    );
    const page = await history.json();
    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBeTypeOf("string");
    const own = await api.reporterSummary(
      request("/reports/review", a.cookie),
      f.report.id,
    );
    expect(own.status).toBe(200);
    expect((await own.json()).classificationChangedAfterDecision).toBe(true);
    expect(
      (
        await api.reporterSummary(
          request("/reports/review", b.cookie),
          f.report.id,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await api.reporterSummary(
          request("/reports/review", staff.cookie),
          f.report.id,
        )
      ).status,
    ).toBe(403);
    expect(f.report.classificationStatus).toBe("failed");
    // Existing cookies see persisted-memory role changes; this is NOT PostgreSQL evidence.
    staff.row.role = "reporter";
    expect(
      (await api.list(request("/reviewer/reports", staff.cookie))).status,
    ).toBe(403);
    staff.row.role = "unknown";
    expect(
      (await api.list(request("/reviewer/reports", staff.cookie))).status,
    ).toBe(403);
    staff.row.role = "reviewer";
    staff.row.emailVerified = false;
    expect(
      (await api.list(request("/reviewer/reports", staff.cookie))).status,
    ).toBe(403);
    staff.row.emailVerified = true;
    await sendJson(test.auth, "/sign-out", {}, staff.cookie);
    expect(
      (await api.list(request("/reviewer/reports", staff.cookie))).status,
    ).toBe(401);
  });
  it.each(["events", "attempts"] as const)(
    "rejects malicious out-of-INT %s cursor before repository access",
    async (kind) => {
      const f = await reviewFixture();
      const api = createReviewApi({
        identity: async () => f.actor,
        reporterIdentity: async () => {
          throw new Error("unused");
        },
        service: f.service,
        origin: () => "https://app.test",
      });
      const probe = vi.spyOn(
        f.service,
        kind === "events" ? "history" : "attempts",
      );
      for (const after of [2147483648, Number.MAX_SAFE_INTEGER]) {
        const cursor = encodeCursor({
          v: 1,
          reportId: f.report.id,
          kind,
          after,
        });
        const request = new Request(`https://app.test/?cursor=${cursor}`);
        const response = await (kind === "events" ? api.history : api.attempts)(
          request,
          f.report.id,
        );
        expect(response.status).toBe(422);
        expect((await response.json()).error.code).toBe("VALIDATION_FAILED");
      }
      expect(probe).not.toHaveBeenCalled();
    },
  );
  it("pins native mutation origin to deployment URL, not auth allowlist or forwarded host", () => {
    const runtime = readFileSync(
      "src/server/application/reviews/runtime.ts",
      "utf8",
    );
    expect(runtime).toContain("process.env.BETTER_AUTH_URL");
    expect(runtime).not.toMatch(
      /BETTER_AUTH_ADDITIONAL|TRUSTED_ORIGINS|request\.headers|headers\.get/,
    );
  });

  it("retires old POST only after exact verified reviewer auth, without reading body or probing anything", async () => {
    const f = await reviewFixture();
    const reads = [
      vi.spyOn(f.reports, "findById"),
      vi.spyOn(f.reports, "findOwned"),
      vi.spyOn(f.repository, "summary"),
      vi.spyOn(f.repository, "transaction"),
      vi.spyOn(f.photos, "read"),
    ];
    let user: Parameters<typeof toReviewerIdentity>[0] = null;
    const identity = vi.fn(async () => toReviewerIdentity(user));
    const api = createReviewApi({
      identity,
      reporterIdentity: async () => {
        throw new Error("unused");
      },
      service: f.service,
      origin: () => {
        throw new Error("must not inspect deployment or Origin");
      },
    });
    for (const [candidate, expected] of [
      [null, 401],
      [{ id: "reporter", role: "reporter", emailVerified: true }, 403],
      [{ id: "staff", role: "reviewer", emailVerified: false }, 403],
      [{ id: "staff", role: "reviewer,reporter", emailVerified: true }, 403],
      [{ id: "staff", role: "reviewer", emailVerified: true }, 410],
    ] as const) {
      user = candidate;
      const request = new Request("https://untrusted.test/invalid?unknown=1", {
        method: "POST",
        body: "not JSON",
        headers: { origin: "null", "content-type": "text/plain" },
      });
      const bodyReader = vi
        .spyOn(request, "text")
        .mockRejectedValue(new Error("must not read"));
      const jsonReader = vi
        .spyOn(request, "json")
        .mockRejectedValue(new Error("must not read"));
      const body = vi.spyOn(request, "body", "get");
      const response = await api.retired(request);
      expect(response.status).toBe(expected);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(response.headers.has("location")).toBe(false);
      if (expected === 410)
        expect((await response.json()).error.code).toBe(
          "REVIEW_ENDPOINT_RETIRED",
        );
      expect(bodyReader).not.toHaveBeenCalled();
      expect(jsonReader).not.toHaveBeenCalled();
      expect(body).not.toHaveBeenCalled();
    }
    expect(identity).toHaveBeenCalledTimes(5);
    for (const probe of reads) expect(probe).not.toHaveBeenCalled();
    const route = readFileSync(
      "src/app/api/v1/reviewer/reports/[reportId]/reviews/route.ts",
      "utf8",
    );
    expect(route).toContain("reviewApi.retired(request)");
    expect(route).not.toMatch(
      /context\.params|request\.(json|text|body)|reportService|redirect\(/,
    );
  });

  it("fails independent summary closed with 503 when new tables are missing", async () => {
    const f = await reviewFixture();
    vi.spyOn(f.repository, "summary").mockRejectedValue({ code: "42P01" });
    const api = createReviewApi({
      identity: async () => f.actor,
      reporterIdentity: async () => ({
        userId: f.report.reporterId,
        role: "reporter",
        email: "synthetic@example.test",
      }),
      service: f.service,
      origin: () => "https://app.test",
    });
    const response = await api.reporterSummary(
      new Request("https://app.test/"),
      f.report.id,
    );
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe(
      "REVIEW_SERVICE_UNAVAILABLE",
    );
    expect(await f.reports.findById(f.report.id)).toEqual(f.report);
    const missingPhoto = await api.photo(
      new Request("https://app.test/"),
      randomUUID(),
    );
    expect(missingPhoto.status).toBe(404);
    expect(missingPhoto.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
