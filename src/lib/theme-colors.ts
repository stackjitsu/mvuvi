// Colours for canvas and map code, which cannot use utility classes. They are
// read from the theme in src/app/globals.css, so that file stays the one place
// colours are defined. Browser only: call it from effects or event handlers.
export type ThemeColorName = `--color-${string}`;

export function themeColor(name: ThemeColorName): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  if (!value)
    throw new Error(`Theme colour ${name} is not defined in globals.css.`);
  return value;
}
