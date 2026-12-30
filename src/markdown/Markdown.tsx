/**
 * Markdown — safe, feature-rich Markdown renderer.
 *
 * Shared by the React sites of phcp-tech. It holds no texts of a site: labels come in as props.
 *
 * Pipeline:
 *   remark-gfm       → parse GitHub Flavoured Markdown (tables, task lists,
 *                       strikethrough, autolinks)
 *   rawHtmlPlugin    → optional: rehype-raw, parses HTML such as <sup> inside the Markdown.
 *                       Without it HTML tags are dropped. It is a prop with its own entry
 *                       (./raw-html), so only the pages that need it download the parser
 *   rehype-sanitize  → strip dangerous HTML; custom schema extends the
 *                       default allowlist to include GFM table elements,
 *                       task-list checkboxes, images, and className attributes.
 *
 * Custom component overrides:
 *   `a`     — opens external links (http/https) in a new tab with
 *             `rel="noopener noreferrer"` to prevent opener attacks.
 *             Footnote links get the id prefix that rehype-sanitize adds to their targets.
 *   `h2`    — gets an id from its text (see `slugifyHeading`), so a page can
 *             link to a section with `[text](#id)`.
 *   `li`    — a footnote keeps clear of the sticky site header when it is a link target.
 *   `input` — task-list checkboxes are rendered `disabled` so they cannot be
 *             toggled by the user.
 *   `pre`   — gets a copy button when `copyLabels` is given.
 *
 * Styling: the classes are Tailwind utilities; the site's Tailwind config must scan this package and
 * define the colours `ink` and `surface` (see README).
 */
import React from "react";
import ReactDOM from "react-dom";
import { Link, useInRouterContext } from "react-router-dom";
import ReactMarkdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize, { defaultSchema, type Options as Schema } from "rehype-sanitize";
import { slugifyHeading } from "./slug";

/** The plain text of a rendered heading, whatever inline elements it holds. */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

type Pluggable = NonNullable<Options["rehypePlugins"]>[number];

/** Props for the `Markdown` component. */
export type MarkdownProps = {
  /** Raw Markdown string to render. `null` / `undefined` renders nothing. */
  source?: string | null;
  /** Optional CSS class applied to the wrapping `<div>`. */
  className?: string;
  /** Button labels; when given, every code block gets a copy button. */
  copyLabels?: { copy: string; copied: string };
  /** Texts of the footnote list (`[^1]`); English when not given. */
  footnoteLabels?: { footnotes: string; backToReference: string };
  /** `rehypeRaw` from `common-library-react/markdown/raw-html`: parses HTML inside the Markdown; its output is still sanitised. */
  rawHtmlPlugin?: Pluggable;
};

/** A code block with a button that copies its text to the clipboard. */
function CopyablePre({ labels, children, ...props }: React.ComponentProps<"pre"> & { labels: { copy: string; copied: string } }) {
  const preRef = React.useRef<HTMLPreElement>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const text = preRef.current?.textContent?.replace(/\n$/, "") ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard access denied (e.g. insecure context): leave the label unchanged.
    }
  };

  return (
    <div className="relative">
      <pre {...props} ref={preRef} className="overflow-x-auto">
        {children}
      </pre>
      <button
        type="button"
        onClick={copy}
        className="absolute right-2 top-3 rounded-md border border-ink/15 bg-surface px-2 py-1 leading-4 text-xs text-ink/70 shadow-sm hover:text-ink transition-colors"
      >
        {copied ? labels.copied : labels.copy}
      </button>
    </div>
  );
}

/**
 * Extended rehype-sanitize schema built on top of the library's safe defaults.
 * Spreads `defaultSchema` and then selectively widens the allowlist to
 * support GFM output (tables, task lists) and basic styling hooks.
 */
const defaults = defaultSchema.attributes ?? {};
const sanitizeSchema: Schema = {
  ...defaultSchema,
  // Tables, task list checkboxes and images
  tagNames: [...(defaultSchema.tagNames ?? []), "table", "thead", "tbody", "tr", "th", "td", "input", "img"],
  attributes: {
    ...defaults,
    // Allow className for basic styling hooks
    code: [...(defaults.code ?? []), "className"],
    span: [...(defaults.span ?? []), "className"],
    pre: [...(defaults.pre ?? []), "className"],
    a: [...(defaults.a ?? []), "href", "title", "target", "rel", "className"],
    img: [...(defaults.img ?? []), "src", "alt", "title", "width", "height", "loading", "decoding", "referrerpolicy", "className"],
    // Task list checkbox attributes (rendered disabled below)
    input: ["type", "checked", "disabled"],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: [...(defaultSchema.protocols?.href ?? []), "http", "https", "mailto"],
    src: [...(defaultSchema.protocols?.src ?? []), "http", "https"],
  },
};

/** rehype-sanitize puts this before every id, so an id in the text cannot clash with one of the page. */
const ID_PREFIX = defaultSchema.clobberPrefix ?? "";

const rehypePlugins: Pluggable[] = [[rehypeSanitize, sanitizeSchema]];

/**
 * Renders a Markdown string as sanitised HTML.
 */
export function Markdown({ source, className, copyLabels, footnoteLabels, rawHtmlPlugin }: MarkdownProps) {
  const inRouter = useInRouterContext();
  const value = typeof source === "string" ? source : "";
  const [lightbox, setLightbox] = React.useState<{ src: string; alt: string } | null>(null);
  const triggerRef = React.useRef<HTMLElement | null>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);

  const openImagePreview = (src: string, alt: string) => {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setLightbox({ src, alt });
  };

  React.useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLightbox(null); };
    window.addEventListener("keydown", onKey);
    closeButtonRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      requestAnimationFrame(() => {
        const currentTrigger = Array.from(document.querySelectorAll<HTMLElement>("[data-markdown-image-src]")).find(
          (element) => element.dataset.markdownImageSrc === lightbox.src
        );
        (currentTrigger ?? triggerRef.current)?.focus();
      });
    };
  }, [lightbox]);

  return (
    <>
      <div className={className}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={rawHtmlPlugin ? [rawHtmlPlugin, ...rehypePlugins] : rehypePlugins}
          remarkRehypeOptions={{
            // The sanitiser adds the prefix; a second one here would break the footnote links.
            clobberPrefix: "",
            footnoteLabel: footnoteLabels?.footnotes,
            footnoteBackLabel: footnoteLabels?.backToReference,
          }}
          components={{
            a: ({ href, children, node: _node, ...props }) => {
              if ("data-footnote-ref" in props || "data-footnote-backref" in props) {
                return (
                  <a {...props} href={href?.replace(/^#/, `#${ID_PREFIX}`)} className="scroll-mt-24">
                    {children}
                  </a>
                );
              }
              // Site-internal links ("/en/docs/mcp") navigate inside the SPA instead of reloading.
              if (inRouter && typeof href === "string" && /^\/(?!\/)/.test(href)) {
                return <Link to={href}>{children}</Link>;
              }
              const isExternal = typeof href === "string" && /^https?:\/\//i.test(href);
              return (
                <a
                  href={href}
                  {...props}
                  target={isExternal ? "_blank" : props.target}
                  rel={isExternal ? "noopener noreferrer" : props.rel}
                >
                  {children}
                </a>
              );
            },
            // scroll-mt-24 keeps the heading clear of the sticky site header.
            h2: ({ children, node: _node, ...props }) => (
              <h2
                {...props}
                // Footnote links refer to the id of the footnote heading.
                id={props.id === `${ID_PREFIX}footnote-label` ? props.id : slugifyHeading(textOf(children))}
                className="scroll-mt-24"
              >
                {children}
              </h2>
            ),
            li: ({ children, node: _node, ...props }) => (
              <li {...props} className={props.id ? "scroll-mt-24" : props.className}>
                {children}
              </li>
            ),
            input: ({ node: _node, ...props }) => <input {...props} disabled={props.type === "checkbox" || props.disabled} />,
            pre: ({ children, node: _node, ...props }) =>
              copyLabels ? (
                <CopyablePre {...props} labels={copyLabels}>
                  {children}
                </CopyablePre>
              ) : (
                <pre {...props} className="overflow-x-auto">
                  {children}
                </pre>
              ),
            img: ({ src, alt, node: _node, ...props }) => {
              const imageAlt = alt ?? "";
              // `![alt](clip.mp4)` renders a video player; the alt text becomes its label.
              if (typeof src === "string" && /\.(mp4|webm)$/i.test(src)) {
                return (
                  <video
                    src={src}
                    aria-label={imageAlt}
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    className="max-w-full h-auto"
                  />
                );
              }
              return (
                <img
                  src={src}
                  alt={imageAlt}
                  {...props}
                  role="button"
                  data-markdown-image-src={src}
                  tabIndex={0}
                  aria-label={`Open image preview${imageAlt ? `: ${imageAlt}` : ""}`}
                  loading="lazy"
                  decoding="async"
                  className="max-w-full h-auto cursor-zoom-in"
                  onClick={() => src && openImagePreview(src, imageAlt)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      if (src) openImagePreview(src, imageAlt);
                    }
                  }}
                />
              );
            },
          }}
        >
          {value}
        </ReactMarkdown>
      </div>

      {lightbox && typeof document !== "undefined"
        ? ReactDOM.createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label={`Image preview${lightbox.alt ? `: ${lightbox.alt}` : ""}`}
              onClick={() => setLightbox(null)}
              onKeyDown={(event) => {
                if (event.key === "Tab") {
                  event.preventDefault();
                  closeButtonRef.current?.focus();
                }
              }}
            >
              <button
                ref={closeButtonRef}
                type="button"
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
                onClick={() => setLightbox(null)}
                aria-label="Close"
              >
                ✕
              </button>
              <img
                src={lightbox.src}
                alt={lightbox.alt}
                className="max-h-[90vh] max-w-[90vw] w-auto h-auto rounded shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            </div>,
            document.body
          )
        : null}
    </>
  );
}
