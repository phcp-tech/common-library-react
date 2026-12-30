# common-library-react

[English](README.md) | [中文](README.zh.md)

phcp-tech 各网站共用的 React 组件。它按标签从 GitHub 安装，与 `common-library-golang` 相同；不发布到 npm。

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
