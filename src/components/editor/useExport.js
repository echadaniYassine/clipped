"use client";
// Encodes the export at full (or chosen) size whenever the settings change, so
// the panel can show the real file size, and the Download button saves exactly
// that file. Debounced: a quick series of changes encodes once.
import { useEffect, useState } from "react";
import { drawComposite, fitLongSide } from "@/lib/compose";
import { JPG_FLATTEN } from "@/lib/backgrounds";

export const FORMATS = {
  png: { type: "image/png", ext: "png", label: "PNG" },
  webp: { type: "image/webp", ext: "webp", label: "WebP" },
  jpg: { type: "image/jpeg", ext: "jpg", label: "JPG" },
};
const QUALITY = 0.92; // WebP and JPG
const DEBOUNCE_MS = 350;

export function useExport({ layers, cutout, background, format, longSide }) {
  const [result, setResult] = useState(null); // { key, blob, width, height }

  const target = layers ? fitLongSide(layers.width, layers.height, longSide) : null;
  const key = layers && cutout ? [format, target.width, target.height, background.kind, background.color ?? "", background.bitmap ? 1 : 0, cutout === layers.refined ? "r" : "o"].join("|") : null;

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const canvas = new OffscreenCanvas(target.width, target.height);
      drawComposite(canvas.getContext("2d"), target.width, target.height, {
        cutout,
        original: layers.original,
        background,
        flatten: format === "jpg" ? JPG_FLATTEN : null,
      });
      const { type } = FORMATS[format];
      const blob = await canvas.convertToBlob({ type, quality: QUALITY });
      canvas.width = 0;
      canvas.height = 0;
      if (!cancelled) setResult({ key, blob, ...target });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only a result for the current settings counts; otherwise it is still encoding.
  return result && result.key === key ? result : null;
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// "portrait.jpg" → "portrait-clipped.png"
export function exportName(fileName, ext) {
  const base = (fileName ?? "image").replace(/\.[^.]+$/, "") || "image";
  return `${base}-clipped.${ext}`;
}
