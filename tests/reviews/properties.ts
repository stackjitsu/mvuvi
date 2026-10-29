import { randomUUID } from "node:crypto";
import fc from "fast-check";
import { expect } from "vitest";
import { reviewFixture } from "./fixture";
import { command } from "../../src/server/application/reviews/validation";
export async function reviewProperties(numRuns: number) {
  await fc.assert(
    fc.asyncProperty(
      fc.array(
        fc.record({
          classify: fc.boolean(),
          decide: fc.boolean(),
          verified: fc.boolean(),
          text: fc
            .string({ minLength: 1, maxLength: 40 })
            .filter((s) => s.trim().length > 0),
        }),
        { minLength: 1, maxLength: 35 },
      ),
      async (actions) => {
        const f = await reviewFixture();
        const original = structuredClone(f.report);
        let revision = 0;
        let classificationRevision = 0;
        let decisionRevision = 0;
        let previousDecision: string | null = null;
        for (const action of actions) {
          const c = command({
            expectedRevision: revision,
            ...(action.classify ? { humanClassification: action.text } : {}),
            ...(!action.classify || action.decide
              ? {
                  decision: {
                    outcome: action.verified ? "verified" : "rejected",
                    reason: action.text,
                  },
                }
              : {}),
          });
          const key = randomUUID();
          const result = await f.service.append(f.actor, f.report.id, key, c);
          revision++;
          expect(result.event.revision).toBe(revision);
          if (c.humanClassification) classificationRevision = revision;
          if (c.decision) {
            expect(result.event.decision?.supersedesDecisionEventId).toBe(
              previousDecision,
            );
            previousDecision = result.event.id;
            decisionRevision = revision;
            expect(
              result.event.decision?.assessedClassification?.revision ?? 0,
            ).toBe(classificationRevision);
          }
          const replay = await f.service.append(f.actor, f.report.id, key, c);
          expect(replay.event).toEqual(result.event);
          await expect(
            f.service.append(f.actor, f.report.id, randomUUID(), c),
          ).rejects.toMatchObject({ code: "REVIEW_REVISION_CONFLICT" });
          const summary = await f.repository.summary(f.report.id);
          expect(summary.revision).toBe(revision);
          expect(summary.classificationChangedAfterDecision).toBe(
            decisionRevision > 0 && classificationRevision > decisionRevision,
          );
          expect(summary.state).toBe(
            summary.decision?.outcome ?? "not_reviewed",
          );
          expect(f.report).toEqual(original);
        }
        expect(
          (await f.repository.history(f.report.id)).map((e) => e.revision),
        ).toEqual(Array.from({ length: revision }, (_, i) => i + 1));
      },
    ),
    { numRuns },
  );
  fc.assert(
    fc.property(fc.string(), (text) => {
      try {
        const c = command({ expectedRevision: 0, humanClassification: text });
        expect(c.humanClassification).toBe(text.trim());
        expect([...c.humanClassification!].length).toBeLessThanOrEqual(200);
        expect(c.humanClassification!.length).toBeGreaterThan(0);
      } catch {
        expect(!text.trim() || [...text.trim()].length > 200).toBe(true);
      }
    }),
    { numRuns },
  );
}
