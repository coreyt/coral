/**
 * `@coral-viz/render/vitepress` — zero-extra-dependency VitePress integration
 * rendering fenced `coral` diagrams at build time into responsive dual-theme
 * SVG figures compatible with Vue SFC compilation (`v-pre` + SVG data-URI
 * `<img>` + single top-level `<style>` block) and zero client JavaScript.
 */
import {
  CoralMarkdownRenderError,
  ensureSvgAccessibleMarkup,
  fnv1aHex,
  formatCoralFigureHtml,
  parseCoralFenceMeta,
  renderCoralMarkdownBlock,
  resolveExternalCoralSource,
  sanitizeMaxWidthPx,
  scopeSvgDomIds,
  utf8ToBase64,
  validateCoralSourceHref,
  type CoralFigureHtmlInput,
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
  CoralFigureHtmlInput,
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

export interface MarkdownItToken {
  info: string;
  content: string;
}

export type MarkdownItFenceRule = (
  tokens: MarkdownItToken[],
  idx: number,
  options: unknown,
  env: unknown,
  self: unknown,
) => string;

export interface MarkdownItLike {
  renderer: {
    rules: {
      fence?: MarkdownItFenceRule;
      [key: string]: unknown;
    };
  };
}

export interface CoralVitePressMarkdownPluginOptions {
  /** Pre-rendered HTML cache keyed by `meta.source` or trimmed `.coral` source text. */
  cache?: ReadonlyMap<string, string> | Readonly<Record<string, string>>;
  /** Optional synchronous lookup returning pre-rendered figure HTML. */
  resolveRenderedHtml?: (
    source: string,
    meta: CoralMarkdownFenceMeta,
  ) => string | undefined;
  /** Default label for adjacent `.coral` source links. */
  sourceLabel?: string;
  /** Default max-width in pixels for rendered figures. */
  maxWidthPx?: number;
}

export interface CoralVitePressPluginOptions
  extends CoralMarkdownPluginOptions,
    CoralVitePressMarkdownPluginOptions {}

export interface ViteTransformResult {
  code: string;
  map: null;
}

export interface VitePluginLike {
  name: string;
  enforce?: 'pre' | 'post';
  transform: (code: string, id: string) => Promise<ViteTransformResult | null>;
}

export interface VitePressConfigLike {
  vite?: {
    plugins?: unknown[];
    [key: string]: unknown;
  };
  markdown?: {
    config?: (md: MarkdownItLike) => void;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

const CORAL_VITEPRESS_SFC_STYLE = [
  '<style>',
  '.coral-markdown-figure { width: 100%; margin: 1.5rem auto; }',
  '.coral-markdown-figure .coral-markdown-canvas { width: 100%; overflow-x: auto; }',
  '.coral-markdown-figure .coral-markdown-img { width: 100%; height: auto; display: block; }',
  '.coral-markdown-figure .coral-markdown-caption { margin-top: 0.5rem; font-size: 0.875rem; opacity: 0.85; display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: space-between; align-items: baseline; }',
  '.coral-markdown-figure .coral-markdown-img--light { display: block; }',
  '.coral-markdown-figure .coral-markdown-img--dark { display: none; }',
  '@media (prefers-color-scheme: dark) {',
  '  .coral-markdown-figure .coral-markdown-img--light { display: none; }',
  '  .coral-markdown-figure .coral-markdown-img--dark { display: block; }',
  '}',
  '.light .coral-markdown-figure .coral-markdown-img--light, [data-theme="light"] .coral-markdown-figure .coral-markdown-img--light { display: block; }',
  '.light .coral-markdown-figure .coral-markdown-img--dark, [data-theme="light"] .coral-markdown-figure .coral-markdown-img--dark { display: none; }',
  '.dark .coral-markdown-figure .coral-markdown-img--light, :root.dark .coral-markdown-figure .coral-markdown-img--light, [data-theme="dark"] .coral-markdown-figure .coral-markdown-img--light { display: none; }',
  '.dark .coral-markdown-figure .coral-markdown-img--dark, :root.dark .coral-markdown-figure .coral-markdown-img--dark, [data-theme="dark"] .coral-markdown-figure .coral-markdown-img--dark { display: block; }',
  '</style>',
].join('\n');

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function lookupCache(
  cache: CoralVitePressMarkdownPluginOptions['cache'],
  key: string,
): string | undefined {
  if (!cache) return undefined;
  if (typeof (cache as ReadonlyMap<string, string>).get === 'function') {
    return (cache as ReadonlyMap<string, string>).get(key);
  }
  const record = cache as Readonly<Record<string, string>>;
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

function parseFenceInfo(info: string): { lang: string; meta: string } {
  const trimmed = info.trim();
  const spaceIdx = trimmed.search(/\s/);
  if (spaceIdx < 0) return { lang: trimmed.toLowerCase(), meta: '' };
  return {
    lang: trimmed.slice(0, spaceIdx).toLowerCase(),
    meta: trimmed.slice(spaceIdx + 1).trim(),
  };
}

function stripQuery(id: string): { path: string; hasQuery: boolean } {
  const q = id.indexOf('?');
  return q < 0 ? { path: id, hasQuery: false } : { path: id.slice(0, q), hasQuery: true };
}

function formatVitePressSfcFigureHtml(params: {
  figureId: string;
  lightSvg?: string;
  darkSvg?: string;
  alt: string;
  title: string;
  caption?: string;
  sourceHref?: string;
  sourceLabel?: string;
  maxWidthPx: number;
}): string {
  const hasBoth = Boolean(params.lightSvg && params.darkSvg);
  const imgParts: string[] = [];

  if (params.lightSvg) {
    const svg = scopeSvgDomIds(
      ensureSvgAccessibleMarkup(params.lightSvg.trim(), {
        alt: params.alt,
        title: params.title,
        desc: params.alt,
      }),
      `${params.figureId}-light`,
    );
    const cls = hasBoth ? 'coral-markdown-img coral-markdown-img--light' : 'coral-markdown-img coral-markdown-img--single';
    imgParts.push(
      `<img class="${cls}" src="data:image/svg+xml;base64,${utf8ToBase64(svg)}" alt="${escapeHtml(params.alt)}" style="width: 100%; max-width: ${params.maxWidthPx}px; height: auto;" />`,
    );
  }
  if (params.darkSvg) {
    const svg = scopeSvgDomIds(
      ensureSvgAccessibleMarkup(params.darkSvg.trim(), {
        alt: params.alt,
        title: params.title,
        desc: params.alt,
      }),
      `${params.figureId}-dark`,
    );
    const cls = hasBoth ? 'coral-markdown-img coral-markdown-img--dark' : 'coral-markdown-img coral-markdown-img--single';
    imgParts.push(
      `<img class="${cls}" src="data:image/svg+xml;base64,${utf8ToBase64(svg)}" alt="${escapeHtml(params.alt)}" style="width: 100%; max-width: ${params.maxWidthPx}px; height: auto;" />`,
    );
  }

  const captionParts: string[] = [];
  if (params.caption && params.caption.trim()) {
    captionParts.push(`<span class="coral-markdown-caption-text">${escapeHtml(params.caption.trim())}</span>`);
  }
  if (params.sourceHref) {
    const label = (params.sourceLabel ?? 'View .coral source').trim() || 'View .coral source';
    captionParts.push(
      `<a class="coral-markdown-source-link" href="${escapeHtml(params.sourceHref)}">${escapeHtml(label)}</a>`,
    );
  }
  const figcaption = captionParts.length > 0
    ? `<figcaption class="coral-markdown-caption">${captionParts.join(' ')}</figcaption>`
    : '';

  return [
    `<figure class="coral-markdown-figure" data-coral-figure="${escapeHtml(params.figureId)}" v-pre style="width: 100%; max-width: ${params.maxWidthPx}px; margin: 1.5rem auto;">`,
    `<div class="coral-markdown-canvas" role="img" aria-label="${escapeHtml(params.alt)}">${imgParts.join('')}</div>`,
    figcaption,
    '</figure>',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * VitePress `markdown.config(md)` plugin for pre-rendered/cached `.coral`
 * figures or linked `.coral` sources.
 */
export function coralVitePressPlugin(
  options: CoralVitePressMarkdownPluginOptions = {},
): (md: MarkdownItLike) => void {
  return (md: MarkdownItLike): void => {
    const previousFence = md.renderer.rules.fence;
    md.renderer.rules.fence = (tokens, idx, mdOptions, env, self) => {
      const token = tokens[idx];
      if (!token) {
        return previousFence ? previousFence(tokens, idx, mdOptions, env, self) : '';
      }
      const { lang, meta: rawMeta } = parseFenceInfo(token.info ?? '');
      if (lang !== 'coral') {
        return previousFence
          ? previousFence(tokens, idx, mdOptions, env, self)
          : `<pre><code>${escapeHtml(token.content)}</code></pre>\n`;
      }

      const meta = parseCoralFenceMeta(rawMeta);
      const fromCallback = options.resolveRenderedHtml?.(token.content, meta);
      if (fromCallback !== undefined) return fromCallback;

      if (meta.source) {
        const bySource = lookupCache(options.cache, meta.source);
        if (bySource !== undefined) return bySource;
      }
      const byContent = lookupCache(options.cache, token.content.trim());
      if (byContent !== undefined) return byContent;

      if (meta.source) {
        const safeSource = validateCoralSourceHref(meta.source);
        const isRelativeCoralPath =
          !/^[A-Za-z][A-Za-z0-9+.-]*:/.test(safeSource) &&
          safeSource.toLowerCase().endsWith('.coral');
        if (isRelativeCoralPath) {
          const svgCandidate = `${safeSource.slice(0, -'.coral'.length)}.svg`;
          const maxWidthPx = sanitizeMaxWidthPx(meta.maxWidthPx ?? options.maxWidthPx);
          const alt = escapeHtml(meta.alt ?? meta.title ?? 'Coral diagram');
          const label = escapeHtml(meta.sourceLabel ?? options.sourceLabel ?? 'View .coral source');
          const captionText = meta.caption
            ? `<span class="coral-markdown-caption-text">${escapeHtml(meta.caption)}</span> `
            : '';
          return [
            `<figure class="coral-markdown-figure" v-pre style="width: 100%; max-width: ${maxWidthPx}px; margin: 1.5rem auto;">`,
            `<img src="${escapeHtml(svgCandidate)}" alt="${alt}" style="width: 100%; max-width: ${maxWidthPx}px; height: auto; display: block;" />`,
            `<figcaption class="coral-markdown-caption">${captionText}<a class="coral-markdown-source-link" href="${escapeHtml(safeSource)}">${label}</a></figcaption>`,
            '</figure>\n',
          ].join('\n');
        }
      }

      return previousFence
        ? previousFence(tokens, idx, mdOptions, env, self)
        : `<pre><code class="language-coral">${escapeHtml(token.content)}</code></pre>\n`;
    };
  };
}

/**
 * Vite plugin (`enforce: 'pre'`) that compiles ` ```coral ` fenced blocks in
 * `.md` files into build-time rendered dual-theme `<figure v-pre>` HTML with
 * base64 SVG data-URI images and a single top-level Vue SFC `<style>` block —
 * zero runtime JavaScript required for readers and 100% Vue SFC compliant.
 */
export function coralVitePressVitePlugin(
  options: CoralVitePressPluginOptions = {},
): VitePluginLike {
  return {
    name: '@coral-viz/render/vitepress',
    enforce: 'pre',
    async transform(code: string, id: string): Promise<ViteTransformResult | null> {
      const { path, hasQuery } = stripQuery(id);
      if (hasQuery || !path.toLowerCase().endsWith('.md')) {
        return null;
      }
      if (!/coral/i.test(code)) {
        return null;
      }

      const normalizedCode = code.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
      const lines = normalizedCode.split('\n');
      const output: string[] = [];
      let changed = false;
      let emittedFigure = false;
      let blockCounter = 0;
      const prefixBase = options.idPrefix ?? `coral-vp-${fnv1aHex(path)}`;

      let i = 0;
      while (i < lines.length) {
        const line = lines[i]!;
        const openMatch = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/.exec(line);
        if (!openMatch) {
          output.push(line);
          i += 1;
          continue;
        }

        const marker = openMatch[1]!;
        const markerChar = marker[0]!;
        const markerLen = marker.length;
        const info = openMatch[2] ?? '';

        // CommonMark §4.5: backtick code fence info strings cannot contain backticks.
        if (markerChar === '`' && info.includes('`')) {
          output.push(line);
          i += 1;
          continue;
        }

        const { lang, meta: rawMeta } = parseFenceInfo(info);

        // Find matching closing fence of same character and >= length.
        let closeIdx = -1;
        for (let j = i + 1; j < lines.length; j += 1) {
          const candidate = lines[j]!;
          const closeMatch =
            markerChar === '`'
              ? /^ {0,3}(`{3,})\s*$/.exec(candidate)
              : /^ {0,3}(~{3,})\s*$/.exec(candidate);
          if (closeMatch && closeMatch[1]!.length >= markerLen) {
            closeIdx = j;
            break;
          }
        }

        if (lang !== 'coral') {
          const end = closeIdx >= 0 ? closeIdx : lines.length - 1;
          for (let k = i; k <= end; k += 1) {
            output.push(lines[k]!);
          }
          i = end + 1;
          continue;
        }

        const bodyLines = closeIdx >= 0 ? lines.slice(i + 1, closeIdx) : lines.slice(i + 1);
        let sourceText = bodyLines.join('\n');
        const meta = parseCoralFenceMeta(rawMeta);
        const safeSourceHref = meta.source !== undefined ? validateCoralSourceHref(meta.source) : undefined;

        if (!sourceText.trim() && safeSourceHref) {
          sourceText = await resolveExternalCoralSource(
            safeSourceHref,
            { resolveSource: options.resolveSource, baseDir: options.baseDir },
            path,
          );
        }

        blockCounter += 1;
        const maxWidthPx = sanitizeMaxWidthPx(meta.maxWidthPx ?? options.maxWidthPx);
        const figureId = `${prefixBase}-${blockCounter}`;
        const rendered = await renderCoralMarkdownBlock(sourceText, {
          style: meta.style ?? options.style,
          theme: meta.theme ?? options.theme,
          direction: meta.direction ?? options.direction,
          maxWidthPx,
          title: meta.title,
          alt: meta.alt,
          caption: meta.caption,
          sourceHref: safeSourceHref,
          sourceLabel: meta.sourceLabel ?? options.sourceLabel,
          idPrefix: figureId,
          onError: options.onError,
        });

        let blockHtml: string;
        if (rendered.ok) {
          blockHtml = formatVitePressSfcFigureHtml({
            figureId,
            lightSvg: rendered.lightSvg,
            darkSvg: rendered.darkSvg,
            alt: rendered.alt,
            title: meta.title ?? rendered.alt,
            caption: meta.caption,
            sourceHref: safeSourceHref,
            sourceLabel: meta.sourceLabel ?? options.sourceLabel,
            maxWidthPx,
          });
          emittedFigure = true;
        } else {
          // Guard Vue template compiler against `{{ ... }}` in callout diagnostics.
          blockHtml = rendered.html.replace(
            '<div class="coral-markdown-error"',
            '<div class="coral-markdown-error" v-pre',
          );
        }

        output.push('');
        output.push(blockHtml);
        output.push('');
        changed = true;
        i = closeIdx >= 0 ? closeIdx + 1 : lines.length;
      }

      if (!changed) return null;
      if (emittedFigure) {
        output.push('');
        output.push(CORAL_VITEPRESS_SFC_STYLE);
        output.push('');
      }
      return { code: output.join('\n'), map: null };
    },
  };
}

/**
 * Ergonomic helper wiring Coral build-time diagram rendering cleanly into a
 * VitePress `defineConfig(...)` configuration object.
 */
export function withCoralVitePress<T extends VitePressConfigLike>(
  config: T,
  options: CoralVitePressPluginOptions = {},
): T {
  const existingPlugins = Array.isArray(config.vite?.plugins) ? config.vite.plugins : [];
  const nextVite = {
    ...(config.vite ?? {}),
    plugins: [...existingPlugins, coralVitePressVitePlugin(options)],
  };

  if (options.cache || options.resolveRenderedHtml) {
    const previousConfig = config.markdown?.config;
    const mdPlugin = coralVitePressPlugin(options);
    return {
      ...config,
      vite: nextVite,
      markdown: {
        ...(config.markdown ?? {}),
        config(md: MarkdownItLike) {
          previousConfig?.(md);
          mdPlugin(md);
        },
      },
    };
  }

  return {
    ...config,
    vite: nextVite,
  };
}

export { formatCoralFigureHtml };
export default withCoralVitePress;
