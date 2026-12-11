// Formats a byte count for display: "812 KB" / "812 Ko", "11.7 MB" / "11,7 Mo".
// Uses decimal units (1 KB = 1000 bytes), like most upload forms and file
// managers on phones. A non-breaking space keeps "812" and "KB" on one line.

const UNITS = {
  en: { B: "B", KB: "KB", MB: "MB" },
  fr: { B: "o", KB: "Ko", MB: "Mo" },
};

export function formatSize(bytes, locale) {
  const units = UNITS[locale] ?? UNITS.en;
  const number = (value, digits) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);

  if (bytes < 1000) return `${number(bytes, 0)} ${units.B}`;
  if (bytes < 1000 * 1000) return `${number(bytes / 1000, 0)} ${units.KB}`;
  return `${number(bytes / (1000 * 1000), 1)} ${units.MB}`;
}
