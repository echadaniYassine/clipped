// Picks the right plural form for a count, using the language's own rules
// (Intl.PluralRules): in French 0 and 1 are singular, in English only 1 is.
// forms looks like { one: "{count} image", other: "{count} images" }.
import { t } from "./t";

export function plural(forms, count, locale, values = {}) {
  const category = new Intl.PluralRules(locale).select(count);
  return t(forms[category] ?? forms.other, { count, ...values });
}
