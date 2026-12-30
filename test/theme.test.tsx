import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { ThemeContext, useTheme, useThemeContext } from "../src/theme/index";

const KEY = "app-theme-mode";
const isDarkPage = () => document.documentElement.classList.contains("theme-dark");

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove("theme-dark");
});

describe("useTheme", () => {
  it("is light by default and stores nothing before a choice", () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current.isDarkMode).toBe(false);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("changes the state, the class and the stored preference together", () => {
    const { result } = renderHook(() => useTheme());

    act(() => result.current.setIsDarkMode(true));
    expect([result.current.isDarkMode, isDarkPage(), localStorage.getItem(KEY)]).toEqual([true, true, "dark"]);

    act(() => result.current.setIsDarkMode(false));
    expect([result.current.isDarkMode, isDarkPage(), localStorage.getItem(KEY)]).toEqual([false, false, "light"]);
  });

  it("restores a stored dark theme, also in StrictMode", () => {
    localStorage.setItem(KEY, "dark");
    const { result } = renderHook(() => useTheme(), { wrapper: StrictMode });

    expect(result.current.isDarkMode).toBe(true);
    expect(isDarkPage()).toBe(true);
  });

  it("renders light first, so the markup matches the prerendered HTML", () => {
    localStorage.setItem(KEY, "dark");
    const Probe = () => <p>{String(useTheme().isDarkMode)}</p>;

    expect(renderToString(<Probe />)).toBe("<p>false</p>");
  });

  it("works when the browser storage is not available", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    const { result } = renderHook(() => useTheme());

    act(() => result.current.setIsDarkMode(true));
    expect(result.current.isDarkMode).toBe(true);
    expect(isDarkPage()).toBe(true);
  });
});

describe("useThemeContext", () => {
  it("returns the theme of the provider", () => {
    const theme = { isDarkMode: true, setIsDarkMode: () => {} };
    const { result } = renderHook(() => useThemeContext(), {
      wrapper: ({ children }) => <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>,
    });

    expect(result.current).toBe(theme);
  });

  it("throws without a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useThemeContext())).toThrow("ThemeContext.Provider");
  });
});
