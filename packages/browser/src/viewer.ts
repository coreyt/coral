/**
 * `@coral-viz/browser/viewer` — ultra-light pre-rendered SVG embed viewer.
 *
 * Zero ELK, zero parser, zero render runtime, zero embedded fonts, zero network
 * fetches. Mounts pre-rendered Coral SVG (or light/dark SVG pairs) inside
 * nested open ShadowRoots (isolating host CSS from viewer chrome and SVG styles
 * from viewer controls) with responsive framing, accessibility attributes,
 * optional `.coral` source link, optional zoom/reset controls, and fail-closed
 * hostile SVG refusal.
 */
import { CoralRenderError } from './errors.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const ELEMENT_NODE = 1;
const DOCUMENT_NODE = 9;
const DOCUMENT_FRAGMENT_NODE = 11;
const DEFAULT_MIN_ZOOM = 0.5;
const DEFAULT_MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

/** Minimal ShadowRoot SVG surface reset matching Coral's shadow isolation contract. */
const VIEWER_SURFACE_CSS =
  'svg{fill:#000000;fill-opacity:1;fill-rule:nonzero;stroke:none;stroke-opacity:1;' +
  'stroke-width:1px;stroke-linecap:butt;stroke-linejoin:miter;stroke-miterlimit:4;stroke-dasharray:none;stroke-dashoffset:0;' +
  'paint-order:normal;marker:none;clip-rule:nonzero;color-interpolation:sRGB;shape-rendering:auto;text-rendering:auto;' +
  'letter-spacing:normal;word-spacing:normal;direction:ltr;writing-mode:horizontal-tb;font-style:normal;font-variant:normal;' +
  'display:block;max-width:100%;height:auto}';

const VIEWER_FRAME_CSS =
  ':host{display:block;max-width:100%;box-sizing:border-box}' +
  'figure{margin:0;max-width:100%;box-sizing:border-box;border-radius:8px;overflow:hidden;' +
  'border:1px solid var(--coral-viewer-border,#e2e8f0);background:var(--coral-viewer-bg,#ffffff);' +
  'color:var(--coral-viewer-fg,#1e293b)}' +
  'figure[data-theme="dark"]{--coral-viewer-border:#334155;--coral-viewer-bg:#0f172a;--coral-viewer-fg:#e2e8f0}' +
  '.coral-viewport{overflow:auto;max-width:100%;display:flex;justify-content:center;align-items:flex-start;' +
  'padding:12px;box-sizing:border-box}' +
  '.coral-stage{transform-origin:top left;max-width:100%;transition:transform 120ms ease}' +
  '.coral-stage[data-zoomable="true"]{cursor:zoom-in}' +
  '.coral-stage[data-zoomed="true"]{cursor:zoom-out}' +
  'figcaption{padding:8px 12px 0;font:12px/1.4 system-ui,-apple-system,sans-serif;opacity:.85}' +
  '.coral-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;' +
  'padding:6px 12px;border-top:1px solid var(--coral-viewer-border,#e2e8f0);' +
  'font:12px/1.4 system-ui,-apple-system,sans-serif}' +
  '.coral-controls{display:inline-flex;align-items:center;gap:4px}' +
  '.coral-controls button{font:inherit;line-height:1.2;padding:2px 8px;border-radius:4px;' +
  'border:1px solid var(--coral-viewer-border,#cbd5e1);background:transparent;color:inherit;cursor:pointer}' +
  '.coral-controls button:hover{background:rgba(148,163,184,.16)}' +
  '.coral-source-link{color:inherit;text-decoration:underline;font-size:12px}';

const FORBIDDEN_ELEMENTS = new Set([
  'script', 'foreignobject', 'iframe', 'object', 'embed', 'applet',
  'audio', 'video', 'canvas', 'link', 'meta', 'base',
  'form', 'input', 'button', 'textarea', 'select',
  'animate', 'set', 'animatetransform', 'animatemotion', 'discard', 'handler', 'listener',
]);

const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'poster', 'background']);
const ALLOWED_VIEWER_FONT_FAMILIES = new Set([
  'Coral Inter',
  'Coral Lowfi Caveat',
  'Coral Mono',
  'Coral Serif',
  'Coral Source Serif 4',
  'Coral JetBrains Mono',
  'Coral Comic Neue',
]);
const FONT_FACE_RE = /@font-face\{font-family:'([^']+)';font-style:(\w+);font-weight:(\d+(?:\s+\d+)?);[^}]*?src:url\((?:'([^']+)'|([^\s)]+))\)/g;

const adoptedFaces = new WeakMap<Document, Set<string>>();
const scannedElements = new WeakSet<Element>();
const viewerClasses = new WeakSet<CustomElementConstructor>();
let viewerBaseClass: CustomElementConstructor | undefined;
let viewerInsertion = 0;
const viewerNonce = Math.random().toString(36).slice(2, 10).padEnd(6, '0');

/** Active theme mode for `@coral-viz/browser/viewer`. */
export type CoralViewerTheme = 'light' | 'dark' | 'auto';

/** Options for mounting a pre-rendered Coral SVG embed viewer. */
export interface CoralViewerOptions {
  /** Pre-rendered default (light) Coral SVG markup. */
  svg?: string;
  /** Pre-rendered light-theme Coral SVG markup. */
  lightSvg?: string;
  /** Pre-rendered dark-theme Coral SVG markup. */
  darkSvg?: string;
  /** Presentation theme: `'light'`, `'dark'`, or `'auto'` (`prefers-color-scheme`). */
  theme?: CoralViewerTheme;
  /** Accessible diagram description applied to `<figure>` and `<svg>`. */
  alt?: string;
  /** Optional visible `<figcaption>` text. */
  caption?: string;
  /** Optional URL to the adjacent `.coral` source file. */
  sourceHref?: string;
  /** Optional link text for `sourceHref` (default `'View .coral source'`). */
  sourceLabel?: string;
  /** Enable click, wheel, and button zoom/reset controls (default `false`). */
  zoom?: boolean;
  /** Minimum zoom scale factor (default `0.5`). */
  minZoom?: number;
  /** Maximum zoom scale factor (default `4`). */
  maxZoom?: number;
  /** Maximum container width CSS value (default `'100%'`). */
  maxWidth?: string;
}

/** Live handle returned by `mountCoralViewer`. */
export interface CoralViewerHandle {
  /** Host element holding the mounted viewer. */
  readonly host: Element;
  /** Open ShadowRoot isolating the viewer chrome and stage. */
  readonly shadowRoot: ShadowRoot;
  /** Currently resolved visual theme (`'light'` or `'dark'`). */
  getTheme(): 'light' | 'dark';
  /** Switch between `'light'`, `'dark'`, or `'auto'`. */
  setTheme(theme: CoralViewerTheme): void;
  /** Current zoom scale factor (`1` = 100%). */
  getZoom(): number;
  /** Set zoom scale clamped to `[minZoom, maxZoom]`. */
  setZoom(scale: number): void;
  /** Reset zoom scale to `1`. */
  resetZoom(): void;
  /** Merge updated options and re-render the viewer surface. */
  update(options: Partial<CoralViewerOptions>): void;
  /** Remove listeners and clear the viewer's shadow tree. */
  destroy(): void;
}

/** Per-element result returned by `scanCoralViewers`. */
export interface CoralViewerScanResult {
  readonly element: Element;
  readonly status: 'mounted' | 'error';
  readonly handle?: CoralViewerHandle;
  readonly error?: Error;
}

/** Custom element interface registered by `defineCoralViewerElement`. */
export interface CoralViewerElement extends HTMLElement {
  viewerOptions: CoralViewerOptions | undefined;
  readonly handle: CoralViewerHandle | undefined;
}

function requireDom(): void {
  if (typeof document === 'undefined' || typeof DOMParser === 'undefined' || typeof Node === 'undefined') {
    throw new CoralRenderError('coral.browser.environment.unsupported', 'This Coral viewer function needs a browser DOM.');
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function nodeType(value: unknown): number | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  try {
    return Object.getOwnPropertyDescriptor(Node.prototype, 'nodeType')!.get!.call(value) as number;
  } catch {
    return undefined;
  }
}

function resolveTarget(target: Element | string): Element {
  let element: unknown = target;
  if (typeof target === 'string') {
    try {
      element = document.querySelector(target);
    } catch (cause) {
      throw new CoralRenderError('coral.browser.target.missing', `"${target}" is not a valid selector.`, [], { cause });
    }
  }
  if (nodeType(element) !== ELEMENT_NODE) {
    throw new CoralRenderError('coral.browser.target.missing', typeof target === 'string'
      ? `No element matches "${target}".`
      : 'The viewer target is not an element.');
  }
  return element as Element;
}

function normalizeControlFree(value: string): string {
  // Strip ASCII whitespace and control characters to prevent scheme smuggling.
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code > 32 && code !== 127) out += value[i];
  }
  return out.toLowerCase();
}

function validateSourceHref(href: unknown): string {
  if (typeof href !== 'string') {
    throw new CoralRenderError('coral.browser.option.invalid', 'Option "sourceHref" must be a string.');
  }
  const trimmed = href.trim();
  if (!trimmed) {
    throw new CoralRenderError('coral.browser.option.invalid', 'Option "sourceHref" must be a non-empty URL or path.');
  }
  const normalized = normalizeControlFree(trimmed);
  if (/^[/\\]{2}/.test(normalized)) {
    throw new CoralRenderError('coral.browser.option.invalid', 'Option "sourceHref" must not use a protocol-relative URL.');
  }
  const schemeMatch = /^([a-z][a-z0-9+.-]*):/.exec(normalized);
  if (schemeMatch && schemeMatch[1] !== 'http' && schemeMatch[1] !== 'https') {
    throw new CoralRenderError('coral.browser.option.invalid',
      `Option "sourceHref" uses disallowed scheme "${schemeMatch[1]}:".`);
  }
  return trimmed;
}

function assertSafeStyleText(css: string): void {
  if (css.includes('\\')) {
    throw new CoralRenderError('coral.browser.input.invalid', 'Refused SVG with CSS backslash escape.');
  }
  const uncommented = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const normalized = normalizeControlFree(uncommented);
  if (normalized.includes('@import') || normalized.includes('expression(')
    || normalized.includes('javascript:') || normalized.includes('vbscript:')
    || normalized.includes('-moz-binding') || normalized.includes('behavior:')
    || normalized.includes('image-set(') || normalized.includes('cross-fade(')
    || normalized.includes('src(')) {
    throw new CoralRenderError('coral.browser.input.invalid', 'Refused SVG with disallowed CSS construct.');
  }
  for (const match of uncommented.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi)) {
    const raw = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    const clean = normalizeControlFree(raw);
    if (clean.startsWith('#')) continue;
    if (clean.startsWith('data:font/woff2;base64,')) continue;
    throw new CoralRenderError('coral.browser.input.invalid', 'Refused SVG with external or unsafe CSS url().');
  }
}

function assertSafeAttributeValue(
  localName: string,
  name: string,
  value: string,
  _namespaceURI: string | null,
): void {
  const lowerLocal = localName.toLowerCase();
  const lowerName = name.toLowerCase();
  if (lowerLocal.startsWith('on') || lowerName.startsWith('on')) {
    throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing event handler attribute "${name}".`);
  }
  if (lowerLocal === 'base') {
    throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing disallowed "${name}" attribute.`);
  }
  const normalized = normalizeControlFree(value);
  if (normalized.includes('javascript:') || normalized.includes('vbscript:')) {
    throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing unsafe script URI in "${name}".`);
  }
  if (URL_ATTRS.has(lowerLocal) || URL_ATTRS.has(lowerName)) {
    if (!normalized.startsWith('#')) {
      throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing external or non-fragment "${name}" reference.`);
    }
  }
  if (lowerLocal === 'style') {
    assertSafeStyleText(value);
  } else {
    if (normalized.includes('image-set(') || normalized.includes('cross-fade(') || normalized.includes('src(')) {
      throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing disallowed function in "${name}".`);
    }
    if (/url\s*\(/i.test(value)) {
      for (const match of value.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi)) {
        const raw = (match[1] ?? match[2] ?? match[3] ?? '').trim();
        if (!normalizeControlFree(raw).startsWith('#')) {
          throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing non-local url() in "${name}".`);
        }
      }
    }
  }
}

function parseAndValidateSvg(markup: string, owner: Document): Element {
  if (typeof markup !== 'string' || markup.trim().length === 0) {
    throw new CoralRenderError('coral.browser.input.invalid', 'Viewer requires non-empty SVG markup.');
  }
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = parsed.documentElement;
  if (parsed.getElementsByTagName('parsererror').length > 0 || !root || root.namespaceURI !== SVG_NS || root.localName !== 'svg') {
    throw new CoralRenderError('coral.browser.input.invalid', 'Refused non-SVG or malformed XML markup.');
  }
  const elements = [root, ...root.querySelectorAll('*')];
  for (const el of elements) {
    const tag = el.localName.toLowerCase();
    if (FORBIDDEN_ELEMENTS.has(tag)) {
      throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing disallowed <${tag}> element.`);
    }
    if (el.namespaceURI !== SVG_NS) {
      throw new CoralRenderError('coral.browser.input.invalid', `Refused SVG containing non-SVG namespace "${String(el.namespaceURI ?? '')}".`);
    }
    for (const attr of [...el.attributes]) {
      assertSafeAttributeValue(attr.localName, attr.name, attr.value, attr.namespaceURI);
    }
    if (tag === 'style') {
      assertSafeStyleText(el.textContent ?? '');
    }
  }
  return owner.importNode(root, true);
}

function isolateViewerIds(svg: Element): void {
  const prefix = `coral-v-${viewerNonce}-${++viewerInsertion}-`;
  const renamed = new Map<string, string>();
  for (const element of [svg, ...svg.querySelectorAll('[id]')]) {
    const id = element.getAttribute('id');
    if (id === null) continue;
    renamed.set(id, prefix + id);
    element.setAttribute('id', prefix + id);
  }
  if (renamed.size === 0) return;
  for (const element of [svg, ...svg.querySelectorAll('*')]) {
    for (const attribute of [...element.attributes]) {
      const { localName, name, value } = attribute;
      let next = value;
      if (localName === 'aria-labelledby' || localName === 'aria-describedby') {
        next = value.split(/\s+/).map((token) => renamed.get(token) ?? token).join(' ');
      } else if (localName === 'href' && value.startsWith('#')) {
        next = `#${renamed.get(value.slice(1)) ?? value.slice(1)}`;
      } else if (value.includes('url(#')) {
        next = value.replace(/url\(#([^)]+)\)/g, (match, id: string) => (renamed.has(id) ? `url(#${renamed.get(id)})` : match));
      }
      if (next !== value) element.setAttributeNS(attribute.namespaceURI, name, next);
    }
  }
}

function adoptViewerFontFaces(svg: Element, owner: Document): void {
  const OwnerFontFace = (owner.defaultView as (Window & typeof globalThis) | null)?.FontFace
    ?? (typeof FontFace === 'undefined' ? undefined : FontFace);
  if (!OwnerFontFace || !owner.fonts) return;
  let adopted = adoptedFaces.get(owner);
  if (!adopted) adoptedFaces.set(owner, adopted = new Set());
  for (const style of svg.querySelectorAll('style')) {
    for (const [, family, faceStyle, weight, quotedUrl, bareUrl] of (style.textContent ?? '').matchAll(FONT_FACE_RE)) {
      if (!ALLOWED_VIEWER_FONT_FAMILIES.has(family)) continue;
      const url = (quotedUrl ?? bareUrl ?? '').trim();
      if (!normalizeControlFree(url).startsWith('data:font/woff2;base64,')) continue;
      const key = `${family}:${faceStyle}:${weight}`;
      if (adopted.has(key)) continue;
      adopted.add(key);
      const face = new OwnerFontFace(family, `url(${url})`, { style: faceStyle, weight, display: 'block' });
      owner.fonts.add(face);
      face.load().catch(() => { /* text falls back to next family */ });
    }
  }
}

function viewerSurfaceOf(target: Element): ShadowRoot {
  const own = target.shadowRoot;
  if (own && target.hasAttribute('data-coral-viewer-surface')) return own;
  if (!own) {
    try {
      const root = target.attachShadow({ mode: 'open' });
      target.setAttribute('data-coral-viewer-surface', '');
      target.replaceChildren();
      return root;
    } catch { /* element type cannot attach a shadow root */ }
  }
  const span = [...target.children].find((child) => child.localName === 'span' && child.hasAttribute('data-coral-viewer-surface'));
  if (span?.shadowRoot) return span.shadowRoot;
  const created = target.ownerDocument.createElement('span');
  const root = created.attachShadow({ mode: 'open' });
  created.setAttribute('data-coral-viewer-surface', '');
  target.replaceChildren(created);
  return root;
}

function resolveColorScheme(owner: Document): 'light' | 'dark' {
  const view = owner.defaultView;
  if (view && typeof view.matchMedia === 'function') {
    return view.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function optionalStringOption(value: unknown, name: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new CoralRenderError('coral.browser.option.invalid', `Option "${name}" must be a string.`);
  }
  return value;
}

function validateViewerOptions(options: unknown): {
  lightSvg: string;
  darkSvg?: string;
  theme: CoralViewerTheme;
  alt?: string;
  caption?: string;
  sourceHref?: string;
  sourceLabel: string;
  zoom: boolean;
  minZoom: number;
  maxZoom: number;
  maxWidth: string;
} {
  if (!isPlainObject(options)) {
    throw new CoralRenderError('coral.browser.option.invalid', 'Viewer options must be a plain object.');
  }
  const lightSvg = options.lightSvg ?? options.svg;
  const darkSvg = options.darkSvg;
  if (lightSvg !== undefined && typeof lightSvg !== 'string') {
    throw new CoralRenderError('coral.browser.option.invalid', 'Option "svg"/"lightSvg" must be a string.');
  }
  if (darkSvg !== undefined && typeof darkSvg !== 'string') {
    throw new CoralRenderError('coral.browser.option.invalid', 'Option "darkSvg" must be a string.');
  }
  if (!lightSvg && !darkSvg) {
    throw new CoralRenderError('coral.browser.option.invalid', 'Viewer options must provide "svg", "lightSvg", or "darkSvg".');
  }
  const theme = (options.theme ?? (darkSvg && lightSvg ? 'auto' : darkSvg ? 'dark' : 'light')) as CoralViewerTheme;
  if (theme !== 'light' && theme !== 'dark' && theme !== 'auto') {
    throw new CoralRenderError('coral.browser.option.invalid', 'Option "theme" must be "light", "dark", or "auto".');
  }
  const minZoom = options.minZoom ?? DEFAULT_MIN_ZOOM;
  const maxZoom = options.maxZoom ?? DEFAULT_MAX_ZOOM;
  if (typeof minZoom !== 'number' || !Number.isFinite(minZoom) || minZoom <= 0
    || typeof maxZoom !== 'number' || !Number.isFinite(maxZoom) || maxZoom < minZoom) {
    throw new CoralRenderError('coral.browser.option.invalid', 'Options "minZoom" and "maxZoom" must be positive finite numbers with minZoom <= maxZoom.');
  }
  const alt = optionalStringOption(options.alt, 'alt');
  const caption = optionalStringOption(options.caption, 'caption');
  const sourceLabel = optionalStringOption(options.sourceLabel, 'sourceLabel') ?? 'View .coral source';
  const maxWidth = optionalStringOption(options.maxWidth, 'maxWidth') ?? '100%';
  const sourceHref = options.sourceHref !== undefined ? validateSourceHref(options.sourceHref) : undefined;
  return {
    lightSvg: lightSvg ?? darkSvg!,
    ...(darkSvg !== undefined ? { darkSvg } : {}),
    theme,
    ...(alt !== undefined ? { alt } : {}),
    ...(caption !== undefined ? { caption } : {}),
    ...(sourceHref !== undefined ? { sourceHref } : {}),
    sourceLabel,
    zoom: Boolean(options.zoom),
    minZoom,
    maxZoom,
    maxWidth,
  };
}

/**
 * Mount a pre-rendered Coral SVG (or dual light/dark SVG pair) inside an
 * isolated open ShadowRoot on `target`.
 */
export function mountCoralViewer(target: Element | string, options: CoralViewerOptions): CoralViewerHandle {
  requireDom();
  const host = resolveTarget(target);
  const owner = host.ownerDocument;
  if (!isPlainObject(options)) {
    throw new CoralRenderError('coral.browser.option.invalid', 'Viewer options must be a plain object.');
  }
  let currentOptions: CoralViewerOptions = { ...options };
  let config = validateViewerOptions(currentOptions);

  // Validate all provided SVG variants up-front before touching the DOM.
  let parsedLight = parseAndValidateSvg(config.lightSvg, owner);
  let parsedDark = config.darkSvg !== undefined ? parseAndValidateSvg(config.darkSvg, owner) : undefined;

  const shadowRoot = viewerSurfaceOf(host);
  let zoomScale = 1;
  let mediaQuery: MediaQueryList | undefined;
  let mediaListener: (() => void) | undefined;
  let destroyed = false;

  const activeTheme = (): 'light' | 'dark' =>
    config.theme === 'auto' ? resolveColorScheme(owner) : config.theme;

  const detachMedia = (): void => {
    if (mediaQuery && mediaListener) {
      mediaQuery.removeEventListener?.('change', mediaListener);
    }
    mediaQuery = undefined;
    mediaListener = undefined;
  };

  let stageEl: HTMLElement | undefined;
  let zoomReadout: HTMLElement | undefined;

  const applyZoomUi = (): void => {
    if (!stageEl) return;
    stageEl.style.transform = zoomScale === 1 ? '' : `scale(${zoomScale})`;
    stageEl.setAttribute('data-zoomed', zoomScale !== 1 ? 'true' : 'false');
    if (zoomReadout) {
      zoomReadout.textContent = `${Math.round(zoomScale * 100)}%`;
    }
  };

  const renderViewer = (): void => {
    if (destroyed) return;
    const resolvedTheme = activeTheme();
    const chosenTemplate = resolvedTheme === 'dark' && parsedDark ? parsedDark : parsedLight;
    const svg = owner.importNode(chosenTemplate, true);
    isolateViewerIds(svg);
    const titleText = [...svg.children].find((child) => child.localName === 'title')?.textContent?.trim();
    const label = config.alt ?? titleText ?? 'Coral diagram';
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);

    if (shadowRoot.getRootNode() !== owner) adoptViewerFontFaces(svg, owner);

    const frameStyle = owner.createElement('style');
    frameStyle.textContent = VIEWER_FRAME_CSS;

    const figure = owner.createElement('figure');
    figure.setAttribute('data-coral-viewer-figure', '');
    figure.setAttribute('data-theme', resolvedTheme);
    figure.setAttribute('aria-label', label);
    figure.style.maxWidth = config.maxWidth;

    const viewport = owner.createElement('div');
    viewport.setAttribute('class', 'coral-viewport');

    // Mount sanitized SVG in an inner nested shadow root so SVG `<style>` rules
    // cannot restyle or spoof the viewer chrome (toolbar, links, figcaption).
    const stage = owner.createElement('div');
    stage.setAttribute('class', 'coral-stage');
    stage.setAttribute('data-zoomable', config.zoom ? 'true' : 'false');
    const svgShadow = stage.attachShadow({ mode: 'open' });
    const surfaceStyle = owner.createElement('style');
    surfaceStyle.textContent = VIEWER_SURFACE_CSS;
    svgShadow.replaceChildren(surfaceStyle, svg);
    stageEl = stage;
    viewport.append(stage);
    figure.append(viewport);

    if (config.caption) {
      const figcaption = owner.createElement('figcaption');
      figcaption.textContent = config.caption;
      figure.append(figcaption);
    }

    zoomReadout = undefined;
    if (config.zoom || config.sourceHref) {
      const toolbar = owner.createElement('div');
      toolbar.setAttribute('class', 'coral-toolbar');

      if (config.zoom) {
        const controls = owner.createElement('div');
        controls.setAttribute('class', 'coral-controls');

        const zoomOut = owner.createElement('button');
        zoomOut.type = 'button';
        zoomOut.setAttribute('aria-label', 'Zoom out');
        zoomOut.setAttribute('data-coral-zoom', 'out');
        zoomOut.textContent = '-';
        zoomOut.addEventListener('click', () => handle.setZoom(zoomScale - ZOOM_STEP));

        const reset = owner.createElement('button');
        reset.type = 'button';
        reset.setAttribute('aria-label', 'Reset zoom');
        reset.setAttribute('data-coral-zoom', 'reset');
        reset.textContent = `${Math.round(zoomScale * 100)}%`;
        reset.addEventListener('click', () => handle.resetZoom());
        zoomReadout = reset;

        const zoomIn = owner.createElement('button');
        zoomIn.type = 'button';
        zoomIn.setAttribute('aria-label', 'Zoom in');
        zoomIn.setAttribute('data-coral-zoom', 'in');
        zoomIn.textContent = '+';
        zoomIn.addEventListener('click', () => handle.setZoom(zoomScale + ZOOM_STEP));

        controls.append(zoomOut, reset, zoomIn);
        toolbar.append(controls);

        stage.addEventListener('click', () => {
          handle.setZoom(zoomScale === 1 ? Math.min(1.5, config.maxZoom) : 1);
        });
        viewport.addEventListener('wheel', (event: Event) => {
          const wheel = event as WheelEvent;
          if (!wheel.ctrlKey && !wheel.metaKey && zoomScale === 1) return;
          wheel.preventDefault();
          const delta = wheel.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
          handle.setZoom(zoomScale + delta);
        }, { passive: false });
      }

      if (config.sourceHref) {
        const link = owner.createElement('a');
        link.setAttribute('class', 'coral-source-link');
        link.setAttribute('href', config.sourceHref);
        link.setAttribute('rel', 'noopener noreferrer');
        link.textContent = config.sourceLabel;
        toolbar.append(link);
      }

      figure.append(toolbar);
    }

    shadowRoot.replaceChildren(frameStyle, figure);
    applyZoomUi();
    host.setAttribute('data-coral-viewer-state', 'mounted');
    host.setAttribute('data-coral-viewer-theme', resolvedTheme);
  };

  const syncMediaListener = (): void => {
    detachMedia();
    if (config.theme === 'auto' && owner.defaultView && typeof owner.defaultView.matchMedia === 'function') {
      mediaQuery = owner.defaultView.matchMedia('(prefers-color-scheme: dark)');
      mediaListener = () => renderViewer();
      mediaQuery.addEventListener?.('change', mediaListener);
    }
  };

  const handle: CoralViewerHandle = {
    host,
    shadowRoot,
    getTheme: () => activeTheme(),
    setTheme(nextTheme: CoralViewerTheme): void {
      if (nextTheme !== 'light' && nextTheme !== 'dark' && nextTheme !== 'auto') {
        throw new CoralRenderError('coral.browser.option.invalid', 'Option "theme" must be "light", "dark", or "auto".');
      }
      currentOptions = { ...currentOptions, theme: nextTheme };
      config = { ...config, theme: nextTheme };
      syncMediaListener();
      renderViewer();
    },
    getZoom: () => zoomScale,
    setZoom(scale: number): void {
      if (typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) {
        throw new CoralRenderError('coral.browser.option.invalid', 'Zoom scale must be a positive finite number.');
      }
      zoomScale = Number(clamp(scale, config.minZoom, config.maxZoom).toFixed(3));
      applyZoomUi();
    },
    resetZoom(): void {
      zoomScale = 1;
      applyZoomUi();
    },
    update(next: Partial<CoralViewerOptions>): void {
      if (!isPlainObject(next)) {
        throw new CoralRenderError('coral.browser.option.invalid', 'Viewer update options must be a plain object.');
      }
      const merged: CoralViewerOptions = { ...currentOptions, ...next };
      // Allow `update({ svg })` to override a previously configured `lightSvg`.
      if (next.svg !== undefined && next.lightSvg === undefined) {
        delete merged.lightSvg;
      }
      const validated = validateViewerOptions(merged);
      const nextLight = parseAndValidateSvg(validated.lightSvg, owner);
      const nextDark = validated.darkSvg !== undefined ? parseAndValidateSvg(validated.darkSvg, owner) : undefined;
      currentOptions = merged;
      config = validated;
      parsedLight = nextLight;
      parsedDark = nextDark;
      zoomScale = clamp(zoomScale, config.minZoom, config.maxZoom);
      syncMediaListener();
      renderViewer();
    },
    destroy(): void {
      if (destroyed) return;
      destroyed = true;
      detachMedia();
      shadowRoot.replaceChildren();
      host.removeAttribute('data-coral-viewer-state');
      host.removeAttribute('data-coral-viewer-theme');
    },
  };

  syncMediaListener();
  renderViewer();
  return handle;
}

function readElementViewerOptions(element: Element, defaults?: Partial<CoralViewerOptions>): CoralViewerOptions {
  const scriptLight = element.querySelector(
    ':scope > script[type="image/svg+xml"][data-theme="light"], :scope > script[type="image/svg+xml"]:not([data-theme])',
  );
  const scriptDark = element.querySelector(':scope > script[type="image/svg+xml"][data-theme="dark"]');
  const inlineSvg = element.querySelector(':scope > svg');
  const lightSvg = element.getAttribute('data-coral-light-svg')
    ?? element.getAttribute('data-coral-svg')
    ?? scriptLight?.textContent?.trim()
    ?? inlineSvg?.outerHTML
    ?? defaults?.lightSvg
    ?? defaults?.svg;
  const darkSvg = element.getAttribute('data-coral-dark-svg')
    ?? scriptDark?.textContent?.trim()
    ?? defaults?.darkSvg;
  const rawTheme = element.getAttribute('data-coral-theme') ?? defaults?.theme;
  const alt = element.getAttribute('data-coral-alt') ?? defaults?.alt;
  const caption = element.getAttribute('data-coral-caption') ?? defaults?.caption;
  const sourceHref = element.getAttribute('data-coral-source-href') ?? defaults?.sourceHref;
  const sourceLabel = element.getAttribute('data-coral-source-label') ?? defaults?.sourceLabel;
  const rawZoom = element.getAttribute('data-coral-zoom');
  const zoom = rawZoom !== null ? rawZoom !== 'false' && rawZoom !== '0' : defaults?.zoom;
  const maxWidth = element.getAttribute('data-coral-max-width') ?? defaults?.maxWidth;
  return {
    ...defaults,
    ...(lightSvg !== undefined ? { lightSvg } : {}),
    ...(darkSvg !== undefined ? { darkSvg } : {}),
    ...(rawTheme !== undefined ? { theme: rawTheme as CoralViewerTheme } : {}),
    ...(alt !== undefined ? { alt } : {}),
    ...(caption !== undefined ? { caption } : {}),
    ...(sourceHref !== undefined ? { sourceHref } : {}),
    ...(sourceLabel !== undefined ? { sourceLabel } : {}),
    ...(zoom !== undefined ? { zoom } : {}),
    ...(maxWidth !== undefined ? { maxWidth } : {}),
  };
}

/**
 * Scan and mount every `[data-coral-viewer]` element under `root` (and `root`
 * itself) that has not already been mounted by an earlier scan.
 */
export function scanCoralViewers(
  root: ParentNode = globalThis.document,
  defaults?: Partial<CoralViewerOptions>,
): CoralViewerScanResult[] {
  requireDom();
  const type = nodeType(root);
  if (type !== ELEMENT_NODE && type !== DOCUMENT_NODE && type !== DOCUMENT_FRAGMENT_NODE) {
    throw new CoralRenderError('coral.browser.target.missing',
      'The viewer scan root is not an element, document, or document fragment.');
  }
  const candidates = [
    ...(type === ELEMENT_NODE && (root as Element).matches('[data-coral-viewer]') ? [root as Element] : []),
    ...root.querySelectorAll('[data-coral-viewer]'),
  ];
  const claimed = candidates.filter((element) => !scannedElements.has(element));
  for (const element of claimed) scannedElements.add(element);
  return claimed.map((element): CoralViewerScanResult => {
    try {
      const handle = mountCoralViewer(element, readElementViewerOptions(element, defaults));
      return { element, status: 'mounted', handle };
    } catch (caught) {
      const error = caught instanceof Error ? caught : new Error(String(caught));
      return { element, status: 'error', error };
    }
  });
}

function createViewerBase(): CustomElementConstructor {
  return class CoralViewerElementImpl extends HTMLElement {
    #options: CoralViewerOptions | undefined;
    #handle: CoralViewerHandle | undefined;
    #connected = false;

    get viewerOptions(): CoralViewerOptions | undefined {
      return this.#options ? { ...this.#options } : undefined;
    }

    set viewerOptions(value: CoralViewerOptions | undefined) {
      this.#options = value ? { ...value } : undefined;
      if (this.#connected) this.#mount();
    }

    get handle(): CoralViewerHandle | undefined {
      return this.#handle;
    }

    connectedCallback(): void {
      if (Object.hasOwn(this, 'viewerOptions')) {
        const assigned = (this as { viewerOptions?: CoralViewerOptions }).viewerOptions;
        delete (this as { viewerOptions?: CoralViewerOptions }).viewerOptions;
        this.#options = assigned ? { ...assigned } : undefined;
      }
      this.#connected = true;
      this.#mount();
    }

    disconnectedCallback(): void {
      this.#connected = false;
      this.#handle?.destroy();
      this.#handle = undefined;
    }

    #mount(): void {
      const opts = this.#options ?? readElementViewerOptions(this);
      if (!opts.svg && !opts.lightSvg && !opts.darkSvg) return;
      try {
        if (this.#handle) {
          this.#handle.update(opts);
        } else {
          this.#handle = mountCoralViewer(this, opts);
        }
        this.dispatchEvent(new CustomEvent('coral-viewer-mounted', { detail: this.#handle }));
      } catch (error) {
        this.dispatchEvent(new CustomEvent('coral-viewer-error', { detail: error }));
      }
    }
  };
}

/** Register the `<coral-viewer>` custom element. Idempotent for this package's own class. */
export function defineCoralViewerElement(tagName = 'coral-viewer'): CustomElementConstructor {
  if (typeof customElements === 'undefined' || typeof HTMLElement === 'undefined') {
    throw new CoralRenderError('coral.browser.environment.unsupported', 'Custom elements need a browser DOM.');
  }
  const existing = customElements.get(tagName);
  if (existing) {
    if (viewerClasses.has(existing)) return existing;
    throw new CoralRenderError('coral.browser.element.conflict', `<${tagName}> is already defined by another script.`);
  }
  viewerBaseClass ??= createViewerBase();
  const ElementClass = class extends (viewerBaseClass as typeof HTMLElement) {};
  try {
    customElements.define(tagName, ElementClass);
  } catch (cause) {
    throw new CoralRenderError('coral.browser.element.conflict', `"${tagName}" is not a valid custom element name.`, [], { cause });
  }
  viewerClasses.add(ElementClass);
  return ElementClass;
}
