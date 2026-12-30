# common-library-react

[English](README.md) | [中文](README.zh.md)

phcp-tech 各网站共用的 React 组件和逻辑：`markdown`、`locale` 和 `theme`。它按标签从 GitHub 安装，与 `common-library-golang` 相同；不发布到 npm。

## 安装

```bash
npm install github:phcp-tech/common-library-react#<tag>
```

把 `<tag>` 换成已发布的版本，例如 `v0.1.0`。

这个包直接提供 TypeScript 源码，没有构建步骤。网站需要这些设置：

| 文件 | 设置 | 原因 |
| --- | --- | --- |
| `tailwind.config.ts` | `content` 中加入 `"./node_modules/common-library-react/src/**/*.{ts,tsx}"` | Tailwind 要找到类名 |
| `tailwind.config.ts` | 颜色 `ink` 和 `surface` | 复制按钮使用 |
| `vite.config.ts` | `ssr: { noExternal: ["common-library-react"] }` | Node 不能从 `node_modules` 导入 TypeScript（预渲染步骤） |
| `vitest.config.ts` | `test.server.deps.inline` 中加入 `"common-library-react"` | 同上 |
| `vite.config.ts`、`vitest.config.ts` | `resolve: { dedupe: ["react", "react-dom", "react-router-dom"] }` | 链接本地包时只用一份 React |

React 19、react-dom 和 react-router-dom 7 由网站提供（peer dependencies）。

## Markdown

```tsx
import { Markdown } from "common-library-react/markdown";

<Markdown source={text} />
```

| 属性 | 含义 |
| --- | --- |
| `source` | Markdown 文本（GFM）。输出总是经过安全过滤 |
| `className` | 外层 `<div>` 的类名 |
| `copyLabels` | `{ copy, copied }`；给代码块加复制按钮 |
| `footnoteLabels` | `{ footnotes, backToReference }`；脚注列表（`[^1]`）的文字。不传时为英文 |
| `rawHtmlPlugin` | 传入 `rehypeRaw`，显示允许的 HTML，例如 `<sup>`。不传时 HTML 标签被丢弃 |

含有 HTML 的文本（例如文章）：

```tsx
import { Markdown } from "common-library-react/markdown";
import { rehypeRaw } from "common-library-react/markdown/raw-html";

<Markdown source={text} rawHtmlPlugin={rehypeRaw} />
```

`raw-html` 是单独的入口：只有导入它的页面才下载解析器（gzip 约 49 KB）。

外部链接在新标签页打开，内部链接使用路由，`h2` 标题带有 id（`slugifyHeading`），图片可以放大预览，`![](x.mp4)` 显示视频。文字样式（标题、表格、代码）由网站定义。

## 语言（locale）

用于网址以语言开头的网站（`/en/...`、`/zh/...`）。纯 TypeScript，不依赖 React。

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

| 选项 | 含义 |
| --- | --- |
| `registry` | 网站支持的语言。顺序有意义：第一个匹配的 `bcpPrefix` 生效 |
| `fallback` | Cookie 和浏览器都没有给出支持的语言时使用 |
| `cookieKey` | Cookie 名称，默认 `app_locale` |
| `trailingSlash` | 语言首页是否以 `/` 结尾，默认 `true` |

| 返回 | 作用 |
| --- | --- |
| `localeList`、`localeLabels` | 语言列表和显示名称 |
| `toSupportedLocale(value)` | 把网址片段或语言标签转为支持的语言 |
| `getInitialLocale()` | 首次访问的语言：Cookie → 浏览器 → `fallback` |
| `setLocaleCookie(locale)` | 记住语言一年 |
| `getLocaleHref(locale)` | 语言首页，例如 `/zh/` |
| `getLocaleFromPath(pathname)` | 网址中的语言 |
| `isLocalePrefix(segment)` | 网址片段是否是支持的语言前缀 |
| `switchLocalePath(pathname, locale)` | 同一页面的另一种语言网址。只处理路径，`search` 和 `hash` 由网站加上 |

页面文字、路由和语言菜单属于网站。

## 深色模式（theme）

```tsx
import { ThemeContext, useTheme, useThemeContext } from "common-library-react/theme";

const theme = useTheme(); // 在根布局中调用一次
<ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>

const { isDarkMode, setIsDarkMode } = useThemeContext(); // 在组件中使用
```

第一次渲染总是浅色，与预渲染的 HTML 一致；保存的选择在加载后读取。为了避免页面闪烁，网站在 `index.html` 的 `<head>` 中加入这段脚本。它与公共库使用相同的键名和类名：

```html
<script>
  try {
    if (localStorage.getItem("app-theme-mode") === "dark") document.documentElement.classList.add("theme-dark");
  } catch {}
</script>
```

颜色（`.theme-dark` 下的 CSS 变量）和切换按钮属于网站。

## 开发

```bash
npm install
npm run check   # tsc、ESLint、测试
```

在网站中试用本地改动，在网站目录运行：

```bash
npm link ../../common/common-library-react
npm install     # 恢复为标签版本
```

## 发布

1. 修改 `package.json` 中的 `version` 并提交。
2. 给提交打标签，例如 `v0.1.1`，并推送标签。
3. 在每个网站用新标签运行安装命令，再运行 `npm run check`。

许可证：Apache 2.0
