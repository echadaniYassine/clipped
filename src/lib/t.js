// Replaces {placeholders} in a dictionary string: t("{count} files", { count: 3 }).
export function t(template, values = {}) {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match
  );
}