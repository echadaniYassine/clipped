// "Edge refine" = the gentle0 chain chosen in the milestone 1 benchmark
// (all 35 test images scored 3–4 out of 4):
//   1. colour guided filter on the alpha (r = 8, eps = 1e-3),
//   2. colour decontamination,
//   3. keep the result ONLY on pixels the model left partly transparent
//      (0.02 < raw alpha < 0.98). Everywhere else the raw alpha and the
//      original colours stay, so solid areas are never damaged.
//
// Speed-up (not in the benchmark): the chain only changes pixels inside the
// bounding box of the soft pixels, and every step only looks MARGIN px away
// (guided filter 2·r, then decontamination 20 px). So it runs on that box plus
// the margin instead of the whole photo. The result is identical (see tests).
//
// Memory (milestone 5): the guided filter holds about 30 float arrays at once,
// so on a 52-megapixel photo one pass needed about 12 GB. The box is now done
// in strips of STRIP_ROWS rows, each read with MARGIN extra rows above and below
// and only its own rows written: identical result, bounded memory.
import { guidedFilterColor } from "./guided-filter";
import { decontaminate, DECON_RADIUS } from "./decontaminate";

export const GF_RADIUS = 8;
export const GF_EPS = 1e-3;
export const MARGIN = 2 * GF_RADIUS + DECON_RADIUS + 4;
export const STRIP_ROWS = 512;

const isSoft = (a) => a > 0.02 && a < 0.98;

// Bounding box of the soft pixels, or null if there are none.
export function softBounds(alpha, W, H) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) {
    const o = y * W;
    for (let x = 0; x < W; x++) {
      if (!isSoft(alpha[o + x] / 255)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}

// rgba: Uint8ClampedArray (W·H·4), the original photo.
// alpha: Uint8Array or Uint8ClampedArray (W·H), the raw model mask.
// Returns a new Uint8ClampedArray (W·H·4): refined colours + refined alpha.
// options.crop = false runs on the whole photo in one piece (used by the tests);
// options.stripRows changes the strip height (tests use small strips).
export function refineEdges(rgba, alpha, W, H, { crop = true, stripRows = STRIP_ROWS } = {}) {
  const out = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    out[4 * i] = rgba[4 * i];
    out[4 * i + 1] = rgba[4 * i + 1];
    out[4 * i + 2] = rgba[4 * i + 2];
    out[4 * i + 3] = alpha[i];
  }
  const box = softBounds(alpha, W, H);
  if (!box) return out;

  const bx0 = crop ? Math.max(0, box.x0 - MARGIN) : 0;
  const bx1 = crop ? Math.min(W - 1, box.x1 + MARGIN) : W - 1;
  // Rows that may change: the soft rows (all rows when not cropping).
  const rowStart = crop ? box.y0 : 0;
  const rowEnd = crop ? box.y1 : H - 1;
  const step = crop ? stripRows : H;
  for (let ys = rowStart; ys <= rowEnd; ys += step) {
    const ye = Math.min(rowEnd, ys + step - 1);
    const by0 = crop ? Math.max(0, ys - MARGIN) : 0;
    const by1 = crop ? Math.min(H - 1, ye + MARGIN) : H - 1;
    refineRegion(rgba, alpha, W, out, bx0, bx1, by0, by1, ys, ye);
  }
  return out;
}

// Refines the region [bx0..bx1] × [by0..by1] and writes rows ys..ye of it.
function refineRegion(rgba, alpha, W, out, bx0, bx1, by0, by1, ys, ye) {
  const w = bx1 - bx0 + 1;
  const h = by1 - by0 + 1;
  const n = w * h;

  const I = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const a = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const j = y * w + x;
      const i = (by0 + y) * W + bx0 + x;
      I[0][j] = rgba[4 * i] / 255;
      I[1][j] = rgba[4 * i + 1] / 255;
      I[2][j] = rgba[4 * i + 2] / 255;
      a[j] = alpha[i] / 255;
    }
  }

  const filtered = guidedFilterColor(I, a, w, h, GF_RADIUS, GF_EPS);
  const colors = decontaminate(I, filtered, w, h);

  for (let y = ys - by0; y <= ye - by0; y++) {
    for (let x = 0; x < w; x++) {
      const j = y * w + x;
      if (!isSoft(a[j])) continue;
      const i = (by0 + y) * W + bx0 + x;
      out[4 * i] = Math.round(colors[0][j] * 255);
      out[4 * i + 1] = Math.round(colors[1][j] * 255);
      out[4 * i + 2] = Math.round(colors[2][j] * 255);
      out[4 * i + 3] = Math.round(filtered[j] * 255);
    }
  }
}
