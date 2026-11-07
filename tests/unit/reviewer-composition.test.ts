import { readFileSync } from "node:fs";
import { describe, expect, it, vi, afterEach } from "vitest";
import ts from "typescript";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signIn: vi.fn(),
  getSession: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => [initial, vi.fn()],
}));
vi.mock("@/features/locale/locale-provider", () => ({
  useReporterLocale: () => ({ t: (key: string) => key }),
}));
vi.mock("@/features/auth/auth-client", () => ({
  authClient: { signIn: { email: mocks.signIn }, getSession: mocks.getSession },
}));
import { SignInForm } from "@/features/auth/auth-form";
import { localeMessages } from "@/features/locale/messages";
import {
  reviewEnglish,
  reviewSwahili,
} from "@/features/reviews/review-messages";
import LegacyQueue from "@/app/(reviewer)/reviewer/page";
import LegacyDetail from "@/app/(reviewer)/reviewer/reports/[reportId]/page";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
const source = (path: string) => readFileSync(path, "utf8");

describe("reviewer frontend composition", () => {
  it("redirects legacy pages only to fixed canonical paths with an encoded ID", async () => {
    expect(() => LegacyQueue()).toThrow("redirect:/review");
    const reportId = "//evil.test/a?state=all#fragment";
    await expect(
      LegacyDetail({ params: Promise.resolve({ reportId }) }),
    ).rejects.toThrow(`redirect:/review/${encodeURIComponent(reportId)}`);
  });

  it.each([
    [true, "reviewer", "/review"],
    [false, "reviewer", "/dashboard"],
    [true, "reporter", "/dashboard"],
    [true, "admin", "/dashboard"],
    [true, "reviewer,reporter", "/dashboard"],
    [true, undefined, "/dashboard"],
  ])(
    "routes successful sign-in verified=%s role=%s to %s",
    async (emailVerified, role, destination) => {
      vi.stubGlobal(
        "FormData",
        class {
          get(key: string) {
            return key === "email" ? "staff@example.test" : "password123";
          }
        },
      );
      mocks.signIn.mockResolvedValue({ error: null });
      mocks.getSession.mockResolvedValue({
        data: { user: { emailVerified, role } },
      });
      const form = SignInForm({});
      await form.props.onSubmit({ preventDefault: vi.fn(), currentTarget: {} });
      expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(destination);
      expect(mocks.refresh).toHaveBeenCalledOnce();
    },
  );

  it("retains code-specific sign-in errors without fetching a session on failure", async () => {
    vi.stubGlobal(
      "FormData",
      class {
        get(key: string) {
          return key === "email" ? "staff@example.test" : "password123";
        }
      },
    );
    mocks.signIn.mockResolvedValue({
      error: { code: "INVALID_ORIGIN", status: 403 },
    });
    await SignInForm({}).props.onSubmit({
      preventDefault: vi.fn(),
      currentTarget: {},
    });
    expect(mocks.getSession).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(source("src/features/auth/auth-form.tsx")).toContain(
      "signInErrorMessage(result.error.code)",
    );
  });

  it("uses canonical review dictionaries and preserves upstream field/auth labels", () => {
    for (const [key, value] of Object.entries(reviewEnglish))
      expect(localeMessages.en[key as keyof typeof reviewEnglish]).toBe(value);
    for (const [key, value] of Object.entries(reviewSwahili))
      expect(localeMessages.sw[key as keyof typeof reviewSwahili]).toBe(value);
    expect(localeMessages.sw["Field observations"]).toBe("Maoni ya uwandani");
    expect(localeMessages.sw["Catch log"]).toBe("Kumbukumbu ya mavuno");
    expect(
      localeMessages.en[
        "This sign-in request came from an untrusted app address. Open Mvuvi at the approved URL or contact the local administrator."
      ],
    ).toContain("untrusted app address");
    const ast = ts.createSourceFile(
      "messages.ts",
      source("src/features/locale/messages.ts"),
      ts.ScriptTarget.Latest,
      true,
    );
    const overlaps = [
      "Review queue",
      "Human classification",
      "Human decision",
      "No reports in this queue.",
      "Outcome",
      "Reason",
    ];
    let dictionaries = 0;
    function visit(node: ts.Node) {
      if (
        ts.isVariableDeclaration(node) &&
        ["englishMessages", "swahiliMessages"].includes(node.name.getText(ast))
      ) {
        dictionaries++;
        let initializer = node.initializer!;
        if (ts.isAsExpression(initializer))
          initializer = initializer.expression;
        expect(ts.isObjectLiteralExpression(initializer)).toBe(true);
        if (ts.isObjectLiteralExpression(initializer)) {
          const keys = initializer.properties
            .filter(ts.isPropertyAssignment)
            .map(
              (property) =>
                property.name &&
                (ts.isStringLiteral(property.name)
                  ? property.name.text
                  : property.name.getText(ast)),
            );
          expect(new Set(keys).size).toBe(keys.length);
          for (const key of overlaps) expect(keys).not.toContain(key);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
    expect(dictionaries).toBe(2);
  });

  it("keeps assisted fisher navigation and historical reads while preserving owner review", () => {
    const navigation = source("src/components/reporter-navigation.tsx");
    expect(navigation).toContain('href: "/fisher"');
    expect(navigation).toContain('href: "/fisher#coastal-conditions"');
    expect(navigation).not.toContain('href: "/fisher#fisher-profile-heading"');
    expect(navigation).toContain("<SecondaryNavigationLinks");
    const secondaryNavigation = source(
      "src/components/secondary-navigation-links.tsx",
    );
    expect(secondaryNavigation).toContain('href: "/catches"');
    expect(secondaryNavigation).toContain('label: "Historical catch notes"');
    expect(secondaryNavigation).not.toContain('href: "/rewards"');
    expect(secondaryNavigation).not.toContain('href: "/reports/new"');
    expect(navigation).not.toContain('href: "/reports/new"');
    expect(navigation).not.toContain('href: "/observations"');
    const detail = source("src/features/reports/report-detail.tsx");
    expect(detail).toContain("<OwnHumanReview key={id} reportId={id} />");
    expect(source("src/features/reviews/human-review-panel.tsx")).toContain(
      "getOwnReview",
    );
    expect(source("src/components/reviewer-shell.tsx")).toContain(
      '<MvuviMark className="text-seafoam" size={28} />',
    );
  });
});
