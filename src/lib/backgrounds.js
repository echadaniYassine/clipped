// Background colours you can put behind the subject. These are pixel colours of
// the exported image, not interface colours: they must be the same in the light
// and dark themes, so they are plain values here (the only place they appear),
// and the swatches preview them with the exact same value.
export const BACKGROUND_COLORS = [
  { id: "white", color: "#ffffff" },
  { id: "black", color: "#18181b" },
  { id: "blue", color: "#3b82f6" },
  { id: "coral", color: "#ff6b5b" },
];

// JPG cannot be transparent: a transparent background is exported on white.
export const JPG_FLATTEN = "#ffffff";
