import type { Locale } from "./messages";

export const LOCALE_STORAGE_KEY = "mvuvi-locale";

export type LocaleStorage = Pick<Storage, "getItem" | "setItem">;

export function readLocalePreference(storage: LocaleStorage): Locale {
  return storage.getItem(LOCALE_STORAGE_KEY) === "sw" ? "sw" : "en";
}

export function saveLocalePreference(storage: LocaleStorage, locale: Locale) {
  storage.setItem(LOCALE_STORAGE_KEY, locale);
}

export function isLocale(value: string | null): value is Locale {
  return value === "en" || value === "sw";
}
