"use client";
// Turns the worker's result into ImageBitmaps the canvases can draw quickly:
// the original photo, the cut-out with and without Edge refine, and the mask.
import { useEffect, useState } from "react";
import { buildLayers } from "@/lib/compose";

const toBitmap = (pixels, width, height) => createImageBitmap(new ImageData(pixels, width, height));

export function useLayers(result) {
  const [layers, setLayers] = useState(null);

  useEffect(() => {
    if (!result) return undefined;
    let cancelled = false;
    const { width, height, original } = result;
    const { raw, mask, refined } = buildLayers(result);
    Promise.all([
      toBitmap(original, width, height),
      toBitmap(raw, width, height),
      refined ? toBitmap(refined, width, height) : null,
      toBitmap(mask, width, height),
    ]).then(([originalBitmap, rawBitmap, refinedBitmap, maskBitmap]) => {
      const next = { width, height, original: originalBitmap, raw: rawBitmap, refined: refinedBitmap, mask: maskBitmap };
      if (cancelled) closeAll(next);
      else setLayers(next);
    });
    return () => {
      cancelled = true;
    };
  }, [result]);

  // Free the previous bitmaps when new ones replace them or the editor closes.
  useEffect(() => () => layers && closeAll(layers), [layers]);

  return result ? layers : null;
}

function closeAll(layers) {
  for (const key of ["original", "raw", "refined", "mask"]) layers[key]?.close();
}
