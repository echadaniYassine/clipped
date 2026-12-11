// Is this an iPhone-style HEIC/HEIF photo? Checked by type AND by name,
// because Windows often gives .heic files an empty type.
// Pure function: safe to import from the page, it doesn't load the decoder.
export const HEIC_ACCEPT = ["image/heic", "image/heif", ".heic", ".heif"];

export function isHeic(file) {
  return /^image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name);
}