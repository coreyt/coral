/**
 * Lazy Caveat WOFF2 loader for `lowfi` renders.
 *
 * Build targets specialize this module in `scripts/build.mjs`:
 * - Split ESM (`.`): loads `./caveatPayload.js` (Caveat WOFF2 chunk) on first `lowfi` render.
 * - Full IIFE (`./iife`): replaced by a no-op because Caveat is statically bundled.
 * - Slim IIFE (`./iife-modern`): sets `MODERN_BUILD_ONLY = true` so `lowfi` fails closed.
 */
import { setCaveatFontData } from './caveatRegistry.js';

let loaded = false;
let inFlight: Promise<void> | undefined;

export const MODERN_BUILD_ONLY = false;

export function ensureCaveatFontLoaded(): Promise<void> {
  if (loaded) return Promise.resolve();
  if (!inFlight) {
    inFlight = import('./caveatPayload.js').then(
      ({ CAVEAT_FONT_DATA_028 }) => {
        setCaveatFontData(CAVEAT_FONT_DATA_028);
        loaded = true;
        inFlight = undefined;
      },
      (error) => {
        inFlight = undefined;
        throw error;
      },
    );
  }
  return inFlight;
}
