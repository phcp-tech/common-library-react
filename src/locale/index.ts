/**
 * Locale rules of the sites whose URLs start with a language (`/en/...`, `/zh/...`): which language to
 * show first, the cookie that remembers it, and the URL prefixes.
 *
 * Plain TypeScript without React. The site keeps its registry, texts and routes. Everything here is safe
 * to call during SSR.
 */

/** The languages of a site. The order matters: the first matching `bcpPrefix` wins ("zh-TW" before "zh"). */
export type LocaleRegistry = Record<
  string,
  {
    /** First segment of the URL, lower case, for example "zh". */
    urlPrefix: string;
    /** Start of the browser language tags that select this locale, lower case. */
    bcpPrefix: string;
    /** Name shown in the language menu. */
    label: string;
  }
>;

export type LocaleOptions<R extends LocaleRegistry> = {
  registry: R;
  /** Used when neither the cookie nor the browser names a supported locale. */
  fallback: Extract<keyof R, string>;
  /** Default "app_locale". */
  cookieKey?: string;
  /** Whether the home URL of a locale ends with a slash ("/en/"). Default true. */
  trailingSlash?: boolean;
};

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Returns the locale functions for the languages of one site. */
export function createLocale<const R extends LocaleRegistry>({
  registry,
  fallback,
  cookieKey = "app_locale",
  trailingSlash = true,
}: LocaleOptions<R>) {
  type Locale = Extract<keyof R, string>;

  const localeList = Object.keys(registry) as Locale[];
  const localeLabels = Object.fromEntries(localeList.map((k) => [k, registry[k].label])) as Record<Locale, string>;

  const findByTag = (tag: string) => localeList.find((k) => tag.toLowerCase().startsWith(registry[k].bcpPrefix));
  const findByPrefix = (segment = "") => localeList.find((k) => registry[k].urlPrefix === segment.toLowerCase());

  function readCookie(): Locale | undefined {
    if (typeof document === "undefined") return undefined;
    const entry = document.cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${cookieKey}=`));
    const value = entry?.slice(cookieKey.length + 1).toLowerCase();
    return localeList.find((k) => encodeURIComponent(k).toLowerCase() === value);
  }

  return {
    /** All locales, in the order of the registry. */
    localeList,
    /** Locale → name shown in the language menu. */
    localeLabels,

    /** Turns a URL segment or a language tag into a supported locale. */
    toSupportedLocale: (value?: string | null): Locale => (value && findByTag(value)) || fallback,

    /** The locale for a first visit: cookie, then browser language, then `fallback`. */
    getInitialLocale(): Locale {
      const tag = typeof navigator === "undefined" ? undefined : (navigator.languages?.[0] ?? navigator.language);
      return readCookie() ?? (tag ? findByTag(tag) : undefined) ?? fallback;
    },

    /** Remembers the locale for one year. */
    setLocaleCookie(locale: Locale): void {
      if (typeof document === "undefined") return;
      document.cookie = `${cookieKey}=${encodeURIComponent(locale)};max-age=${ONE_YEAR};path=/;SameSite=Lax`;
    },

    /** Home URL of a locale, for example "/zh/". */
    getLocaleHref: (locale: Locale): string => `/${registry[locale].urlPrefix}${trailingSlash ? "/" : ""}`,

    /** The locale that a path names, or `fallback`. */
    getLocaleFromPath: (pathname: string): Locale => findByPrefix(pathname.split("/").find(Boolean)) ?? fallback,

    /** Whether a URL segment is the prefix of a supported locale. */
    isLocalePrefix: (segment?: string): boolean => findByPrefix(segment) !== undefined,

    /** The same page in another locale: replaces the first segment of the path. */
    switchLocalePath: (pathname: string, locale: Locale): string =>
      pathname.replace(/^\/[^/]*/, () => `/${registry[locale].urlPrefix}`),
  };
}
