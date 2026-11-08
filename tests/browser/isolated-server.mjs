// Run Next from an allowlisted temporary copy, never the checkout containing .env.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import {
  isolatedEnvironment,
  networkGuardSource,
  prepareIsolatedApp,
} from "./isolation.mjs";

const root = resolve(import.meta.dirname, "../..");
const app = await prepareIsolatedApp(root);
let child;
let cleaning = false;
const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function stopChildTree() {
  if (!child) return;
  if (process.platform === "win32" && child.pid) {
    await new Promise((done) => {
      const killer = spawn(
        "taskkill",
        ["/PID", String(child.pid), "/T", "/F"],
        { stdio: "ignore", windowsHide: true },
      );
      killer.once("error", done);
      killer.once("exit", done);
    });
    return;
  }
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill("SIGTERM");
  const force = setTimeout(() => child.kill("SIGKILL"), 5000);
  await new Promise((done) => child.once("exit", done));
  clearTimeout(force);
}

async function removeTemporaryApp() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rm(app, { recursive: true, force: true });
      return;
    } catch (error) {
      if (
        !["EBUSY", "EACCES", "EPERM"].includes(error?.code) ||
        attempt === 4
      ) {
        throw error;
      }
      await wait(200 * (attempt + 1));
    }
  }
}

async function cleanup(code) {
  if (cleaning) return;
  cleaning = true;
  await stopChildTree();
  await wait(150);
  await removeTemporaryApp();
  process.exit(code);
}
process.on("SIGTERM", () => void cleanup(0));
process.on("SIGINT", () => void cleanup(0));
try {
  const conceptFixture = join(app, "src/app/%5F%5Fconcept_fixture%5F%5F");
  await mkdir(conceptFixture, { recursive: true });
  await writeFile(
    join(conceptFixture, "page.tsx"),
    `import { CommunityChannelSimulations } from '@/features/dashboard/community-channel-simulations';
import { LocaleSwitcher } from '@/features/locale/locale-switcher';
export default function ConceptFixture() { return <main className="mx-auto max-w-5xl p-4 sm:p-8"><div className="mb-4 flex justify-end"><LocaleSwitcher /></div><CommunityChannelSimulations /></main>; }
`,
  );
  const fisherDashboardFixture = join(app, "src/app/fisher-dashboard-fixture");
  await mkdir(fisherDashboardFixture, { recursive: true });
  await writeFile(
    join(fisherDashboardFixture, "page.tsx"),
    `import { ReporterHomeOverview } from '@/features/dashboard/reporter-home-overview';
import { LocaleSwitcher } from '@/features/locale/locale-switcher';
export default function FisherDashboardFixture() { return <main className="mx-auto min-h-screen w-full max-w-[1536px] px-4 py-6 sm:px-8 sm:py-8"><div className="mb-5 flex justify-end"><LocaleSwitcher /></div><ReporterHomeOverview /></main>; }
`,
  );
  const bmuFixture = join(app, "src/app/bmu-fixture");
  await mkdir(bmuFixture, { recursive: true });
  await writeFile(
    join(bmuFixture, "page.tsx"),
    `import { BmuWorkspace } from '@/features/bmu/bmu-workspace';
import { LocaleSwitcher } from '@/features/locale/locale-switcher';
export default function BmuFixture() { return <main><div className="flex justify-end p-3"><LocaleSwitcher /></div><BmuWorkspace allowLocalSimulator={false} /></main>; }
`,
  );
  const environmentFixture = join(app, "src/app/environment-fixture");
  await mkdir(environmentFixture, { recursive: true });
  await writeFile(
    join(environmentFixture, "page.tsx"),
    `import { EnvironmentalWorkspace } from '@/features/environment/environmental-workspace';
import { LocaleSwitcher } from '@/features/locale/locale-switcher';
export default function EnvironmentFixture() { return <main><div className="flex justify-end p-3"><LocaleSwitcher /></div><EnvironmentalWorkspace /></main>; }
`,
  );
  const reviewerMapFixture = join(
    app,
    "src/app/%5F%5Freviewer_map_fixture%5F%5F",
  );
  await mkdir(reviewerMapFixture, { recursive: true });
  await writeFile(
    join(reviewerMapFixture, "page.tsx"),
    `import { LocaleSwitcher } from '@/features/locale/locale-switcher';
import { ReviewerIssueMap } from '@/features/reviews/reviewer-issue-map';
export default function ReviewerMapFixture() { return <main className="mx-auto min-h-screen max-w-[1536px] space-y-5 px-4 py-6 sm:px-8 sm:py-8"><div className="flex justify-end"><LocaleSwitcher /></div><p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">SYNTHETIC API FIXTURE — not an authenticated reviewer session. No records are created.</p><ReviewerIssueMap /></main>; }
`,
  );
  const guard = join(app, "network-guard.cjs");
  await writeFile(guard, networkGuardSource);
  console.log(
    "Browser server: isolated temporary production build; no env files copied; outbound TCP disabled.",
  );
  const nextCli = join(root, "node_modules/next/dist/bin/next");
  const env = isolatedEnvironment(guard);
  env.NODE_ENV = "production";
  child = spawn(process.execPath, [nextCli, "build", "--webpack"], {
    cwd: app,
    stdio: "inherit",
    env,
  });
  child.on("error", (error) => {
    console.error(error);
    void cleanup(1);
  });
  const buildCode = await new Promise((resolve) =>
    child.once("exit", (code) => {
      child = undefined;
      resolve(code ?? 1);
    }),
  );
  if (buildCode !== 0)
    throw new Error(`Isolated Next build exited ${buildCode}.`);

  child = spawn(
    process.execPath,
    [nextCli, "start", "--hostname", "127.0.0.1", "--port", "3107"],
    {
      cwd: app,
      stdio: "inherit",
      env,
    },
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
