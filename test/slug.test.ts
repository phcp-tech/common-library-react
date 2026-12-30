import { describe, expect, it } from "vitest";
import { slugifyHeading } from "../src/markdown/slug";

describe("slugifyHeading", () => {
  it("lower-cases and joins words and punctuation with single hyphens", () => {
    expect(slugifyHeading("1. Fix: v0.1.2, now!")).toBe("1-fix-v0-1-2-now");
  });

  it("keeps non-Latin letters", () => {
    expect(slugifyHeading("2. 页面异常，或报错")).toBe("2-页面异常-或报错");
  });

  it("returns an empty string when nothing is left", () => {
    expect(slugifyHeading("...")).toBe("");
  });
});
