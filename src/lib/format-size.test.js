import { describe, expect, it } from "vitest";
import { formatSize } from "./format-size";

const nbsp = " ";

describe("formatSize", () => {
  it("uses MB / KB in English", () => {
    expect(formatSize(11_700_000, "en")).toBe(`11.7${nbsp}MB`);
    expect(formatSize(812_000, "en")).toBe(`812${nbsp}KB`);
  });

  it("uses Mo / Ko and a decimal comma in French", () => {
    expect(formatSize(11_700_000, "fr")).toBe(`11,7${nbsp}Mo`);
    expect(formatSize(812_000, "fr")).toBe(`812${nbsp}Ko`);
  });
});
