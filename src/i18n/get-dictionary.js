// Server-only helper: loads the dictionary for the current [lang] segment.
// `next/root-params` gives Server Components the value of [lang] without
// passing it down as a prop. Importing it in a Client Component fails the build,
// so this file can never end up in the browser bundle.
import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale } from "./config";

const dictionaries = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  fr: () => import("./dictionaries/fr.json").then((m) => m.default),
};

export async function getLocale() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return locale;
}

export async function getDictionary() {
  const locale = await getLocale();
  return dictionaries[locale]();
}
