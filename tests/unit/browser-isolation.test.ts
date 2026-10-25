import { afterEach, describe, expect, it } from "vitest";
import {
  mkdtemp,
  mkdir,
  writeFile,
  rm,
  symlink,
  access,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import {
  isolatedEnvironment,
  networkGuardSource,
  prepareIsolatedApp,
} from "../browser/isolation.mjs";

const temporaryDirectories: string[] = [];
afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((path) => rm(path, { recursive: true, force: true })),
  );
});

async function syntheticCheckout() {
  const root = await mkdtemp(join(tmpdir(), "mvuvi-isolation-test-"));
  temporaryDirectories.push(root);
  await mkdir(join(root, "src"));
  await mkdir(join(root, "public"));
  for (const name of [
    "package.json",
    "tsconfig.json",
    "next-env.d.ts",
    "next.config.ts",
    "postcss.config.mjs",
  ]) {
    await writeFile(join(root, name), name.endsWith("json") ? "{}" : "");
  }
  await symlink(resolve("node_modules"), join(root, "node_modules"), "dir");
  return root;
}

describe("browser server isolation", () => {
  it("does not copy env files or load the synthetic checkout's canary with Next's real env loader", async () => {
    const root = await syntheticCheckout();
    await writeFile(join(root, ".env"), "MVUVI_ENV_CANARY=must-not-load\n");
    await writeFile(
      join(root, ".env.development.local"),
      "MVUVI_ENV_CANARY=also-forbidden\n",
    );
    const app = await prepareIsolatedApp(root, root);
    await expect(access(join(app, ".env"))).rejects.toThrow();
    const result = execFileSync(
      process.execPath,
      [
        "-e",
        `
      const { loadEnvConfig } = require('@next/env');
      const result = loadEnvConfig(process.cwd(), true);
      console.log(JSON.stringify({ files: result.loadedEnvFiles, canary: process.env.MVUVI_ENV_CANARY ?? null }));
    `,
      ],
      {
        cwd: app,
        env: { PATH: process.env.PATH, NODE_ENV: "development" },
        encoding: "utf8",
      },
    );
    expect(JSON.parse(result)).toEqual({ files: [], canary: null });
  });

  it("prepares production dependencies without a node_modules symlink or inherited env files", async () => {
    const root = await syntheticCheckout();
    await writeFile(join(root, "package-lock.json"), '{"lockfileVersion":3}');
    await writeFile(
      join(root, ".env.production"),
      "MVUVI_ENV_CANARY=forbidden",
    );
    const app = await prepareIsolatedApp(root, root, {
      installDependencies: true,
    });
    await expect(
      access(join(app, "package-lock.json")),
    ).resolves.toBeUndefined();
    await expect(access(join(app, "node_modules"))).rejects.toThrow();
    await expect(access(join(app, ".env.production"))).rejects.toThrow();
    await rm(join(root, "package-lock.json"));
    await symlink(
      join(root, ".env.production"),
      join(root, "package-lock.json"),
    );
    await expect(
      prepareIsolatedApp(root, root, { installDependencies: true }),
    ).rejects.toThrow("Source symlink is not allowed");
  });

  it("rejects env files and symlinks nested inside allowlisted source", async () => {
    const root = await syntheticCheckout();
    await writeFile(join(root, "src/.env"), "SYNTHETIC=forbidden");
    await expect(prepareIsolatedApp(root, root)).rejects.toThrow(
      "Environment files are forbidden",
    );
    await rm(join(root, "src/.env"));
    await symlink(join(root, ".env"), join(root, "src/escape"));
    await expect(prepareIsolatedApp(root, root)).rejects.toThrow(
      "Source symlink is not allowed",
    );
  });

  it("uses a minimal environment and blocks outbound sockets including loopback databases", async () => {
    const root = await syntheticCheckout();
    const guard = join(root, "guard.cjs");
    await writeFile(guard, networkGuardSource);
    const env = isolatedEnvironment(guard);
    expect(Object.keys(env).sort()).toEqual(
      [
        "PATH",
        "NODE_ENV",
        "NEXT_TELEMETRY_DISABLED",
        "NODE_OPTIONS",
        "DATABASE_URL",
        "BETTER_AUTH_SECRET",
        "BETTER_AUTH_URL",
        "ML_MODE",
      ].sort(),
    );
    const result = execFileSync(
      process.execPath,
      [
        "-e",
        `
      try { require('node:net').connect(5432, '127.0.0.1'); process.exit(2); }
      catch (error) { console.log(error.message); }
    `,
      ],
      { env, encoding: "utf8" },
    );
    expect(result).toContain("outbound sockets are disabled");
  });
});
