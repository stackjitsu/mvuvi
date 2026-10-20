"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  LOCALE_STORAGE_KEY,
  readLocalePreference,
  saveLocalePreference,
} from "./locale-preference";
import { translate, type Locale, type MessageKey } from "./messages";

const LOCALE_CHANGE_EVENT = "mvuvi-locale-change";
let memoryLocale: Locale | null = null;

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (message: MessageKey, values?: Record<string, string | number>) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  // The server and hydration snapshot stay in English. React applies the
  // browser preference after hydration through useSyncExternalStore.
  const locale = useSyncExternalStore(
    subscribeToLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot,
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    memoryLocale = nextLocale;
    try {
      saveLocalePreference(window.localStorage, nextLocale);
    } catch {
      // Language selection still works for this page if storage is unavailable.
    }
    window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT));
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: (message, values) => translate(locale, message, values),
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

function subscribeToLocale(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== LOCALE_STORAGE_KEY && event.key !== null) return;
    memoryLocale = null;
    callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCALE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCALE_CHANGE_EVENT, callback);
  };
}

function getLocaleSnapshot(): Locale {
  if (memoryLocale) return memoryLocale;
  try {
    return readLocalePreference(window.localStorage);
  } catch {
    return "en";
  }
}

function getServerLocaleSnapshot(): Locale {
  return "en";
}

export function useReporterLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error("Reporter UI must be rendered inside LocaleProvider.");
  }
  return value;
}
