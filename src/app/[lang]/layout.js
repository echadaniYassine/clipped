// Root layout. It lives inside [lang], so every page gets its language from the
// URL, and <html lang> always matches the page (/en -> "en", /fr -> "fr").
import { Geist, Geist_Mono } from "next/font/google";
import { lang } from "next/root-params";
import { locales, defaultLocale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { THEME_SCRIPT } from "@/lib/theme";
import RegisterServiceWorker from "@/components/site/RegisterServiceWorker";
import "../globals.css";

// next/font downloads the fonts at build time and serves them from our own
// domain: no request to Google from the visitor's browser. Geist is OFL-licensed.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

// The site's address for canonical and hreflang links: NEXT_PUBLIC_SITE_URL if
// set, else the production domain Vercel provides at build time, else localhost.
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

// Build-time: prerender one static version of the site per language.
export async function generateStaticParams() {
  return locales.map((locale) => ({ lang: locale }));
}

// <title>, description and hreflang alternates, per language.
export async function generateMetadata() {
  const dict = await getDictionary();
  return {
    metadataBase: new URL(SITE_URL),
    title: dict.meta.title,
    description: dict.meta.description,
    alternates: {
      canonical: `/${await lang()}`,
      languages: {
        ...Object.fromEntries(locales.map((l) => [l, `/${l}`])),
        "x-default": `/${defaultLocale}`,
      },
    },
  };
}

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    // suppressHydrationWarning: the head script may add data-theme to <html>
    // before React hydrates, and that difference is expected.
    <html lang={locale} className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies a saved light/dark choice before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="sr-only rounded-full bg-ink font-medium text-surface focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:px-5 focus:py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {dict.nav.skip}
        </a>
        <div id="content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </div>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
