// Footer from the Figma Home frame. Credits the model as its license asks,
// links to the privacy page and says whether Clipped works offline.
import Link from "next/link";
import OfflineStatus from "@/components/site/OfflineStatus";

export default function SiteFooter({ locale, dict }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-7 text-sm text-muted sm:px-10 xl:px-20">
        <p>{dict.footer.credit}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <OfflineStatus dict={dict.footer} />
          <Link
            href={`/${locale}/privacy`}
            className="rounded font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            {dict.footer.privacy}
          </Link>
        </div>
      </div>
    </footer>
  );
}
