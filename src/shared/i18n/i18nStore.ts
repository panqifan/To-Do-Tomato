import { create } from "zustand";
import { it, enUS, zhCN } from "date-fns/locale";
import { translations, type Locale } from "./translations";

type DateFnsLocale = typeof it;

const STORAGE_KEY = "todo.locale.v1";

function detectLocale(): Locale {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === "it" || raw === "en" || raw === "zh") return raw;
  } catch {
    // ignore
  }
  // Auto-detect from browser/OS
  const nav = (
    typeof navigator !== "undefined" ? navigator.language : "en"
  ).toLowerCase();
  if (nav.startsWith("zh")) return "zh";
  if (nav.startsWith("it")) return "it";
  return "en";
}

type I18nStore = {
  locale: Locale;
  setLocale: (l: Locale) => void;
};

export const useI18nStore = create<I18nStore>((set) => ({
  locale: detectLocale(),
  setLocale(l) {
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore
    }
    set({ locale: l });
  },
}));

/**
 * Substitute `{name}` placeholders. Missing keys fall back to English then to
 * the key itself, so the UI never blanks out on a missing translation.
 */
function format(template: string, params?: Record<string, string | number>) {
  if (!params) return template;
  let out = template;
  for (const [k, v] of Object.entries(params)) {
    out = out.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
  }
  return out;
}

export type TFn = (
  key: string,
  params?: Record<string, string | number>
) => string;

export function useT(): TFn {
  const locale = useI18nStore((s) => s.locale);
  return (key, params) => {
    const dict = translations[locale];
    const template = dict[key] ?? translations.en[key] ?? key;
    return format(template, params);
  };
}

const DATE_FNS_LOCALES: Record<Locale, DateFnsLocale> = {
  it,
  en: enUS,
  zh: zhCN,
};

/** Subscribed: components re-render when locale changes. */
export function useDateLocale(): DateFnsLocale {
  const locale = useI18nStore((s) => s.locale);
  return DATE_FNS_LOCALES[locale];
}
