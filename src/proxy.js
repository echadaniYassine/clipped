// Proxy (called "middleware" before Next.js 16) runs on the server before a
// route renders. Here it has one job: if the URL has no language prefix
// (e.g. "/" or "/tools/merge"), redirect to "/en/..." or "/fr/...".
import { NextResponse } from "next/server";
import Negotiator from "negotiator";
import { match } from "@formatjs/intl-localematcher";
import { locales, defaultLocale, localeCookie, hasLocale } from "@/i18n/config";

function pickLocale(request) {
  // 1. The language the user chose with the EN | FR toggle wins.
  const saved = request.cookies.get(localeCookie)?.value;
  if (hasLocale(saved)) return saved;

  // 2. Otherwise, the browser's language (Accept-Language header).
  const headers = { "accept-language": request.headers.get("accept-language") ?? "" };
  const languages = new Negotiator({ headers }).languages();
  try {
    return match(languages, locales, defaultLocale);
  } catch {
    // match() throws on malformed language tags such as "*".
    return defaultLocale;
  }
}

export function proxy(request) {
  const { pathname } = request.nextUrl;

  const hasPrefix = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  );
  if (hasPrefix) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next.js internals and any path with a file extension
  // (favicon.ico, images in /public, etc.).
  matcher: ["/((?!_next|.*\\..*).*)"],
};