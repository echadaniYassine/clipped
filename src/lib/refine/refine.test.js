import { describe, expect, it } from "vitest";
import { boxMean } from "./box-mean";
import { decontaminate } from "./decontaminate";
import { guidedFilterColor } from "./guided-filter";
import { refineEdges, softBounds } from "./edge-refine";

// Small deterministic pseudo-random generator, so tests never flake.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

describe("boxMean", () => {
  it("averages a 3×3 window and clips at the borders", () => {
    const src = Float32Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const out = boxMean(src, 3, 3, 1);
    expect(out[4]).toBeCloseTo(5); // centre: mean of all nine
    expect(out[0]).toBeCloseTo((1 + 2 + 4 + 5) / 4); // corner: four pixels
  });
});

describe("guidedFilterColor", () => {
  it("keeps a constant mask constant", () => {
    const W = 20, H = 20, N = W * H, rand = rng(1);
    const I = [0, 1, 2].map(() => Float32Array.from({ length: N }, rand));
    const p = new Float32Array(N).fill(0.7);
    const q = guidedFilterColor(I, p, W, H, 4, 1e-3);
    for (const v of q) expect(v).toBeCloseTo(0.7, 4);
  });
});

describe("decontaminate", () => {
  it("recovers the foreground colour of a blended edge pixel", () => {
    // Left half: blue background. Right half: red foreground.
    // One column in the middle is 50% red over blue.
    const W = 41, H = 5, N = W * H;
    const I = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
    const alpha = new Float32Array(N);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const a = x < 20 ? 0 : x === 20 ? 0.5 : 1;
        alpha[i] = a;
        I[0][i] = a * 1; // red foreground
        I[2][i] = (1 - a) * 1; // blue background
      }
    }
    const C = decontaminate(I, alpha, W, H);
    const edge = 2 * W + 20;
    expect(C[0][edge]).toBeCloseTo(1, 5); // red restored
    expect(C[2][edge]).toBeCloseTo(0, 5); // blue removed
  });
});

describe("refineEdges", () => {
  it("only changes partly transparent pixels", () => {
    const W = 120, H = 90, N = W * H, rand = rng(7);
    const rgba = Uint8ClampedArray.from({ length: N * 4 }, () => Math.floor(rand() * 256));
    const alpha = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const x = i % W;
      alpha[i] = x < 50 ? 0 : x > 70 ? 255 : Math.floor(rand() * 256);
    }
    const out = refineEdges(rgba, alpha, W, H);
    for (let i = 0; i < N; i++) {
      const a = alpha[i] / 255;
      if (a > 0.02 && a < 0.98) continue;
      expect(out[4 * i + 3]).toBe(alpha[i]);
      expect(out[4 * i]).toBe(rgba[4 * i]);
    }
  });

  it("gives the same result on the cropped box as on the whole image", () => {
    const W = 300, H = 220, N = W * H, rand = rng(42);
    const rgba = Uint8ClampedArray.from({ length: N * 4 }, () => Math.floor(rand() * 256));
    const alpha = new Uint8Array(N);
    // A soft blob in the middle, solid elsewhere.
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x - 160, y - 110);
        alpha[y * W + x] = d < 40 ? 255 : d < 55 ? Math.floor(rand() * 256) : 0;
      }
    }
    const cropped = refineEdges(rgba, alpha, W, H);
    const full = refineEdges(rgba, alpha, W, H, { crop: false });
    let maxDiff = 0;
    for (let i = 0; i < cropped.length; i++) maxDiff = Math.max(maxDiff, Math.abs(cropped[i] - full[i]));
    expect(maxDiff).toBeLessThanOrEqual(1); // float rounding only

    // In strips (here 7 rows high, to cross many strip edges): same result.
    const strips = refineEdges(rgba, alpha, W, H, { stripRows: 7 });
    let stripDiff = 0;
    for (let i = 0; i < strips.length; i++) stripDiff = Math.max(stripDiff, Math.abs(strips[i] - full[i]));
    expect(stripDiff).toBeLessThanOrEqual(1);
  });

  it("returns the raw cut-out when nothing is soft", () => {
    const alpha = Uint8Array.from([0, 255, 255, 0]);
    expect(softBounds(alpha, 2, 2)).toBeNull();
    const out = refineEdges(new Uint8ClampedArray(16).fill(9), alpha, 2, 2);
    expect([...out]).toEqual([9, 9, 9, 0, 9, 9, 9, 255, 9, 9, 9, 255, 9, 9, 9, 0]);
  });
});
