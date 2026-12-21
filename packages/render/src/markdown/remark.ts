/**
 * `@coral-viz/render/remark` — zero-extra-dependency Remark / Unified plugin
 * that converts fenced `coral` code blocks into accessible, dual-theme static
 * SVG `<figure>` HTML at build time.
 */
import {
  CoralMarkdownRenderError,
  fnv1aHex,
  parseCoralFenceMeta,
  renderCoralMarkdownBlock,
  resolveExternalCoralSource,
  validateCoralSourceHref,
  type CoralMarkdownDiagnostic,
  type CoralMarkdownDirection,
  type CoralMarkdownErrorMode,
  type CoralMarkdownFenceMeta,
  type CoralMarkdownPluginOptions,
  type CoralMarkdownRenderOptions,
  type CoralMarkdownRenderResult,
  type CoralMarkdownStyle,
  type CoralMarkdownTheme,
  type CoralSourceResolveContext,
} from './core.js';

export type {
  CoralMarkdownDiagnostic,
  CoralMarkdownDirection,
  CoralMarkdownErrorMode,
  CoralMarkdownFenceMeta,
  CoralMarkdownPluginOptions,
  CoralMarkdownRenderOptions,
  CoralMarkdownRenderResult,
  CoralMarkdownStyle,
  CoralMarkdownTheme,
  CoralSourceResolveContext,
};
export { CoralMarkdownRenderError };

export interface RemarkAstNode {
  type: string;
  lang?: string | null;
  meta?: string | null;
  value?: string;
  children?: RemarkAstNode[];
  [key: string]: unknown;
}

export interface RemarkVFile {
  path?: string;
  dirname?: string;
  cwd?: string;
  history?: string[];
}

export type RemarkCoralOptions = CoralMarkdownPluginOptions;
export type RemarkTransformer = (tree: RemarkAstNode, file?: RemarkVFile) => Promise<void>;

function collectCoralCodeNodes(node: RemarkAstNode, out: RemarkAstNode[]): void {
  if (node.type === 'code' && typeof node.lang === 'string' && node.lang.trim().toLowerCase() === 'coral') {
    out.push(node);
    return;
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      if (child && typeof child === 'object') {
        collectCoralCodeNodes(child, out);
      }
    }
  }
}

/**
 * Remark / Unified plugin transforming ` ```coral ` fenced code nodes into
 * self-contained dual-theme `<figure class="coral-markdown-figure">` HTML.
 */
export function remarkCoral(options: RemarkCoralOptions = {}): RemarkTransformer {
  return async (tree: RemarkAstNode, file?: RemarkVFile): Promise<void> => {
    const targets: RemarkAstNode[] = [];
    collectCoralCodeNodes(tree, targets);
    if (targets.length === 0) return;

    const filePath = file?.path ?? file?.history?.[0];
    // Honor explicit options.baseDir as the confinement root rather than letting file.dirname shadow it.
    const effectiveBaseDir = options.baseDir ?? file?.dirname ?? file?.cwd;
    const fileIdentity =
      filePath ??
      targets.map((n) => `${n.meta ?? ''}\n${typeof n.value === 'string' ? n.value : ''}`).join('\0');
    const basePrefix = options.idPrefix ?? `coral-remark-${fnv1aHex(fileIdentity)}`;

    for (let index = 0; index < targets.length; index += 1) {
      const node = targets[index]!;
      const meta = parseCoralFenceMeta(node.meta);
      let sourceText = typeof node.value === 'string' ? node.value : '';

      const safeSourceHref = meta.source !== undefined ? validateCoralSourceHref(meta.source) : undefined;
      if (!sourceText.trim() && safeSourceHref) {
        sourceText = await resolveExternalCoralSource(
          safeSourceHref,
          { resolveSource: options.resolveSource, baseDir: effectiveBaseDir },
          filePath,
        );
      }

      const rendered = await renderCoralMarkdownBlock(sourceText, {
        style: meta.style ?? options.style,
        theme: meta.theme ?? options.theme,
        direction: meta.direction ?? options.direction,
        maxWidthPx: meta.maxWidthPx ?? options.maxWidthPx,
        title: meta.title,
        alt: meta.alt,
        caption: meta.caption,
        sourceHref: safeSourceHref,
        sourceLabel: meta.sourceLabel ?? options.sourceLabel,
        idPrefix: `${basePrefix}-${index + 1}`,
        onError: options.onError,
      });

      node.type = 'html';
      node.value = rendered.html;
      delete node.lang;
      delete node.meta;
    }
  };
}

export default remarkCoral;
