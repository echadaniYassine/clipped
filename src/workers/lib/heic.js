// HEIC/HEIF decoding for the workers.
//
// Only Safari can open HEIC natively. Elsewhere we decode with libheif
// (libheif-js, LGPL-3.0), compiled to WebAssembly. It's about 2 MB, so it
// is loaded with a dynamic import(): its own file, fetched only the first
// time someone adds a HEIC photo. Like everything else, it runs in this
// browser: the photo is never sent anywhere.
import { isHeic } from "../../lib/heic-file";

const decodeError = () => Object.assign(new Error("decode"), { code: "decode" });

let libheifPromise = null;
function loadLibheif() {
  libheifPromise ??= import("libheif-js/libheif-wasm/libheif-bundle.mjs").then((module) => module.default());
  return libheifPromise;
}

// Can the browser decode it by itself? (Safari 17+: yes.)
async function decodesNatively(file) {
  try {
    (await createImageBitmap(file)).close();
    return true;
  } catch {
    return false;
  }
}

// Full-size ImageBitmap of the main photo, rotated the right way up
// (libheif applies the HEIC's own rotation and mirroring).
export async function decodeHeic(file) {
  const libheif = await loadLibheif();
  const decoder = new libheif.HeifDecoder();
  let images;
  try {
    images = decoder.decode(new Uint8Array(await file.arrayBuffer()));
  } catch {
    throw decodeError();
  }
  if (!images?.length) throw decodeError();
  try {
    // Live Photos and bursts can hold several images: take the primary one.
    const image = images.find((candidate) => candidate.is_primary()) ?? images[0];
    const width = image.get_width();
    const height = image.get_height();
    const imageData = new ImageData(width, height);
    await new Promise((resolve, reject) => {
      image.display(imageData, (result) => (result ? resolve() : reject(decodeError())));
    });
    return await createImageBitmap(imageData);
  } finally {
    for (const image of images) image.free();
  }
}

// Returns something createImageBitmap() can read: the file itself, or for
// a HEIC the browser can't open, a high-quality JPEG copy (quality 0.95).
// The copy is a few MB instead of ~40 MB of raw pixels, so several photos
// can wait in memory while the size search runs.
export async function toDecodable(file) {
  if (!isHeic(file) || (await decodesNatively(file))) return file;
  const bitmap = await decodeHeic(file);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.95 });
  canvas.width = 0;
  canvas.height = 0;
  return blob;
}

// For the Convert tool: a full-quality bitmap, with no JPEG step in between.
export async function toBitmap(file) {
  if (!isHeic(file) || (await decodesNatively(file))) {
    return createImageBitmap(file, { imageOrientation: "from-image" });
  }
  return decodeHeic(file);
}