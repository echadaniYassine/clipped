// Which files Clipped opens: JPG, PNG, WebP, and HEIC/HEIF (decoded with libheif).
import { HEIC_ACCEPT, isHeic } from "@/lib/heic-file";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

// For <input accept>: types and extensions (Windows often gives .heic no type).
export const IMAGE_ACCEPT = [...TYPES, ".jpg", ".jpeg", ".png", ".webp", ...HEIC_ACCEPT].join(",");

export function isSupportedImage(file) {
  return Boolean(file) && (TYPES.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name) || isHeic(file));
}
