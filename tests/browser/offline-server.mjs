// Production app behind a fail-closed loopback HTTP boundary. API probes below
// are synthetic fixtures, NEVER authenticated backend responses.
import { spawn } from "node:child_process";
import { createOfflineBoundary } from "./offline-boundary.mjs";
import { rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  isolatedEnvironment,
  networkGuardSource,
  prepareIsolatedApp,
} from "./isolation.mjs";

const root = resolve(import.meta.dirname, "../..");
const app = await prepareIsolatedApp(root, undefined, {
  installDependencies: true,
});
const guard = join(app, "network-guard.cjs");
await writeFile(guard, networkGuardSource);
const runtimeEnv = {
  ...isolatedEnvironment(guard),
  NODE_ENV: "production",
  BETTER_AUTH_URL: "http://127.0.0.1:3108",
};
// Turbopack requires compiler IPC; no TCP preload during this env-free build.
// Only the official npm registry is configured for the fresh temporary install.
const buildEnv = { ...runtimeEnv };
delete buildEnv.NODE_OPTIONS;
let child;
let boundary;
let cleaning = false;
async function cleanup(code) {
  if (cleaning) return;
  cleaning = true;
  boundary?.closeAllConnections();
  boundary?.close();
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
async function run(command, args, env) {
  child = spawn(command, args, { cwd: app, env, stdio: "inherit" });
  const code = await new Promise((done, reject) => {
    child.once("error", reject);
    child.once("exit", done);
  });
  if (code !== 0) throw new Error(`${command} exited ${code}`);
}

try {
  console.log(`Offline production app: ${app} (no env files; synthetic only)`);
  await run(
    "npm",
    [
      "ci",
      "--ignore-scripts",
      "--include=dev",
      "--no-audit",
      "--no-fund",
      "--registry=https://registry.npmjs.org",
      `--cache=${join(app, "npm-cache")}`,
    ],
    { ...buildEnv, HOME: app, npm_config_userconfig: "/dev/null" },
  );
  const next = join(app, "node_modules/next/dist/bin/next");
  await run(process.execPath, [next, "build"], buildEnv);
  child = spawn(
    process.execPath,
    [next, "start", "--hostname", "127.0.0.1", "--port", "3109"],
    { cwd: app, env: runtimeEnv, stdio: "inherit" },
  );
  child.once("error", (error) => {
    console.error(error);
    void cleanup(1);
  });
  child.once("exit", () => void cleanup(1));
  boundary = createOfflineBoundary(3109);
  boundary.listen(3108, "127.0.0.1");
} catch (error) {
  console.error(error);
  await cleanup(1);
}
