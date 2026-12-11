// Single source of truth for the languages the site supports.
// Plain JS (no server or client imports), so proxy.js, Server Components
// and Client Components can all import it.

export const locales = ["en", "fr"];
export const defaultLocale = "en";

// Name of the cookie that remembers the language the user picked.
export const localeCookie = "NEXT_LOCALE";

export function hasLocale(value) {
  return locales.includes(value);
}

// Short names shown in the language switch.
export const localeLabels = { en: "EN", fr: "FR" };
