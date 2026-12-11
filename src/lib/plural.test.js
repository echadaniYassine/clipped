import { describe, expect, it } from "vitest";
import { plural } from "./plural";

const images = { one: "{count} image", other: "{count} images" };

describe("plural", () => {
  it("treats only 1 as singular in English", () => {
    expect([0, 1, 2].map((n) => plural(images, n, "en"))).toEqual(["0 images", "1 image", "2 images"]);
  });

  it("treats 0 and 1 as singular in French", () => {
    expect([0, 1, 2].map((n) => plural(images, n, "fr"))).toEqual(["0 image", "1 image", "2 images"]);
  });
});
