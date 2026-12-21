/**
 * Runtime slot for the lazy-loaded Caveat WOFF2 data URI used by `lowfi`.
 *
 * In split ESM builds (`@coral-viz/browser`), `scripts/build.mjs` rewrites
 * `@coral-viz/render`'s `text/fonts.js` to read Caveat WOFF2 bytes from this
 * slot after `ensureCaveatFontLoaded()` dynamically imports the Caveat chunk.
 */
const UNAVAILABLE_CAVEAT = 'coral-browser:unavailable-face';
let caveatFontData: string | undefined;

export function setCaveatFontData(data: string): void {
  caveatFontData = data;
}

export function getCaveatFontData(): string {
  return caveatFontData ?? UNAVAILABLE_CAVEAT;
}
