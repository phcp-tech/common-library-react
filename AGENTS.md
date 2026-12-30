# AGENTS.md

Guidance for AI coding agents working in this repository. See `README.md` for installation, props and release steps; `README.zh.md` has the same content, so change both.

- **This is a public API for other repos.** `melfund-web`, `toolmaker-web`, `phcp-web` and `common-template-react` use it. Check their calls before you change a prop or a default. Prefer a new optional prop over a change.
- **Sources only, no build step.** `exports` points to `.ts` files. Each entry must be a `.ts` file: Vite's dev server does not pre-bundle a `.tsx` entry.
- **One entry per component** (`common-library-react/markdown`), so a site loads only what it imports. Do not add an entry that exports everything.
- **No texts, routes or colours of one site.** Labels come in as props; classes use the shared Tailwind tokens (`ink`, `surface`).
- **`rehype-raw` stays a prop with its own entry (`markdown/raw-html`).** An import in `Markdown.tsx` or `index.ts` would add it to every page with Markdown.
- **The sanitiser always runs last.** Article text comes from outside; keep the test that scripts and event handlers are removed.
- Do not commit, tag or push unless asked.
