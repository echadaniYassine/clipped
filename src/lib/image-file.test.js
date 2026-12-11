import { describe, expect, it } from "vitest";
import { isSupportedImage } from "./image-file";

const file = (name, type) => ({ name, type });

describe("isSupportedImage", () => {
  it("accepts JPG, PNG, WebP and HEIC", () => {
    expect(isSupportedImage(file("a.jpg", "image/jpeg"))).toBe(true);
    expect(isSupportedImage(file("a.png", "image/png"))).toBe(true);
    expect(isSupportedImage(file("a.webp", "image/webp"))).toBe(true);
    expect(isSupportedImage(file("IMG_1.HEIC", ""))).toBe(true);
  });
  it("rejects other files", () => {
    expect(isSupportedImage(file("a.gif", "image/gif"))).toBe(false);
    expect(isSupportedImage(file("a.pdf", "application/pdf"))).toBe(false);
    expect(isSupportedImage(null)).toBe(false);
  });
});
