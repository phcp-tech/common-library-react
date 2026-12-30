/**
 * Dark mode: the stored preference, the class on <html> and the context that passes both on.
 *
 * The site keeps its colours (CSS variables under `.theme-dark`), its button, and an inline script in
 * index.html that sets the class before the first paint. That script uses the same two names as this
 * file: the localStorage key "app-theme-mode" and the class "theme-dark" (see README).
 */
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "app-theme-mode";
const DARK_CLASS = "theme-dark";

export type ThemeContextType = {
  isDarkMode: boolean;
  /** Changes the theme, the class on <html> and the stored preference. */
  setIsDarkMode: (isDark: boolean) => void;
};

function readStoredTheme(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dark";
  } catch {
    return false; // Storage can be disabled by privacy settings or an embedded browser.
  }
}

/** The theme state of the app. Call it once, in the root layout, and pass the result to `ThemeContext`. */
export function useTheme(): ThemeContextType {
  // The first render is always light: it must match the prerendered HTML.
  const [isDarkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (!readStoredTheme()) return;
    document.documentElement.classList.add(DARK_CLASS);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
    setDarkMode(true);
  }, []);

  const setIsDarkMode = useCallback((isDark: boolean) => {
    setDarkMode(isDark);
    document.documentElement.classList.toggle(DARK_CLASS, isDark);
    try {
      window.localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
    } catch {
      // The choice then lasts until the page is closed.
    }
  }, []);

  return { isDarkMode, setIsDarkMode };
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/** The theme of the nearest `ThemeContext.Provider`; throws without one. */
export function useThemeContext(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useThemeContext must be used within ThemeContext.Provider");
  return context;
}
