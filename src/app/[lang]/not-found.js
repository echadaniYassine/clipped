// 404, rendered inside the [lang] layout. Restyled from the approved Figma frame later.
import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";

export default async function NotFound() {
  const locale = await getLocale();
  const { notFound } = await getDictionary();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-16">
      <p className="text-sm font-semibold text-muted">404</p>
      <h1 className="text-4xl font-bold">{notFound.title}</h1>
      <p className="text-muted">{notFound.body}</p>
      <Link href={`/${locale}`} className="font-medium text-brand underline-offset-4 hover:underline">
        {notFound.home}
      </Link>
    </main>
  );
}
