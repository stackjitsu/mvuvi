import { cp, lstat, mkdtemp, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

export async function prepareIsolatedApp(
  root,
  temporaryParent = tmpdir(),
  { installDependencies = false } = {},
) {
  const app = await mkdtemp(join(temporaryParent, "mvuvi-browser-"));
  try {
    for (const path of [
      "src",
      "public",
      "package.json",
      "tsconfig.json",
      "next-env.d.ts",
      "next.config.ts",
      "postcss.config.mjs",
      ...(installDependencies ? ["package-lock.json"] : []),
    ]) {
      await cp(join(root, path), join(app, path), {
        recursive: true,
        filter: async (source) => {
          if (basename(source).startsWith(".env")) {
            throw new Error(
              "Environment files are forbidden in the browser app copy",
            );
          }
          if ((await lstat(source)).isSymbolicLink()) {
            throw new Error(`Source symlink is not allowed: ${source}`);
          }
          return true;
        },
      });
    }
    if (!installDependencies) {
      await symlink(
        join(root, "node_modules"),
        join(app, "node_modules"),
        "dir",
      );
    }
    return app;
  } catch (error) {
    const { rm } = await import("node:fs/promises");
    await rm(app, { recursive: true, force: true });
    throw error;
  }
}

export const networkGuardSource = `
const net = require('node:net');
// No DB, SMTP, ML, telemetry, or other outbound TCP from Next or its workers.
net.Socket.prototype.connect = function () {
  throw new Error('MVUVI browser fixture server: outbound sockets are disabled');
};
`;

/** @returns {NodeJS.ProcessEnv} */
export function isolatedEnvironment(guard) {
  // Deliberately do not spread process.env (including NODE_OPTIONS or credentials).
  return {
    PATH: process.env.PATH,
    NODE_ENV: "development",
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_OPTIONS: `--require=${guard}`,
    DATABASE_URL: "postgresql://synthetic:synthetic@127.0.0.1:1/browser_unused",
    BETTER_AUTH_SECRET: "browser-fixture-only-not-a-real-secret-00000000",
    BETTER_AUTH_URL: "http://127.0.0.1:3107",
    ML_MODE: "mock",
  };
}
