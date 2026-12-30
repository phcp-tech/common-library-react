/**
 * Turns a heading's text into the id used for its in-page anchor:
 * lower-case, every run of characters that are not letters or digits
 * (in any script) becomes one "-", no "-" at either end.
 * Example: "1. Fix v0.1.2" → "1-fix-v0-1-2".
 */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}
