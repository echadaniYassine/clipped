// Placeholder home page for milestone 0. It only proves that routing, i18n,
// tokens and the theme/language switches work. The real Home is built from
// the approved Figma frames.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import LanguageToggle from "@/components/LanguageToggle";
import ThemeToggle from "@/components/ThemeToggle";

export default async function HomePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-16">
      <div className="flex items-center gap-3">
        <LanguageToggle current={locale} label={dict.nav.languageLabel} />
        <ThemeToggle label={dict.nav.darkTheme} />
      </div>
      <h1 className="text-4xl font-bold">{dict.home.title}</h1>
      <p className="text-muted">{dict.home.placeholder}</p>
    </main>
  );
}
