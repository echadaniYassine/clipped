// Privacy page: what happens to your images and what is stored. Every claim
// here was checked on the production build (Network tab, Cache Storage).
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

const SECTIONS = ["images", "downloads", "stored", "tracking", "model"];

export async function generateMetadata() {
  const dict = await getDictionary();
  return { title: dict.privacy.metaTitle, description: dict.privacy.intro };
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const { privacy } = dict;
  return (
    <>
      <SiteHeader locale={locale} dict={dict} />
      <main className="mx-auto w-full max-w-3xl px-5 pt-8 pb-20 sm:px-10">
        <h1 className="text-[2.5rem] leading-[2.75rem] font-bold tracking-hero">{privacy.title}</h1>
        <p className="mt-3 text-sm text-muted">{privacy.updated}</p>
        <p className="mt-6 text-lg leading-7 text-muted">{privacy.intro}</p>
        {SECTIONS.map((key) => (
          <section key={key} className="mt-10">
            <h2 className="text-xl leading-7 font-semibold">{privacy[`${key}Title`]}</h2>
            <p className="mt-3 leading-7">{privacy[`${key}Body`]}</p>
          </section>
        ))}
      </main>
      <SiteFooter locale={locale} dict={dict} />
    </>
  );
}
