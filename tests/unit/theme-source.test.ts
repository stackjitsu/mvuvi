import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

// src/app/globals.css is the one place colours are defined. These checks keep
// it that way: no colour literals elsewhere, and every theme colour a file asks
// for exists.
const root = join(import.meta.dirname, "../..");
const src = join(root, "src");
const globals = readFileSync(join(src, "app/globals.css"), "utf8");

// The two places that must hold a literal: the web manifest and the browser
// theme-colour tag cannot read CSS variables. They are checked against the
// theme below instead.
const LITERAL_ALLOWED = new Set([
  "app/globals.css",
  "app/layout.tsx",
  "app/(reporter)/manifest.ts",
]);

function sourceFiles(): { path: string; text: string }[] {
  return readdirSync(src, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx|css)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .map((file) => ({
      path: relative(src, file).split(sep).join("/"),
      text: readFileSync(file, "utf8"),
    }))
    .filter((file) => !file.path.startsWith("generated/"));
}

function themeColors(): Map<string, string> {
  const block = globals.slice(
    globals.indexOf("@theme static {"),
    globals.indexOf(":root {"),
  );
  return new Map(
    [...block.matchAll(/(--color-[a-z0-9-]+):\s*([^;]+);/g)].map((match) => [
      match[1],
      match[2].trim(),
    ]),
  );
}

describe("theme source of truth", () => {
  it("keeps colour literals out of components, pages and map code", () => {
    const literal =
      /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color-mix)\(|\b(?:bg|text|border|ring|fill|stroke|divide|outline|from|via|to|shadow|decoration|accent|caret)-(?:white|black)\b|\b(?:bg|text|border|ring|fill|stroke|divide|outline|from|via|to|shadow|decoration)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/;
    expect(sourceFiles().length).toBeGreaterThan(150);
    const offenders = sourceFiles()
      .filter((file) => !LITERAL_ALLOWED.has(file.path))
      .flatMap((file) =>
        file.text
          .split("\n")
          .map((line, index) => ({ line, number: index + 1 }))
          .filter(({ line }) => literal.test(line))
          .map(({ line, number }) => `${file.path}:${number}  ${line.trim()}`),
      );
    expect(
      offenders,
      "Define the colour in src/app/globals.css and use its token",
    ).toEqual([]);
  });

  it("only asks for theme colours that globals.css defines", () => {
    const defined = new Set(themeColors().keys());
    const used = sourceFiles()
      .filter((file) => file.path !== "app/globals.css")
      .flatMap((file) =>
        [
          ...file.text.matchAll(
            /(?:themeColor\(\s*|var\(\s*)["']?(--color-[a-z0-9-]+)/g,
          ),
        ].map((match) => `${file.path}  ${match[1]}`),
      );
    const missing = used.filter((entry) => !defined.has(entry.split("  ")[1]));
    expect(missing).toEqual([]);
  });

  it("ties the web manifest and browser theme colour to the theme", () => {
    const colors = themeColors();
    const manifest = readFileSync(
      join(src, "app/(reporter)/manifest.ts"),
      "utf8",
    );
    const layout = readFileSync(join(src, "app/layout.tsx"), "utf8");
    const pick = (text: string, key: string) =>
      text
        .match(new RegExp(`${key}:\\s*"(#[0-9a-fA-F]{6})"`))?.[1]
        ?.toLowerCase();

    expect(pick(manifest, "background_color")).toBe(
      colors.get("--color-canvas"),
    );
    expect(pick(manifest, "theme_color")).toBe(colors.get("--color-ink"));
    expect(pick(layout, "themeColor")).toBe(colors.get("--color-ink"));
  });

  it("defines every palette colour once and derives the shadcn layer from it", () => {
    const names = [...globals.matchAll(/^\s*(--color-[a-z0-9-]+):/gm)].map(
      (match) => match[1],
    );
    expect(new Set(names).size).toBe(names.length);

    const root = globals.slice(globals.indexOf(":root {"));
    const shadcn = [
      ...root.matchAll(
        /^\s*--(background|foreground|card|popover|primary|secondary|muted|accent|destructive|border|input|ring)(?:-foreground)?:\s*([^;]+);/gm,
      ),
    ];
    expect(shadcn.length).toBeGreaterThan(10);
    for (const [, name, value] of shadcn)
      expect(value, `--${name} must reference the palette`).toMatch(
        /^var\(--color-[a-z0-9-]+\)$/,
      );
  });
});
