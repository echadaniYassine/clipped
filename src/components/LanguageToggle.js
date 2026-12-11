"use client";
// Client Component ("use client"): it needs the current URL (usePathname) and
// writes a cookie in the browser, which a Server Component can't do.
// It swaps the language prefix in the URL (/en/x <-> /fr/x) and remembers the
// choice in the NEXT_LOCALE cookie that proxy.js reads.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, localeLabels } from "@/i18n/config";
import { rememberLocale } from "@/i18n/remember-locale";

export default function LanguageToggle({ current, label }) {
  const pathname = usePathname();
  const rest = pathname.replace(new RegExp(`^/(${locales.join("|")})(?=/|$)`), "");

  return (
    <nav aria-label={label} className="flex items-center rounded-full border border-line bg-surface p-1 text-sm font-medium">
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <Link
            key={locale}
            href={`/${locale}${rest}`}
            hrefLang={locale}
            lang={locale}
            aria-current={active ? "true" : undefined}
            onClick={() => rememberLocale(locale)}
            className={`flex min-h-9 min-w-11 items-center justify-center rounded-full px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              active ? "bg-ink text-surface" : "text-muted hover:text-ink"
            }`}
          >
            {localeLabels[locale]}
          </Link>
        );
      })}
    </nav>
  );
}