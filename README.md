# common-library-react

[English](README.md) | [中文](README.zh.md)

Shared React components and site logic of the phcp-tech sites: `markdown`, `locale` and `theme`. It is installed from GitHub by tag, like `common-library-golang`; it is not published to npm.

## Install

```bash
npm install github:phcp-tech/common-library-react#<tag>
```

Replace `<tag>` with a released version, for example `v0.1.0`.

The package ships TypeScript sources and has no build step. A site needs these settings:

| File | Setting | Reason |
| --- | --- | --- |
| `tailwind.config.ts` | `"./node_modules/common-library-react/src/**/*.{ts,tsx}"` in `content` | Tailwind must find the class names |
| `tailwind.config.ts` | the colours `ink` and `surface` | used by the copy button |
| `vite.config.ts` | `ssr: { noExternal: ["common-library-react"] }` | Node cannot import TypeScript from `node_modules` (prerender step) |
| `vitest.config.ts` | `"common-library-react"` in `test.server.deps.inline` | the same reason |
| `vite.config.ts`, `vitest.config.ts` | `resolve: { dedupe: ["react", "react-dom", "react-router-dom"] }` | a single React when the package is linked |

React 19, react-dom and react-router-dom 7 come from the site (peer dependencies).

## Markdown

```tsx
import { Markdown } from "common-library-react/markdown";

<Markdown source={text} />
```

| Prop | Meaning |
| --- | --- |
| `source` | Markdown text (GFM). The output is always sanitised |
| `className` | class of the wrapping `<div>` |
| `copyLabels` | `{ copy, copied }`; adds a copy button to code blocks |
| `footnoteLabels` | `{ footnotes, backToReference }`; texts of the footnote list (`[^1]`). English when not given |
| `rawHtmlPlugin` | `rehypeRaw`; shows allowed HTML such as `<sup>`. Without it HTML tags are dropped |

Text with HTML, such as articles:

```tsx
import { Markdown } from "common-library-react/markdown";
import { rehypeRaw } from "common-library-react/markdown/raw-html";

<Markdown source={text} rawHtmlPlugin={rehypeRaw} />
```

`raw-html` is a separate entry: only pages that import it download the parser (about 49 KB gzip).

External links open in a new tab, internal links use the router, `h2` headings get an id (`slugifyHeading`), images open a preview, and `![](x.mp4)` shows a video. The text styles (headings, tables, code) belong to the site.

## Locale

For sites whose URLs start with a language (`/en/...`, `/zh/...`). Plain TypeScript, without React.

```ts
import { createLocale } from "common-library-react/locale";

export const { getInitialLocale, setLocaleCookie, getLocaleHref, switchLocalePath } = createLocale({
  registry: {
    "en-US": { urlPrefix: "en", bcpPrefix: "en", label: "English" },
    "zh-Hans": { urlPrefix: "zh", bcpPrefix: "zh", label: "简体中文" },
  },
  fallback: "en-US",
});
```

| Option | Meaning |
| --- | --- |
| `registry` | The languages of the site. The order matters: the first matching `bcpPrefix` wins |
| `fallback` | Used when neither the cookie nor the browser names a supported language |
| `cookieKey` | Cookie name, default `app_locale` |
| `trailingSlash` | Whether the home URL of a language ends with `/`, default `true` |

| Result | Purpose |
| --- | --- |
| `localeList`, `localeLabels` | The languages and their display names |
| `toSupportedLocale(value)` | Turns a URL segment or a language tag into a supported locale |
| `getInitialLocale()` | Locale of a first visit: cookie → browser → `fallback` |
| `setLocaleCookie(locale)` | Remembers the locale for one year |
| `getLocaleHref(locale)` | Home URL of a locale, for example `/zh/` |
| `getLocaleFromPath(pathname)` | The locale in a path |
| `isLocalePrefix(segment)` | Whether a URL segment is a supported prefix |
| `switchLocalePath(pathname, locale)` | The same page in another locale. Path only: the site adds `search` and `hash` |

The texts, the routes and the language menu belong to the site.

## Theme (dark mode)

```tsx
import { ThemeContext, useTheme, useThemeContext } from "common-library-react/theme";

const theme = useTheme(); // once, in the root layout
<ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>

const { isDarkMode, setIsDarkMode } = useThemeContext(); // in a component
```

The first render is always light, like the prerendered HTML; the stored choice is read after mount. To keep the page from flashing, the site puts this script in the `<head>` of `index.html`. It uses the same key and class name as the library:

```html
<script>
  try {
    if (localStorage.getItem("app-theme-mode") === "dark") document.documentElement.classList.add("theme-dark");
  } catch {}
</script>
```

The colours (CSS variables under `.theme-dark`) and the button belong to the site.

## Develop

```bash
npm install
npm run check   # tsc, ESLint, tests
```

Try a local change in a site, in the directory of the site:

```bash
npm link ../../common/common-library-react
npm install     # back to the tagged version
```

## Release

1. Change `version` in `package.json` and commit.
2. Tag the commit, for example `v0.1.1`, and push the tag.
3. Run the install command with the new tag in each site, then `npm run check` there.

License: Apache 2.0
