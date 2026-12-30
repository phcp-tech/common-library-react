import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLocale } from "../src/locale/index";

const registry = {
  "en-US": { urlPrefix: "en", bcpPrefix: "en", label: "English" },
  "zh-Hans": { urlPrefix: "zh", bcpPrefix: "zh", label: "简体中文" },
};
const locale = createLocale({ registry, fallback: "en-US" });

beforeEach(() => {
  vi.restoreAllMocks();
  document.cookie = "app_locale=; max-age=0; path=/";
});

describe("createLocale", () => {
  it("lists the locales and their labels", () => {
    expect(locale.localeList).toEqual(["en-US", "zh-Hans"]);
    expect(locale.localeLabels["zh-Hans"]).toBe("简体中文");
  });

  it.each([
    ["zh", "zh-Hans"],
    ["zh-TW", "zh-Hans"],
    ["EN-gb", "en-US"],
    ["fr-FR", "en-US"],
    ["", "en-US"],
    [null, "en-US"],
    [undefined, "en-US"],
  ])("turns %s into %s", (value, expected) => {
    expect(locale.toSupportedLocale(value)).toBe(expected);
  });

  it("prefers the cookie, then the browser language, then the fallback", () => {
    const languages = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR", "zh-CN"]);
    expect(locale.getInitialLocale()).toBe("en-US");

    languages.mockReturnValue(["zh-CN"]);
    expect(locale.getInitialLocale()).toBe("zh-Hans");

    locale.setLocaleCookie("en-US");
    expect(locale.getInitialLocale()).toBe("en-US");
  });

  it.each(["fr-FR", "%E0%A4%A"])("ignores the cookie value %s", (value) => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["zh-CN"]);
    document.cookie = `app_locale=${value}; path=/`;

    expect(locale.getInitialLocale()).toBe("zh-Hans");
  });

  it("uses the given cookie name", () => {
    const other = createLocale({ registry, fallback: "en-US", cookieKey: "other_locale" });
    other.setLocaleCookie("zh-Hans");

    expect(document.cookie).toContain("other_locale=zh-Hans");
    expect(other.getInitialLocale()).toBe("zh-Hans");
    expect(locale.getInitialLocale()).toBe("en-US");
    document.cookie = "other_locale=; max-age=0; path=/";
  });

  it("builds the home URL with or without a slash at the end", () => {
    expect(locale.getLocaleHref("zh-Hans")).toBe("/zh/");
    expect(createLocale({ registry, fallback: "en-US", trailingSlash: false }).getLocaleHref("zh-Hans")).toBe("/zh");
  });

  it.each([
    ["/zh/page", "zh-Hans", true],
    ["/ZH", "zh-Hans", true],
    ["/zhongwen", "en-US", false],
    ["/fr/page", "en-US", false],
    ["/", "en-US", false],
  ])("reads the locale of the path %s", (path, expected, isPrefix) => {
    expect(locale.getLocaleFromPath(path)).toBe(expected);
    expect(locale.isLocalePrefix(path.split("/")[1])).toBe(isPrefix);
  });

  it.each([
    ["/en/docs/mcp", "/zh/docs/mcp"],
    ["/en/", "/zh/"],
    ["/en", "/zh"],
    ["/fr/terms", "/zh/terms"],
    ["/", "/zh"],
  ])("switches %s to %s", (path, expected) => {
    expect(locale.switchLocalePath(path, "zh-Hans")).toBe(expected);
  });
});
