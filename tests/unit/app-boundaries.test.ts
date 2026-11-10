import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, normalize, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

// Mvuvi is three apps on one codebase, one database and one sign-in. Each app
// owns its folders and may use shared code, but never another app's code.
// They talk through the database and the HTTP contracts, not through imports.
// See docs/architecture/app-boundaries.md.
const AREAS: [name: string, owns: RegExp][] = [
  [
    "landing-site",
    /^src\/(features\/(bmu|trips|protected-areas)\/|server\/application\/(trips|protected-areas|ops)\/|app\/\(ops\)\/|app\/api\/v1\/(bmu|ops|tracker)\/)/,
  ],
  [
    "fisher",
    /^src\/(features\/fisher\/|app\/\(reporter\)\/fisher\/|app\/api\/v1\/(landings|fisher|assistance)\/)/,
  ],
  [
    "hq",
    /^src\/(features\/hq\/|server\/application\/hq\/|app\/\(hq\)\/|app\/api\/v1\/hq\/)/,
  ],
];

const root = join(import.meta.dirname, "../..");

function areaOf(file: string): string {
  return AREAS.find(([, owns]) => owns.test(file))?.[0] ?? "shared";
}

const files = readdirSync(join(root, "src"), {
  recursive: true,
  withFileTypes: true,
})
  .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
  .map((entry) =>
    relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"),
  )
  .filter((file) => !file.startsWith("src/generated/"));
const known = new Set(files);

function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = `src/${spec.slice(2)}`;
  else if (spec.startsWith("."))
    base = normalize(join(dirname(from), spec))
      .split(sep)
      .join("/");
  else return null;
  return (
    [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]
      .filter((candidate) => known.has(candidate))
      .at(0) ?? null
  );
}

const importPattern =
  /(?:from\s+|import\s*\(\s*|import\s+|require\(\s*)["']([^"']+)["']/g;

const edges = files.flatMap((file) => {
  const text = readFileSync(join(root, file), "utf8");
  return [...text.matchAll(importPattern)]
    .map((match) => ({ file, target: resolveImport(file, match[1]) }))
    .filter((edge): edge is { file: string; target: string } =>
      Boolean(edge.target),
    );
});

describe("app boundaries", () => {
  it("assigns files to every app", () => {
    for (const [name] of AREAS)
      expect(
        files.filter((file) => areaOf(file) === name).length,
        `no files found for ${name}; update AREAS`,
      ).toBeGreaterThan(5);
    expect(edges.length).toBeGreaterThan(300);
  });

  it("keeps the landing site, the fisher view and HQ from importing each other", () => {
    const crossings = edges
      .map((edge) => ({
        ...edge,
        from: areaOf(edge.file),
        to: areaOf(edge.target),
      }))
      .filter(
        ({ from, to }) => from !== "shared" && to !== "shared" && from !== to,
      )
      .map(
        ({ file, target, from, to }) =>
          `${from} -> ${to}: ${file} imports ${target}`,
      );
    expect(
      crossings,
      "Move what both need into shared code (components, lib, features/weather, server/application/shared)",
    ).toEqual([]);
  });

  it("keeps shared code from importing any app", () => {
    const inverted = edges
      .filter(
        (edge) =>
          areaOf(edge.file) === "shared" && areaOf(edge.target) !== "shared",
      )
      .map((edge) => `${edge.file} imports ${edge.target}`);
    expect(inverted).toEqual([]);
  });
});
