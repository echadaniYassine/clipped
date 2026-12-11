import { describe, expect, it } from "vitest";
import { buildLayers, fitLongSide } from "./compose";

describe("fitLongSide", () => {
  it("keeps sizes that already fit", () => {
    expect(fitLongSide(800, 600, 1024)).toEqual({ width: 800, height: 600 });
    expect(fitLongSide(800, 600, null)).toEqual({ width: 800, height: 600 });
  });
  it("scales the long side down, keeping the ratio", () => {
    expect(fitLongSide(4032, 3024, 2048)).toEqual({ width: 2048, height: 1536 });
    expect(fitLongSide(3000, 6000, 1000)).toEqual({ width: 500, height: 1000 });
  });
});

describe("buildLayers", () => {
  it("puts the mask in the alpha of the cut-out and draws it grey in the mask view", () => {
    const original = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]);
    const alpha = new Uint8Array([0, 200]);
    const { raw, mask, refined } = buildLayers({ width: 2, height: 1, original, alpha, refined: null });
    expect([...raw]).toEqual([10, 20, 30, 0, 40, 50, 60, 200]);
    expect([...mask]).toEqual([0, 0, 0, 255, 200, 200, 200, 255]);
    expect(refined).toBe(null);
    expect([...original]).toEqual([10, 20, 30, 255, 40, 50, 60, 255]); // not modified
  });
});
