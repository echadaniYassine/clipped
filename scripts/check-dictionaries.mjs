// Fails (exit code 1) if a dictionary is missing a key that en.json has (or has
// an extra one), or if any value is empty. Runs before every `npm run build`.
//
// Plural objects such as { "one": "...", "other": "..." } count as ONE key,
// because each language needs its own forms: English uses one/other, French
// uses one/many/other. Each plural object must have "other"
// (the fallback in lib/plural.js) and only real plural category names.
import { readFileSync } from "node:fs";

import { locales as LOCALES } from "../src/i18n/config.js";
const CATEGORIES = new Set(["zero", "one", "two", "few", "many", "other"]);

const dir = new URL("../src/i18n/dictionaries/", import.meta.url);
const load = (name) => JSON.parse(readFileSync(new URL(`${name}.json`, dir), "utf8"));

const isPlural = (value) =>
  value && typeof value === "object" && Object.keys(value).some((key) => CATEGORIES.has(key));

function flatten(obj, prefix = "") {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !isPlural(value)) return flatten(value, path);
    return [[path, value]];
  });
}

const dicts = Object.fromEntries(LOCALES.map((locale) => [locale, new Map(flatten(load(locale)))]));
const problems = [];
const filled = (value) => typeof value === "string" && value.trim() !== "";

for (const locale of LOCALES.slice(1)) {
  for (const key of dicts.en.keys()) if (!dicts[locale].has(key)) problems.push(`missing in ${locale}.json: ${key}`);
  for (const key of dicts[locale].keys()) if (!dicts.en.has(key)) problems.push(`not in en.json: ${locale}.json ${key}`);
}

for (const locale of LOCALES) {
  for (const [key, value] of dicts[locale]) {
    if (isPlural(value)) {
      if (!filled(value.other)) problems.push(`plural without "other" in ${locale}.json: ${key}`);
      for (const [category, form] of Object.entries(value)) {
        if (!CATEGORIES.has(category)) problems.push(`unknown plural form in ${locale}.json: ${key}.${category}`);
        else if (!filled(form)) problems.push(`empty in ${locale}.json: ${key}.${category}`);
      }
    } else if (!filled(value)) {
      problems.push(`empty in ${locale}.json: ${key}`);
    }
  }
}

if (problems.length) {
  console.error(`Dictionary check failed:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`Dictionaries OK: ${dicts.en.size} keys in ${LOCALES.join(", ")}.`);