// Synthetic presentation host only. Never installs auth bypasses into product src.
import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import {
  prepareIsolatedApp,
  isolatedEnvironment,
  networkGuardSource,
} from "./isolation.mjs";
import { installReviewerDemo } from "./reviewer-demo-fixture.mjs";
await access("/tmp/mvuvi-review-browser-GO");
if (
  process.env.MVUVI_REVIEW_PREVIEW &&
  process.env.MVUVI_REVIEW_PREVIEW !== "1"
)
  throw new Error("MVUVI_REVIEW_PREVIEW must be 1 when enabled");
const preview = process.env.MVUVI_REVIEW_PREVIEW === "1";
const port = Number(process.env.MVUVI_REVIEW_PORT ?? "3110");
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error("MVUVI_REVIEW_PORT must be an integer from 1024 to 65535");
const root = resolve(import.meta.dirname, "../..");
const app = await prepareIsolatedApp(root);
let child;
let cleaning = false;
async function cleanup(code) {
  if (cleaning) return;
  cleaning = true;
  if (child && child.exitCode === null && child.signalCode === null) {
    child.kill("SIGTERM");
    const force = setTimeout(() => child.kill("SIGKILL"), 5000);
    await new Promise((done) => child.once("exit", done));
    clearTimeout(force);
  }
  await rm(app, { recursive: true, force: true });
  process.exit(code);
}
process.on("SIGTERM", () => void cleanup(0));
process.on("SIGINT", () => void cleanup(0));
try {
  const fixture = join(app, "src/app/%5F%5Freview_fixture%5F%5F");
  await mkdir(fixture, { recursive: true });
  await writeFile(
    join(fixture, "page.tsx"),
    `
import { ReviewerShell } from '@/components/reviewer-shell';
import { ReviewerDashboard } from '@/features/reviews/reviewer-dashboard';
import { ReviewerQueue } from '@/features/reviews/reviewer-queue';
import { ReviewerDetail } from '@/features/reviews/reviewer-detail';
import { ReviewerIssueMap } from '@/features/reviews/reviewer-issue-map';
import { AgencyResponseSandbox } from '@/features/reviews/agency-response-sandbox';
import { ReportDetail } from '@/features/reports/report-detail';
export default async function Fixture({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
 const { view } = await searchParams;
 return <ReviewerShell userId="synthetic-reviewer"><div className="border-l-4 border-brand bg-surface p-4 text-sm"><strong>DEMO ONLY — synthetic presentation fixture, not authenticated acceptance.</strong>${preview ? ' <p>Illustrated evidence and all records are fake. Actions change only temporary in-memory demo state and reset when this isolated process restarts. The real /review routes remain protected.</p><nav aria-label="Demo pages" className="mt-2 flex flex-wrap gap-4 underline"><a href="/__review_fixture__?view=dashboard">Dashboard</a><a href="/__review_fixture__">Demo queue</a><a href="/__review_fixture__?view=detail">Open synthetic report detail</a><a href="/__review_fixture__?view=reporter">Reporter view</a><a href="/__review_fixture__?view=grid">Issue map</a><a href="/__review_fixture__?view=response">Agency simulation</a></nav>' : ""}</div>{view === 'dashboard' ? <ReviewerDashboard /> : view === 'response' ? <AgencyResponseSandbox /> : view === 'grid' ? <ReviewerIssueMap /> : view === 'detail' ? <ReviewerDetail reportId="11111111-1111-4111-8111-111111111111" /> : view === 'reporter' ? <ReportDetail reportId="11111111-1111-4111-8111-111111111111" /> : <ReviewerQueue />}</ReviewerShell>;
}
`,
  );
  if (preview) {
    await installReviewerDemo(app);
    // A common short demo URL: install only in this isolated preview copy.
    // Do not add an alias or auth bypass to the checkout's product routes.
    const alias = join(app, "src/app/review_fixture");
    await mkdir(alias, { recursive: true });
    await writeFile(
      join(alias, "page.tsx"),
      `import { redirect } from 'next/navigation';
export default async function DemoAlias({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string') query.append(key, value);
    else if (Array.isArray(value)) for (const entry of value) query.append(key, entry);
  }
  redirect('/__review_fixture__' + (query.size ? '?' + query.toString() : ''));
}
`,
    );
    // The single synthetic row must open the fixture, not the protected real
    // /review/[reportId] page. Change the disposable copy only, fail closed if
    // the product component's expected link has changed.
    const queueFile = join(app, "src/features/reviews/reviewer-queue.tsx");
    const queue = await readFile(queueFile, "utf8");
    const realLink = "href={`/review/${encodeURIComponent(report.id)}`}";
    if (!queue.includes(realLink))
      throw new Error("Synthetic queue link changed; preview cannot install");
    await writeFile(
      queueFile,
      queue.replace(realLink, 'href="/__review_fixture__?view=detail"'),
    );
  }
  const guard = join(app, "network-guard.cjs");
  await writeFile(guard, networkGuardSource);
  child = spawn(
    process.execPath,
    [
      join(root, "node_modules/next/dist/bin/next"),
      "dev",
      "--webpack",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: app,
      stdio: "inherit",
      env: {
        ...isolatedEnvironment(guard),
        BETTER_AUTH_URL: `http://127.0.0.1:${port}`,
      },
    },
  );
  console.log(
    `Reviewer synthetic app: ${app}; http://127.0.0.1:${port}/__review_fixture__; demo API ${preview ? "enabled" : "disabled"}; env-free copy; outbound sockets disabled.`,
  );
  child.on("error", (error) => {
    console.error(error);
    void cleanup(1);
  });
  child.on("exit", (code) => void cleanup(code ?? 1));
} catch (error) {
  console.error(error);
  await cleanup(1);
}
