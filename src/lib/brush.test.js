import { describe, expect, it } from "vitest";
import { BRUSH_MAX, BRUSH_MIN, stampsBetween, stepSize } from "./brush";

describe("stampsBetween", () => {
  it("spaces stamps at most a quarter of the brush size apart", () => {
    const points = stampsBetween({ x: 0, y: 0 }, { x: 100, y: 0 }, 40);
    expect(points).toHaveLength(10);
    expect(points.at(-1)).toEqual({ x: 100, y: 0 });
  });
  it("still stamps once when the pointer did not move", () => {
    expect(stampsBetween({ x: 5, y: 5 }, { x: 5, y: 5 }, 40)).toEqual([{ x: 5, y: 5 }]);
  });
});

describe("stepSize", () => {
  it("grows and shrinks within the limits", () => {
    expect(stepSize(56, 1)).toBeGreaterThan(56);
    expect(stepSize(56, -1)).toBeLessThan(56);
    expect(stepSize(BRUSH_MAX, 1)).toBe(BRUSH_MAX);
    expect(stepSize(BRUSH_MIN, -1)).toBe(BRUSH_MIN);
  });
});
