/**
 * Shared build-time Markdown/docs rendering and accessible dual-theme HTML
 * figure formatting for `@coral-viz/render/{remark,vitepress,astro}`.
 *
 * Pure isomorphic module — zero extra runtime dependencies and zero client JS
 * emitted for readers.
 */
import {
  detectFormat,
  isSequenceGraph,
  validateSequenceInteraction,
  type CandidateFragmentSyntax,
  type CandidateNodeSyntax,
  type CandidatePortSyntax,
  type GraphIR,
} from '@coral-viz/language';
import { validateIR } from '@graph-ir/core';
import {
  assessInstalledSuccessorSourceIntegrity028,
  assessSuccessorSourcePortReferences028,
  installedWrittenPortReferenceRanges028,
  PARROTFISH_MODEL_0215,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
  RenderCapabilityError,
  renderSvg,
  resolveSuccessorGraphNodes028,
  sequenceFragmentDisplayDiagnostics028,
  sequenceSourcePortCapabilityDiagnostics028,
  sourceNodeCatalogChoiceDiagnostics028,
  sourcePortDeclarationDiagnostics028,
  sourceSpatialFailureDiagnostics028,
  spatialValidationGraph028,
  successorDisplayFailureDiagnostic028,
  successorSourceDisplay028,
  successorSourceDisplayWithSemanticPorts028,
  type SvgOptions,
} from '../index.js';
import { SpatialLayoutError } from '../layout/index.js';
import { layoutGraphForSvg } from '../svg/layout.js';

export type CoralMarkdownStyle = 'lowfi' | 'hifi' | 'anemone' | 'parrotfish';
export type CoralMarkdownTheme = 'light' | 'dark' | 'both';
export type CoralMarkdownDirection = 'RIGHT' | 'DOWN' | 'LEFT' | 'UP';
export type CoralMarkdownErrorMode = 'throw' | 'callout';

export interface CoralMarkdownFenceMeta {
  title?: string;
  alt?: string;
  caption?: string;
  source?: string;
  sourceLabel?: string;
  style?: CoralMarkdownStyle;
  theme?: CoralMarkdownTheme;
  direction?: CoralMarkdownDirection;
  maxWidthPx?: number;
}

export interface CoralMarkdownDiagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  line?: number;
  column?: number;
}

export interface CoralMarkdownRenderOptions {
  style?: CoralMarkdownStyle;
  theme?: CoralMarkdownTheme;
  direction?: CoralMarkdownDirection;
  maxWidthPx?: number;
  title?: string;
  alt?: string;
  caption?: string;
  sourceHref?: string;
  sourceLabel?: string;
  idPrefix?: string;
  onError?: CoralMarkdownErrorMode;
}

export interface CoralFigureHtmlInput {
  lightSvg?: string;
  darkSvg?: string;
  alt?: string;
  title?: string;
  caption?: string;
  sourceHref?: string;
  sourceLabel?: string;
  maxWidthPx?: number;
  idPrefix?: string;
}

export interface CoralMarkdownRenderResult {
  ok: boolean;
  html: string;
  lightSvg?: string;
  darkSvg?: string;
  alt: string;
  diagnostics: CoralMarkdownDiagnostic[];
}

export interface CoralSourceResolveContext {
  filePath?: string;
  baseDir?: string;
}

export interface CoralMarkdownPluginOptions {
  style?: CoralMarkdownStyle;
  theme?: CoralMarkdownTheme;
  direction?: CoralMarkdownDirection;
  maxWidthPx?: number;
  sourceLabel?: string;
  onError?: CoralMarkdownErrorMode;
  baseDir?: string;
  idPrefix?: string;
  resolveSource?: (
    sourceRef: string,
    context: CoralSourceResolveContext,
  ) => string | Promise<string>;
}

export class CoralMarkdownRenderError extends Error {
  readonly diagnostics: readonly CoralMarkdownDiagnostic[];

  constructor(message: string, diagnostics: readonly CoralMarkdownDiagnostic[]) {
    super(message);
    this.name = 'CoralMarkdownRenderError';
    this.diagnostics = diagnostics;
  }
}

const DEFAULT_MAX_WIDTH_PX = 800;
const DEFAULT_SOURCE_LABEL = 'View .coral source';
const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeIdToken(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!cleaned) return 'coral-fig';
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `c-${cleaned}`;
}

export function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Pure isomorphic UTF-8 string to base64 encoder (no Node `Buffer` dependency).
 */
export function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!;
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1]! : 0;
    const b2 = has2 ? bytes[i + 2]! : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_ALPHABET[(triple >>> 18) & 0x3f]!;
    out += BASE64_ALPHABET[(triple >>> 12) & 0x3f]!;
    out += has1 ? BASE64_ALPHABET[(triple >>> 6) & 0x3f]! : '=';
    out += has2 ? BASE64_ALPHABET[triple & 0x3f]! : '=';
  }
  return out;
}

/**
 * Normalizes a maxWidthPx input to a positive finite integer, defaulting to `800`.
 */
export function sanitizeMaxWidthPx(
  value: number | undefined,
  fallback = DEFAULT_MAX_WIDTH_PX,
): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  return fallback;
}

function normalizeStyle(raw: string | undefined): CoralMarkdownStyle | undefined {
  if (!raw) return undefined;
  const lower = raw.trim().toLowerCase();
  if (lower === 'ane' || lower === 'anemone') return 'anemone';
  if (lower === 'pf' || lower === 'parrotfish') return 'parrotfish';
  if (lower === 'lowfi' || lower === 'hifi') return lower;
  return undefined;
}

function normalizeTheme(raw: string | undefined): CoralMarkdownTheme | undefined {
  if (!raw) return undefined;
  const lower = raw.trim().toLowerCase();
  if (lower === 'light' || lower === 'dark' || lower === 'both') return lower;
  return undefined;
}

function normalizeDirection(raw: string | undefined): CoralMarkdownDirection | undefined {
  if (!raw) return undefined;
  const upper = raw.trim().toUpperCase();
  if (upper === 'RIGHT' || upper === 'DOWN' || upper === 'LEFT' || upper === 'UP') {
    return upper;
  }
  return undefined;
}

/**
 * Validates a `.coral` source link href against protocol injection, scheme
 * smuggling, protocol-relative URLs, and backslash URLs.
 */
export function validateCoralSourceHref(href: string): string {
  if (typeof href !== 'string') {
    throw new Error('Coral sourceHref must be a string.');
  }
  const trimmed = href.trim();
  if (!trimmed) {
    throw new Error('Coral sourceHref must not be empty.');
  }
  // Reject any ASCII control characters anywhere in the URL.
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      throw new Error(`Unsafe Coral sourceHref (control character): "${href}"`);
    }
  }
  // Reject protocol-relative and backslash-prefixed URLs (`//`, `/\`, `\\`, `\`).
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.startsWith('\\\\') ||
    trimmed.startsWith('\\')
  ) {
    throw new Error(`Unsafe Coral sourceHref (protocol-relative or backslash path): "${href}"`);
  }
  // Strip whitespace for scheme inspection to block obfuscated schemes.
  const compact = trimmed.replace(/\s+/g, '');
  const schemeMatch = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(compact);
  if (schemeMatch) {
    const scheme = schemeMatch[1]!.toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      throw new Error(`Unsafe Coral sourceHref scheme "${scheme}:": "${href}"`);
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      throw new Error(`Unsafe Coral sourceHref (http/https must start with http:// or https://): "${href}"`);
    }
  }
  return trimmed;
}

/**
 * Parses a fenced code block meta string such as:
 * `title="Order Flow" alt="Order pipeline" source="./order-flow.coral" style="anemone" theme="both"`.
 */
export function parseCoralFenceMeta(meta?: string | null): CoralMarkdownFenceMeta {
  const result: CoralMarkdownFenceMeta = {};
  if (!meta || !meta.trim()) return result;

  const input = meta.trim();
  let i = 0;
  const len = input.length;

  while (i < len) {
    while (i < len && /\s/.test(input[i]!)) i += 1;
    if (i >= len) break;

    const keyStart = i;
    while (i < len && !/[\s=]/.test(input[i]!)) i += 1;
    const rawKey = input.slice(keyStart, i);
    if (!rawKey) break;

    while (i < len && /\s/.test(input[i]!)) i += 1;
    if (i >= len || input[i] !== '=') {
      continue;
    }
    i += 1; // skip '='
    while (i < len && /\s/.test(input[i]!)) i += 1;
    if (i >= len) break;

    let value = '';
    const quote = input[i];
    if (quote === '"' || quote === "'") {
      i += 1;
      while (i < len) {
        const ch = input[i]!;
        if (ch === '\\' && i + 1 < len) {
          value += input[i + 1]!;
          i += 2;
          continue;
        }
        if (ch === quote) {
          i += 1;
          break;
        }
        value += ch;
        i += 1;
      }
    } else {
      const valStart = i;
      while (i < len && !/\s/.test(input[i]!)) i += 1;
      value = input.slice(valStart, i);
    }

    const key = rawKey.toLowerCase();
    if (key === 'title') {
      result.title = value;
    } else if (key === 'alt') {
      result.alt = value;
    } else if (key === 'caption') {
      result.caption = value;
    } else if (key === 'source' || key === 'src') {
      result.source = value;
    } else if (key === 'sourcelabel' || key === 'source-label') {
      result.sourceLabel = value;
    } else if (key === 'style') {
      const parsed = normalizeStyle(value);
      if (parsed) result.style = parsed;
    } else if (key === 'theme') {
      const parsed = normalizeTheme(value);
      if (parsed) result.theme = parsed;
    } else if (key === 'direction') {
      const parsed = normalizeDirection(value);
      if (parsed) result.direction = parsed;
    } else if (key === 'maxwidth' || key === 'max-width' || key === 'maxwidthpx') {
      const trimmedVal = value.trim();
      if (/^\d+(?:px)?$/i.test(trimmedVal)) {
        const parsed = Number.parseInt(trimmedVal.replace(/px$/i, ''), 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          result.maxWidthPx = parsed;
        }
      }
    }
  }

  return result;
}

/**
 * Rewrites every DOM `id` attribute (preserving hyphenated attributes such as
 * `data-coral-part-id`) and internal ID reference (`url(#...)`, `href="#..."`,
 * `xlink:href="#..."`, `aria-labelledby`, `aria-describedby`, and `#id` CSS
 * selectors) inside an SVG fragment with a deterministic unique prefix.
 */
export function scopeSvgDomIds(svg: string, prefix: string): string {
  const safePrefix = sanitizeIdToken(prefix);
  const declaredIds = new Set<string>();
  for (const match of svg.matchAll(/(?<=\s)id="([^"]+)"/g)) {
    declaredIds.add(match[1]!);
  }
  if (declaredIds.size === 0) return svg;

  const sortedIds = [...declaredIds].sort((a, b) => b.length - a.length);
  const idMap = new Map<string, string>();
  for (const id of sortedIds) {
    idMap.set(id, `${safePrefix}-${id}`);
  }

  let scoped = svg.replace(/(?<=\s)id="([^"]+)"/g, (_full, id: string) => {
    const mapped = idMap.get(id);
    return mapped ? `id="${mapped}"` : _full;
  });

  scoped = scoped.replace(
    /url\(\s*(['"]?)#([^)'"]+)\1\s*\)/g,
    (full, quote: string, id: string) => {
      const mapped = idMap.get(id);
      return mapped ? `url(${quote}#${mapped}${quote})` : full;
    },
  );

  scoped = scoped.replace(
    /(?<=\s)(xlink:href|href)="#([^"]+)"/g,
    (full, attr: string, id: string) => {
      const mapped = idMap.get(id);
      return mapped ? `${attr}="#${mapped}"` : full;
    },
  );

  scoped = scoped.replace(
    /(?<=\s)(aria-labelledby|aria-describedby)="([^"]+)"/g,
    (full, attr: string, list: string) => {
      const rewritten = list
        .split(/\s+/)
        .map((token) => idMap.get(token) ?? token)
        .join(' ');
      return `${attr}="${rewritten}"`;
    },
  );

  // Single-pass rewrite of CSS `#id` selectors inside inline `<style>` tags.
  const cssSelectorPattern = new RegExp(
    `#(${sortedIds.map(escapeRegExp).join('|')})(?![A-Za-z0-9_-])`,
    'g',
  );
  scoped = scoped.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_full, attrs: string, css: string) => {
    const nextCss = css.replace(cssSelectorPattern, (fullMatch, id: string) => {
      const mapped = idMap.get(id);
      return mapped ? `#${mapped}` : fullMatch;
    });
    return `<style${attrs}>${nextCss}</style>`;
  });

  return scoped;
}

export function ensureSvgAccessibleMarkup(
  svg: string,
  meta: { alt: string; title: string; desc: string },
): string {
  const openTagMatch = /<svg\b[^>]*>/i.exec(svg);
  if (!openTagMatch) return svg;

  let openTag = openTagMatch[0];
  if (!/\brole="/i.test(openTag)) {
    openTag = openTag.replace(/>$/, ' role="img">');
  }
  if (!/\baria-label="/i.test(openTag)) {
    openTag = openTag.replace(/>$/, ` aria-label="${escapeHtml(meta.alt)}">`);
  }

  let updated = svg.slice(0, openTagMatch.index) + openTag + svg.slice(openTagMatch.index + openTagMatch[0].length);
  const insertAt = openTagMatch.index + openTag.length;
  const injected: string[] = [];
  if (!/<title(?:\s|>)/i.test(updated)) {
    injected.push(`<title>${escapeHtml(meta.title)}</title>`);
  }
  if (!/<desc(?:\s|>)/i.test(updated)) {
    injected.push(`<desc>${escapeHtml(meta.desc)}</desc>`);
  }
  if (injected.length > 0) {
    updated = `${updated.slice(0, insertAt)}${injected.join('')}${updated.slice(insertAt)}`;
  }
  return updated;
}

/**
 * Formats pre-rendered light and/or dark SVGs into a self-contained,
 * accessible `<figure class="coral-markdown-figure">` HTML fragment with zero
 * client JavaScript and responsive light/dark CSS framing.
 */
export function formatCoralFigureHtml(input: CoralFigureHtmlInput): string {
  if (!input.lightSvg && !input.darkSvg) {
    throw new Error('formatCoralFigureHtml requires at least one of lightSvg or darkSvg.');
  }

  const safeHref = input.sourceHref !== undefined
    ? validateCoralSourceHref(input.sourceHref)
    : undefined;
  const maxWidthPx = sanitizeMaxWidthPx(input.maxWidthPx);

  const alt = (input.alt ?? input.title ?? 'Coral diagram').trim() || 'Coral diagram';
  const title = (input.title ?? alt).trim() || 'Coral diagram';
  const desc = alt;

  const seed = `${input.idPrefix ?? ''}|${alt}|${input.lightSvg ?? ''}|${input.darkSvg ?? ''}`;
  const figureId = input.idPrefix
    ? sanitizeIdToken(input.idPrefix)
    : `coral-fig-${fnv1aHex(seed)}`;

  const hasBoth = Boolean(input.lightSvg && input.darkSvg);
  const lightMarkup = input.lightSvg
    ? scopeSvgDomIds(
        ensureSvgAccessibleMarkup(input.lightSvg.trim(), { alt, title, desc }),
        `${figureId}-light`,
      )
    : undefined;
  const darkMarkup = input.darkSvg
    ? scopeSvgDomIds(
        ensureSvgAccessibleMarkup(input.darkSvg.trim(), { alt, title, desc }),
        `${figureId}-dark`,
      )
    : undefined;

  const sel = `[data-coral-figure="${figureId}"]`;
  const cssRules = [
    `${sel} { width: 100%; max-width: ${maxWidthPx}px; margin: 1.5rem auto; }`,
    `${sel} .coral-markdown-canvas { width: 100%; overflow-x: auto; }`,
    `${sel} svg { width: 100%; max-width: ${maxWidthPx}px; height: auto; display: block; }`,
    `${sel} .coral-markdown-caption { margin-top: 0.5rem; font-size: 0.875rem; opacity: 0.85; display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: space-between; align-items: baseline; }`,
  ];

  if (hasBoth) {
    cssRules.push(
      `${sel} .coral-theme-light { display: block; }`,
      `${sel} .coral-theme-dark { display: none; }`,
      `@media (prefers-color-scheme: dark) { ${sel} .coral-theme-light { display: none; } ${sel} .coral-theme-dark { display: block; } }`,
      `.light ${sel} .coral-theme-light, [data-theme="light"] ${sel} .coral-theme-light { display: block; }`,
      `.light ${sel} .coral-theme-dark, [data-theme="light"] ${sel} .coral-theme-dark { display: none; }`,
      `.dark ${sel} .coral-theme-light, :root.dark ${sel} .coral-theme-light, [data-theme="dark"] ${sel} .coral-theme-light { display: none; }`,
      `.dark ${sel} .coral-theme-dark, :root.dark ${sel} .coral-theme-dark, [data-theme="dark"] ${sel} .coral-theme-dark { display: block; }`,
    );
  }

  const canvasParts: string[] = [];
  if (lightMarkup) {
    canvasParts.push(
      hasBoth
        ? `<div class="coral-theme-light">${lightMarkup}</div>`
        : `<div class="coral-theme-single">${lightMarkup}</div>`,
    );
  }
  if (darkMarkup) {
    canvasParts.push(
      hasBoth
        ? `<div class="coral-theme-dark">${darkMarkup}</div>`
        : `<div class="coral-theme-single">${darkMarkup}</div>`,
    );
  }

  const captionParts: string[] = [];
  if (input.caption && input.caption.trim()) {
    captionParts.push(`<span class="coral-markdown-caption-text">${escapeHtml(input.caption.trim())}</span>`);
  }
  if (safeHref) {
    const label = (input.sourceLabel ?? DEFAULT_SOURCE_LABEL).trim() || DEFAULT_SOURCE_LABEL;
    captionParts.push(
      `<a class="coral-markdown-source-link" href="${escapeHtml(safeHref)}">${escapeHtml(label)}</a>`,
    );
  }
  const figcaption = captionParts.length > 0
    ? `<figcaption class="coral-markdown-caption">${captionParts.join(' ')}</figcaption>`
    : '';

  return [
    `<figure class="coral-markdown-figure" data-coral-figure="${figureId}" style="width: 100%; max-width: ${maxWidthPx}px; margin: 1.5rem auto;">`,
    `<style>${cssRules.join('\n')}</style>`,
    `<div class="coral-markdown-canvas">${canvasParts.join('')}</div>`,
    figcaption,
    '</figure>',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Formats diagnostics into an accessible, XSS-safe error callout when
 * `onError: 'callout'` is configured.
 */
export function formatCoralErrorCalloutHtml(
  diagnostics: readonly CoralMarkdownDiagnostic[],
  title?: string,
): string {
  const heading = title?.trim()
    ? `Coral diagram error (${title.trim()})`
    : 'Coral diagram error';
  const items = diagnostics.map((d) => {
    const loc = d.line !== undefined
      ? ` (line ${d.line}${d.column !== undefined ? `:${d.column}` : ''})`
      : '';
    return `<li><code>${escapeHtml(d.code)}</code>${escapeHtml(loc)}: ${escapeHtml(d.message)}</li>`;
  });
  return [
    '<div class="coral-markdown-error" role="alert" style="border: 1px solid #d93025; border-radius: 6px; padding: 0.75rem 1rem; margin: 1rem 0;">',
    `<p style="margin: 0 0 0.5rem 0; font-weight: 600;">${escapeHtml(heading)}</p>`,
    `<ul style="margin: 0; padding-left: 1.25rem;">${items.join('')}</ul>`,
    '</div>',
  ].join('\n');
}

function toDiagnostic(item: {
  severity?: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  range?: { start: { line: number; column: number } };
  position?: { line: number; column: number };
}): CoralMarkdownDiagnostic {
  const start = item.range?.start ?? item.position;
  return {
    severity: item.severity ?? 'error',
    code: item.code,
    message: item.message,
    ...(start ? { line: start.line, column: start.column } : {}),
  };
}

async function renderSingleThemeSvg(
  source: string,
  options: {
    style: CoralMarkdownStyle;
    theme: 'light' | 'dark';
    direction?: CoralMarkdownDirection;
    title?: string;
    description?: string;
  },
): Promise<
  | {
      ok: true;
      svg: string;
      diagramType: string;
      nodeCount: number;
    }
  | {
      ok: false;
      diagnostics: CoralMarkdownDiagnostic[];
    }
> {
  if (detectFormat(source).format === 'coral-document') {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'coral.markdown.workspace-json.unsupported',
          message:
            'Workspace JSON (.coral.json) files contain editor state, not raw .coral source.',
          line: 1,
          column: 1,
        },
      ],
    };
  }

  const installedDocument = parseInstalledDocument028(source);
  const syntaxErrors = [
    ...installedDocument.header.diagnostics.map((d) => toDiagnostic({ ...d, severity: 'error' })),
    ...installedDocument.syntax.diagnostics
      .filter((d) => d.severity === 'error')
      .map((d) => toDiagnostic(d)),
  ];
  if (syntaxErrors.length > 0 || !installedDocument.header.header) {
    return {
      ok: false,
      diagnostics:
        syntaxErrors.length > 0
          ? syntaxErrors
          : [{ severity: 'error', code: 'header.diagram.required', message: 'Coral @diagram header is required.' }],
    };
  }

  const sourceProjection = projectInstalledSourceToSuccessor028(source);
  if (!sourceProjection.graph) {
    return {
      ok: false,
      diagnostics:
        sourceProjection.diagnostics.length > 0
          ? sourceProjection.diagnostics.map((d) => toDiagnostic({ ...d, severity: 'error' }))
          : [{ severity: 'error', code: 'coral.successor.projection.unsupported', message: 'Saved Coral source cannot be projected without loss.' }],
    };
  }

  const successorGraph = sourceProjection.graph;
  const fragmentDeclarations = installedDocument.syntax.statements.filter(
    (item): item is CandidateFragmentSyntax => item.kind === 'fragment',
  );
  if (successorGraph.interaction) {
    const fragmentIssues = sequenceFragmentDisplayDiagnostics028(fragmentDeclarations, successorGraph);
    if (fragmentIssues.length > 0) {
      return { ok: false, diagnostics: fragmentIssues.map((d) => toDiagnostic(d)) };
    }
  }

  const portDeclarations = installedDocument.syntax.statements.filter(
    (item): item is CandidatePortSyntax => item.kind === 'port',
  );
  if (successorGraph.interaction && portDeclarations.length > 0) {
    return {
      ok: false,
      diagnostics: sequenceSourcePortCapabilityDiagnostics028(portDeclarations).map((d) =>
        toDiagnostic({ ...d, severity: 'error' }),
      ),
    };
  }
  if (successorGraph.interaction) {
    const integrity = assessInstalledSuccessorSourceIntegrity028(installedDocument, successorGraph);
    if (integrity.length > 0) {
      return {
        ok: false,
        diagnostics: integrity.map((d) => toDiagnostic({ ...d, severity: 'error' })),
      };
    }
  }

  let displayGraph: GraphIR;
  let semanticInterpretations:
    | ReturnType<typeof successorSourceDisplayWithSemanticPorts028>['semanticInterpretations']
    | undefined;
  try {
    if (successorGraph.interaction) {
      displayGraph = successorSourceDisplay028(successorGraph);
    } else {
      const paired = successorSourceDisplayWithSemanticPorts028(successorGraph);
      displayGraph = paired.display;
      semanticInterpretations = paired.semanticInterpretations;
    }
  } catch (cause) {
    const diag = successorDisplayFailureDiagnostic028(
      cause,
      successorGraph,
      installedDocument,
      'coral.successor.display.unsupported',
    );
    return { ok: false, diagnostics: [toDiagnostic({ ...diag, severity: 'error' })] };
  }

  const catalogInterpretations = semanticInterpretations ?? resolveSuccessorGraphNodes028(successorGraph);
  const sourceIssues = [
    ...sourceNodeCatalogChoiceDiagnostics028(
      installedDocument.syntax.statements.filter((item): item is CandidateNodeSyntax => item.kind === 'node'),
      catalogInterpretations,
    ),
    ...sourcePortDeclarationDiagnostics028(portDeclarations, catalogInterpretations),
  ];
  if (sourceIssues.length > 0) {
    return { ok: false, diagnostics: sourceIssues.map((d) => toDiagnostic({ ...d, severity: 'error' })) };
  }

  const validation = validateIR(spatialValidationGraph028(displayGraph));
  const portReferences = semanticInterpretations
    ? assessSuccessorSourcePortReferences028(
        successorGraph,
        installedWrittenPortReferenceRanges028(installedDocument),
        semanticInterpretations,
      )
    : undefined;
  const portableErrors = validation.errors.filter(
    (err) => err.code !== 'INVALID_PORT_REFERENCE' || !portReferences?.supersededGraphIrPaths.has(err.path),
  );
  if (portableErrors.length > 0) {
    return {
      ok: false,
      diagnostics: portableErrors.map((err) => ({
        severity: 'error',
        code: err.code,
        message: `${err.path || '/'}: ${err.message}`,
      })),
    };
  }
  const semanticPortErrors = portReferences?.assessments.flatMap(({ assessment }) => assessment.diagnostics) ?? [];
  if (semanticPortErrors.length > 0) {
    return {
      ok: false,
      diagnostics: semanticPortErrors.map((d) => toDiagnostic({ ...d, severity: 'error' })),
    };
  }
  if (isSequenceGraph(displayGraph)) {
    const seqIssues = validateSequenceInteraction(displayGraph);
    if (seqIssues.length > 0) {
      return {
        ok: false,
        diagnostics: seqIssues.map((d) => ({ severity: 'error', code: d.code, message: d.message })),
      };
    }
  }

  const direction = options.direction ?? installedDocument.syntax.layoutOptions028?.direction ?? 'RIGHT';
  const diagramType = installedDocument.header.header.diagramType;
  const nodeCount = displayGraph.nodes.length;
  const isParrotfish = options.style === 'parrotfish';
  const svgOptions: SvgOptions = {
    theme: options.theme,
    style: options.style === 'lowfi' ? 'lowfi' : 'hifi',
    renderStyle: options.style === 'parrotfish' ? 'hifi' : options.style,
    ...(isParrotfish ? { parrotfish: PARROTFISH_MODEL_0215 } : {}),
    layoutDirection: direction,
    notation: diagramType,
    ...(options.title ? { title: options.title } : {}),
    ...(options.description ? { description: options.description } : {}),
  };

  try {
    const laidOut = await layoutGraphForSvg(displayGraph, {
      direction,
      svgOptions,
      ...(semanticInterpretations ? { semanticInterpretations } : {}),
    });
    const svg = renderSvg(laidOut, {
      ...svgOptions,
      edgeRoutes: laidOut.edgeRoutes,
      semanticGraph: displayGraph,
      successorSource: successorGraph,
    });
    return { ok: true, svg, diagramType, nodeCount };
  } catch (error) {
    if (error instanceof RenderCapabilityError || error instanceof SpatialLayoutError) {
      const located = sourceSpatialFailureDiagnostics028(error, installedDocument);
      return {
        ok: false,
        diagnostics:
          located.length > 0
            ? located.map((d) => toDiagnostic({ ...d, severity: 'error' }))
            : [{ severity: 'error', code: 'coral.markdown.render.capability', message: error.message }],
      };
    }
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'coral.markdown.render.failed',
          message: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }
}

/**
 * Renders a saved `.coral` source block into accessible, responsive,
 * dual-theme `<figure class="coral-markdown-figure">` HTML.
 */
export async function renderCoralMarkdownBlock(
  source: string,
  options: CoralMarkdownRenderOptions = {},
): Promise<CoralMarkdownRenderResult> {
  const style: CoralMarkdownStyle = options.style ?? 'anemone';
  const theme: CoralMarkdownTheme = options.theme ?? 'both';
  const maxWidthPx = sanitizeMaxWidthPx(options.maxWidthPx);
  const onError: CoralMarkdownErrorMode = options.onError ?? 'throw';

  if (options.sourceHref !== undefined) {
    validateCoralSourceHref(options.sourceHref);
  }

  let lightSvg: string | undefined;
  let darkSvg: string | undefined;
  let diagramType = 'diagram';
  let nodeCount = 0;

  const themesToRender: Array<'light' | 'dark'> =
    theme === 'both' ? ['light', 'dark'] : [theme];

  for (const currentTheme of themesToRender) {
    const rendered = await renderSingleThemeSvg(source, {
      style,
      theme: currentTheme,
      direction: options.direction,
      title: options.title,
      description: options.alt ?? options.caption,
    });
    if (!rendered.ok) {
      if (onError === 'callout') {
        const alt = options.alt ?? options.title ?? 'Coral diagram error';
        return {
          ok: false,
          html: formatCoralErrorCalloutHtml(rendered.diagnostics, options.title),
          alt,
          diagnostics: rendered.diagnostics,
        };
      }
      const summary = rendered.diagnostics
        .map((d) => `[${d.code}] ${d.message}`)
        .join('; ');
      throw new CoralMarkdownRenderError(
        `Failed to render Coral markdown block: ${summary}`,
        rendered.diagnostics,
      );
    }
    diagramType = rendered.diagramType;
    nodeCount = rendered.nodeCount;
    if (currentTheme === 'light') {
      lightSvg = rendered.svg;
    } else {
      darkSvg = rendered.svg;
    }
  }

  const derivedAlt = (
    options.alt ??
    options.title ??
    `Coral ${diagramType} diagram with ${nodeCount} ${nodeCount === 1 ? 'node' : 'nodes'}`
  ).trim();
  const title = (options.title ?? derivedAlt).trim();

  const html = formatCoralFigureHtml({
    lightSvg,
    darkSvg,
    alt: derivedAlt,
    title,
    caption: options.caption,
    sourceHref: options.sourceHref,
    sourceLabel: options.sourceLabel,
    maxWidthPx,
    idPrefix: options.idPrefix,
  });

  return {
    ok: true,
    html,
    ...(lightSvg !== undefined ? { lightSvg } : {}),
    ...(darkSvg !== undefined ? { darkSvg } : {}),
    alt: derivedAlt,
    diagnostics: [],
  };
}

/**
 * Resolves an external `.coral` file reference when a fence omits inline source
 * and specifies `source="./path.coral"`. Enforces href validation, `.coral`
 * extension, relative path restriction, and realpath confinement inside
 * `options.baseDir ?? dirname(filePath)`.
 */
export async function resolveExternalCoralSource(
  sourceRef: string,
  options: Pick<CoralMarkdownPluginOptions, 'resolveSource' | 'baseDir'>,
  filePath?: string,
): Promise<string> {
  if (!options.resolveSource) {
    const trimmed = sourceRef.trim();
    if (trimmed.startsWith('/') || trimmed.startsWith('\\') || /^[A-Za-z]:[\\/]/.test(trimmed)) {
      throw new Error(
        `Refusing to load external Coral source "${trimmed}": absolute paths are not permitted.`,
      );
    }
  }
  const safeRef = validateCoralSourceHref(sourceRef);
  if (options.resolveSource) {
    return options.resolveSource(safeRef, { filePath, baseDir: options.baseDir });
  }
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(safeRef)) {
    throw new Error(
      `Refusing to load external Coral source "${safeRef}": remote URLs are not permitted by default filesystem resolution.`,
    );
  }
  if (safeRef.startsWith('/') || safeRef.startsWith('\\') || /^[A-Za-z]:/.test(safeRef)) {
    throw new Error(
      `Refusing to load external Coral source "${safeRef}": absolute paths are not permitted.`,
    );
  }
  if (!safeRef.toLowerCase().endsWith('.coral')) {
    throw new Error(
      `Refusing to load external Coral source "${safeRef}": only .coral files may be loaded.`,
    );
  }

  const fsSpecifier = 'node:fs/promises';
  const pathSpecifier = 'node:path';
  const [fsMod, pathMod] = (await Promise.all([
    import(fsSpecifier),
    import(pathSpecifier),
  ])) as [
    {
      readFile: (path: string, encoding: 'utf8') => Promise<string>;
      realpath: (path: string) => Promise<string>;
    },
    {
      dirname: (path: string) => string;
      isAbsolute: (path: string) => boolean;
      relative: (from: string, to: string) => string;
      resolve: (...paths: string[]) => string;
    },
  ];
  if (pathMod.isAbsolute(safeRef)) {
    throw new Error(
      `Refusing to load external Coral source "${safeRef}": absolute paths are not permitted.`,
    );
  }

  const anchorDir = filePath ? pathMod.dirname(filePath) : options.baseDir;
  const confinementRoot = options.baseDir ?? anchorDir;
  if (!anchorDir || !confinementRoot) {
    throw new Error(
      `Cannot resolve external Coral source "${safeRef}" without baseDir, file path, or resolveSource callback.`,
    );
  }

  const candidatePath = pathMod.resolve(anchorDir, safeRef);
  const [realRoot, realTarget] = await Promise.all([
    fsMod.realpath(confinementRoot),
    fsMod.realpath(candidatePath),
  ]);
  const rel = pathMod.relative(realRoot, realTarget);
  if (
    !rel ||
    rel === '..' ||
    rel.startsWith('../') ||
    rel.startsWith('..\\') ||
    pathMod.isAbsolute(rel)
  ) {
    throw new Error(
      `Refusing to load external Coral source "${safeRef}": resolved path escapes confinement root.`,
    );
  }
  return fsMod.readFile(realTarget, 'utf8');
}
