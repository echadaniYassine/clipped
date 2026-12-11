// Top navigation of the Home page, from the Figma "Nav" frame.
import Link from "next/link";
import LanguageToggle from "@/components/LanguageToggle";
import ThemeToggle from "@/components/ThemeToggle";
import LogoMark from "@/components/ui/LogoMark";

export default function SiteHeader({ locale, dict }) {
  return (
    <header className="mx-auto flex w-full max-w-[90rem] items-center justify-between gap-4 px-5 py-4 sm:px-10 sm:py-6 xl:px-20">
      <Link
        href={`/${locale}`}
        aria-label={dict.nav.home}
        className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        <LogoMark />
        <span className="text-[1.375rem] leading-8 font-bold tracking-[-0.02em]">Clipped</span>
      </Link>
      <nav aria-label={dict.nav.main} className="hidden md:block">
        <ul className="flex items-center gap-8 font-medium text-muted">
          <li>
            <a href={`/${locale}#how`} className="rounded hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
              {dict.nav.how}
            </a>
          </li>
        </ul>
      </nav>
      <div className="flex items-center gap-3">
        <LanguageToggle current={locale} label={dict.nav.languageLabel} />
        <ThemeToggle label={dict.nav.darkTheme} />
      </div>
    </header>
  );
}
