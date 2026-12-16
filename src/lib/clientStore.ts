import { createContext, useContext, useSyncExternalStore } from "react";

export type AppLanguage = "en" | "ka";
export type AppCurrency = "GEL" | "EUR" | "USD";
export type PreferredAirport = "ALL" | "TBS" | "KUT";

export interface ClientPreferences {
  lang: AppLanguage;
  currency: AppCurrency;
  preferredAirport: PreferredAirport;
  compareIds: string[];
  savedIds: string[];
}

const STORAGE_KEY = "bodiala_prefs_v1";

const DEFAULT_PREFS: ClientPreferences = {
  lang: "ka",
  currency: "GEL",
  preferredAirport: "ALL",
  compareIds: [],
  savedIds: [],
};

export const LanguageContext = createContext<AppLanguage>("ka");
const englishPrefs: ClientPreferences = { ...DEFAULT_PREFS, lang: "en" };

let state: ClientPreferences = { ...DEFAULT_PREFS };
let hydrated = false;
const listeners = new Set<() => void>();

function hydrateOnce(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  const lang = document.documentElement.lang === "en" ? "en" : "ka";
  state = { ...DEFAULT_PREFS, lang };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ClientPreferences>;
      state = {
        lang,
        currency: parsed.currency === "EUR" || parsed.currency === "USD" ? parsed.currency : "GEL",
        preferredAirport:
          parsed.preferredAirport === "TBS" || parsed.preferredAirport === "KUT"
            ? parsed.preferredAirport
            : "ALL",
        compareIds: Array.isArray(parsed.compareIds) ? parsed.compareIds.slice(0, 3) : [],
        savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds.slice(0, 24) : [],
      };
    }
  } catch {
    state = { ...DEFAULT_PREFS, lang };
  }
}

function commit(next: ClientPreferences): void {
  state = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }
  listeners.forEach((fn) => fn());
}

export function setLang(lang: AppLanguage): void {
  hydrateOnce();
  document.cookie = `bodiala_lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`;
  document.documentElement.lang = lang;
  commit({ ...state, lang });
}

export function setCurrency(currency: AppCurrency): void {
  hydrateOnce();
  commit({ ...state, currency });
}

export function setPreferredAirport(preferredAirport: PreferredAirport): void {
  hydrateOnce();
  commit({ ...state, preferredAirport });
}

export function toggleCompareId(id: string): void {
  hydrateOnce();
  const exists = state.compareIds.includes(id);
  const nextIds = exists
    ? state.compareIds.filter((item) => item !== id)
    : [...state.compareIds, id].slice(-3);
  commit({ ...state, compareIds: nextIds });
}

export function clearCompareIds(): void {
  hydrateOnce();
  commit({ ...state, compareIds: [] });
}

export function toggleSavedId(id: string): void {
  hydrateOnce();
  const exists = state.savedIds.includes(id);
  const nextIds = exists ? state.savedIds.filter((item) => item !== id) : [...state.savedIds, id].slice(-24);
  commit({ ...state, savedIds: nextIds });
}

export function clearSavedIds(): void {
  hydrateOnce();
  commit({ ...state, savedIds: [] });
}

function subscribe(listener: () => void): () => void {
  hydrateOnce();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ClientPreferences {
  hydrateOnce();
  return state;
}

export function useClientPrefs(): ClientPreferences {
  const lang = useContext(LanguageContext);
  return useSyncExternalStore(subscribe, getSnapshot, () => (lang === "ka" ? DEFAULT_PREFS : englishPrefs));
}

export function formatMoney(
  amountGel: number,
  currency: AppCurrency,
  rates = { eurRate: 2.95, usdRate: 2.72 },
): string {
  if (currency === "EUR") {
    const val = Math.round(amountGel / rates.eurRate);
    return `€${val.toLocaleString("en-US")}`;
  }
  if (currency === "USD") {
    const val = Math.round(amountGel / rates.usdRate);
    return `$${val.toLocaleString("en-US")}`;
  }
  return `${Math.round(amountGel).toLocaleString("en-US")} ₾`;
}
