// Class names for the pill buttons from the Figma "Button" component.
// primary = brand fill; ghost = surface with a line-strong border (3:1 for controls).
// Used on <button>, <a> and <label> alike, so it returns a string.
const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-3 font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS = {
  primary: "bg-brand text-brand-ink hover:brightness-110",
  ghost: "border border-line-strong bg-surface text-ink hover:bg-canvas",
};

export function buttonClass(variant = "primary", extra = "") {
  return `${BASE} ${VARIANTS[variant]} ${extra}`.trim();
}

// Round icon buttons (Back, Undo, Theme...): 44 px, surface, line border.
export const iconButtonClass =
  "flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40";
