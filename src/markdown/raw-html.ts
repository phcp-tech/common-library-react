/**
 * The `rawHtmlPlugin` of `Markdown`. A separate entry, so only the pages that show HTML inside
 * Markdown download the parser (about 49 KB gzip).
 */
export { default as rehypeRaw } from "rehype-raw";
