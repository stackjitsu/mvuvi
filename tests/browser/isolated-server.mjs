// Run Next from an allowlisted temporary copy, never the checkout containing .env.
import { rm, writeFile } from "node:fs/promises";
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
  const guard = join(app, "network-guard.cjs");
  await writeFile(guard, networkGuardSource);
  console.log(
    "Browser server: temporary allowlisted app; no env files copied; outbound TCP disabled.",
  );
  child = spawn(
    process.execPath,
    [
      join(root, "node_modules/next/dist/bin/next"),
      "dev",
      "--webpack",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3107",
    ],
    {
      cwd: app,
      stdio: "inherit",
      env: isolatedEnvironment(guard),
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
