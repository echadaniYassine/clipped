// Home, from the approved Figma frames "Home — Desktop/Mobile — Light/Dark".
import { Lock, Maximize, PencilLine } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import HeroScene from "@/components/home/HeroScene";
import DropZone from "@/components/home/DropZone";
import ChooseButton from "@/components/home/ChooseButton";
import PhoneNotice from "@/components/home/PhoneNotice";

const FACTS = [
  { key: "fact1", Icon: Lock, tile: "bg-brand-soft text-brand" },
  { key: "fact2", Icon: Maximize, tile: "bg-coral-soft text-coral" },
  { key: "fact3", Icon: PencilLine, tile: "bg-cyan-soft text-cyan" },
];

export default async function HomePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const { home } = dict;
  return (
    <>
      <SiteHeader locale={locale} dict={dict} />
      <main className="mx-auto w-full max-w-[90rem] overflow-x-clip">
        <section className="flex flex-col items-center gap-16 px-5 pt-8 pb-12 sm:px-10 lg:flex-row lg:pt-12 lg:pb-16 xl:px-20">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-6">
            <p className="flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-2 text-sm font-medium text-brand">
              <Lock aria-hidden="true" className="size-4" />
              {home.pill}
            </p>
            <h1 className="max-w-[37.5rem] text-hero-sm font-bold tracking-hero sm:text-hero">
              {home.titleStart}
              <span className="text-brand">{home.titleBrand}</span>
              {home.titleMiddle}
              <span className="text-coral">{home.titleCoral}</span>
              {home.titleEnd}
            </h1>
            <p className="max-w-[35rem] text-lg leading-7 text-muted sm:text-xl sm:leading-[1.875rem]">{home.lead}</p>
            <PhoneNotice title={home.phoneTitle} body={home.phoneBody} />
            <ChooseButton>{home.choose}</ChooseButton>
            <p className="max-w-[32.5rem] text-sm text-muted">{home.hint}</p>
          </div>
          {/* On small screens the same scene, scaled down (its layout box is fixed). */}
          <div className="mx-auto h-[18.5rem] w-[21rem] sm:h-[24.5rem] sm:w-[28.125rem] md:h-auto md:w-auto">
            <div className="origin-top-left translate-x-5 scale-[0.56] sm:translate-x-0 sm:scale-75 md:scale-100">
              <HeroScene label={home.sceneLabel} />
            </div>
          </div>
        </section>

        <section className="px-5 pb-16 sm:px-10 xl:px-20">
          <DropZone locale={locale} dict={dict} />
        </section>

        <section id="how" aria-labelledby="how-title" className="scroll-mt-6 px-5 pb-20 sm:px-10 xl:px-20">
          <h2 id="how-title" className="sr-only">
            {home.factsTitle}
          </h2>
          <ul className="grid gap-6 md:grid-cols-3">
            {FACTS.map(({ key, Icon, tile }) => (
              <li
                key={key}
                className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-6 transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-line-strong hover:shadow-xl hover:shadow-black/5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span className={`w-fit rounded-xl p-2.5 ${tile}`}>
                  <Icon aria-hidden="true" className="size-[1.375rem]" />
                </span>
                <h3 className="text-xl leading-7 font-semibold">{home[`${key}Title`]}</h3>
                <p className="text-muted">{home[`${key}Body`]}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter locale={locale} dict={dict} />
    </>
  );
}
