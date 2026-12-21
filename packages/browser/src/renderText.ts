/**
 * Lazy plain-text/ASCII renderer boundary (`renderText`).
 *
 * - Split ESM (`.`): dynamically imports `textRenderer` only when `renderText()` is called.
 * - Full IIFE (`./iife`): replaced by a static import in `scripts/build.mjs`.
 * - Slim IIFE (`./iife-modern`): replaced by a fail-closed `CoralRenderError` stub.
 */
import type { RenderTextOptions, RenderTextResult } from '@coral-viz/render';

export type { RenderTextOptions, RenderTextResult };

export async function renderText(
  source: string,
  options?: RenderTextOptions,
): Promise<RenderTextResult> {
  const { renderText: renderTextImpl } = await import('./renderTextImpl.js');
  return renderTextImpl(source, options);
}
