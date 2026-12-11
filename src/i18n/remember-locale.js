// Browser-only: saves the language the user picked, so proxy.js sends them
// to the same language next time they open "/".
import { localeCookie } from "./config";

const ONE_YEAR = 60 * 60 * 24 * 365;

export function rememberLocale(locale) {
  document.cookie = `${localeCookie}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}