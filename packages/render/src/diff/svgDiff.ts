/**
 * Anchor-aligned pure-XML SVG diff engine, visual overlay generator, and PR
 * Markdown summary formatter for Coral diagrams.
 */
import {
  buildCanonicalSignature,
  canonicalSignaturesEqual,
  extractSvgAnchors,
  parseSvgXmlTree,
  type ExtractedSvgDocument,
  type ExtractedSvgEdgeAnchor,
  type ExtractedSvgNodeAnchor,
  type SvgAnchorKind,
  type SvgBounds,
  type SvgViewBox,
  type SvgXmlElement,
} from './extractSvgAnchors.js';

/** Options controlling {@link diffCoralSvg}. */
export interface CoralSvgDiffOptions {
  /** Coordinate alignment tolerance in SVG user units (pixels). Defaults to `0.5`. */
  tolerancePx?: number;
}

/** Consensus translation vector aligning `before` anchors onto `after` anchors. */
export interface CoralSvgFrameShift {
  /** Consensus horizontal translation (`after.x - before.x`) in pixels. */
  dx: number;
  /** Consensus vertical translation (`after.y - before.y`) in pixels. */
  dy: number;
  /** Number of common anchors aligned within `tolerancePx` by `(dx, dy)`. */
  alignedAnchors: number;
  /** Total number of common anchors evaluated for consensus alignment. */
  totalCommonAnchors: number;
}

/** High-level classification of a diagram diff. */
export type CoralSvgDiffStatus = 'identical' | 'frame-shift-only' | 'changed';

/** Summary record for an added, removed, or unchanged node anchor. */
export interface CoralSvgNodeSummary {
  /** Stable semantic identifier. */
  id: string;
  /** Semantic anchor kind. */
  kind: Exclude<SvgAnchorKind, 'edge' | 'message'>;
  /** Normalized visible label text. */
  label: string;
  /** Bounding box in SVG user coordinates. */
  bounds: SvgBounds;
}

/** Summary record for a node anchor whose net displacement exceeded tolerance after frame alignment. */
export interface CoralSvgMovedNode {
  /** Stable semantic identifier. */
  id: string;
  /** Semantic anchor kind. */
  kind: Exclude<SvgAnchorKind, 'edge' | 'message'>;
  /** Normalized visible label text in the `after` SVG. */
  label: string;
  /** Net horizontal movement after subtracting consensus `frameShift.dx`. */
  netDx: number;
  /** Net vertical movement after subtracting consensus `frameShift.dy`. */
  netDy: number;
  /** Bounding box in the `before` SVG. */
  beforeBounds: SvgBounds;
  /** Bounding box in the `after` SVG. */
  afterBounds: SvgBounds;
}

/** Summary record for a node anchor whose visible label text changed. */
export interface CoralSvgRelabeledNode {
  /** Stable semantic identifier. */
  id: string;
  /** Semantic anchor kind. */
  kind: Exclude<SvgAnchorKind, 'edge' | 'message'>;
  /** Visible label text in the `before` SVG. */
  beforeLabel: string;
  /** Visible label text in the `after` SVG. */
  afterLabel: string;
  /** Bounding box in the `after` SVG. */
  bounds: SvgBounds;
}

/** Summary record for a node anchor whose geometry, size, or styling changed. */
export interface CoralSvgStyledNode {
  /** Stable semantic identifier. */
  id: string;
  /** Semantic anchor kind. */
  kind: Exclude<SvgAnchorKind, 'edge' | 'message'>;
  /** Normalized visible label text. */
  label: string;
  /** Bounding box in the `before` SVG. */
  beforeBounds: SvgBounds;
  /** Bounding box in the `after` SVG. */
  afterBounds: SvgBounds;
}

/** Summary record for an added, removed, or unchanged edge/message anchor. */
export interface CoralSvgEdgeSummary {
  /** Stable semantic identifier. */
  id: string;
  /** Semantic edge kind (`'edge'` or `'message'`). */
  kind: 'edge' | 'message';
  /** Normalized visible label text. */
  label: string;
  /** Bounding box in SVG user coordinates. */
  bounds: SvgBounds;
}

/** Summary record for an edge/message anchor whose route, styling, or label changed. */
export interface CoralSvgChangedEdge {
  /** Stable semantic identifier. */
  id: string;
  /** Semantic edge kind (`'edge'` or `'message'`). */
  kind: 'edge' | 'message';
  /** Visible label text in the `before` SVG. */
  beforeLabel: string;
  /** Visible label text in the `after` SVG. */
  afterLabel: string;
  /** Bounding box in the `before` SVG. */
  beforeBounds: SvgBounds;
  /** Bounding box in the `after` SVG. */
  afterBounds: SvgBounds;
}

/** Categorized node changes returned inside {@link CoralSvgDiffResult}. */
export interface CoralSvgNodeDiff {
  /** Nodes present only in `after`. */
  added: CoralSvgNodeSummary[];
  /** Nodes present only in `before`. */
  removed: CoralSvgNodeSummary[];
  /** Common nodes that moved beyond `tolerancePx` after subtracting `frameShift`. */
  moved: CoralSvgMovedNode[];
  /** Common nodes whose visible label changed. */
  relabeled: CoralSvgRelabeledNode[];
  /** Common nodes whose relative shape, size, or style changed. */
  styledOrResized: CoralSvgStyledNode[];
  /** Common nodes unchanged after anchor alignment. */
  unchanged: CoralSvgNodeSummary[];
}

/** Categorized edge/message changes returned inside {@link CoralSvgDiffResult}. */
export interface CoralSvgEdgeDiff {
  /** Edges or messages present only in `after`. */
  added: CoralSvgEdgeSummary[];
  /** Edges or messages present only in `before`. */
  removed: CoralSvgEdgeSummary[];
  /** Common edges or messages whose aligned route, markers, styling, or label changed. */
  changed: CoralSvgChangedEdge[];
  /** Common edges or messages unchanged after subtracting `frameShift`. */
  unchanged: CoralSvgEdgeSummary[];
}

/** Complete structured diff report returned by {@link diffCoralSvg}. */
export interface CoralSvgDiffResult {
  /** Overall diff status. */
  status: CoralSvgDiffStatus;
  /** Diagram family inferred from the SVGs. */
  diagramKind: 'spatial' | 'sequence';
  /** Alignment tolerance used in pixels. */
  tolerancePx: number;
  /** Consensus translation aligning `before` onto `after`. */
  frameShift: CoralSvgFrameShift;
  /** Whether the root `viewBox` changed beyond `tolerancePx`. */
  viewBoxChanged: boolean;
  /** Root `viewBox` of the `before` SVG. */
  beforeViewBox: SvgViewBox;
  /** Root `viewBox` of the `after` SVG. */
  afterViewBox: SvgViewBox;
  /** Categorized node/participant/sequence-element changes. */
  nodes: CoralSvgNodeDiff;
  /** Categorized edge/message changes. */
  edges: CoralSvgEdgeDiff;
}

/** Optional presentation settings for {@link renderAlignedDiffOverlaySvg}. */
export interface CoralSvgOverlayOptions {
  /** Accessible `<title>` for the generated overlay SVG. */
  title?: string;
}

/** Optional formatting settings for {@link formatDiffSummaryMarkdown}. */
export interface CoralSvgMarkdownOptions {
  /** Optional diagram heading or filename label. */
  heading?: string;
}

function round4(n: number): number {
  const r = Math.round(n * 10000) / 10000;
  return r === 0 ? 0 : r;
}

function round2(n: number): number {
  const r = Math.round(n * 100) / 100;
  return r === 0 ? 0 : r;
}

function cmpCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function viewBoxesEqual(a: SvgViewBox, b: SvgViewBox, tolerancePx: number): boolean {
  return (
    Math.abs(a.x - b.x) <= tolerancePx &&
    Math.abs(a.y - b.y) <= tolerancePx &&
    Math.abs(a.width - b.width) <= tolerancePx &&
    Math.abs(a.height - b.height) <= tolerancePx
  );
}

function computeConsensusFrameShift(
  beforeNodes: readonly ExtractedSvgNodeAnchor[],
  afterByKey: ReadonlyMap<string, ExtractedSvgNodeAnchor>,
  diagramKind: 'spatial' | 'sequence',
  tolerancePx: number,
): CoralSvgFrameShift {
  const allCommon: Array<{ id: string; key: string; kind: ExtractedSvgNodeAnchor['kind']; dx: number; dy: number }> = [];
  for (const b of beforeNodes) {
    const a = afterByKey.get(b.key);
    if (!a) continue;
    allCommon.push({
      id: b.id,
      key: b.key,
      kind: b.kind,
      dx: round4(a.x - b.x),
      dy: round4(a.y - b.y),
    });
  }

  // On sequence diagrams, prefer participants as primary consensus anchors when present
  const participantCommon =
    diagramKind === 'sequence'
      ? allCommon.filter((item) => item.kind === 'participant')
      : [];
  const candidates = participantCommon.length > 0 ? participantCommon : allCommon;
  candidates.sort((a, b) => cmpCodeUnit(a.id, b.id) || cmpCodeUnit(a.key, b.key));

  if (candidates.length === 0) {
    return { dx: 0, dy: 0, alignedAnchors: 0, totalCommonAnchors: 0 };
  }

  let best = candidates[0]!;
  let bestCount = -1;
  let bestManhattan = Infinity;

  for (const cand of candidates) {
    let count = 0;
    for (const other of candidates) {
      if (
        Math.abs(other.dx - cand.dx) <= tolerancePx &&
        Math.abs(other.dy - cand.dy) <= tolerancePx
      ) {
        count += 1;
      }
    }
    const manhattan = Math.abs(cand.dx) + Math.abs(cand.dy);
    const betterCount = count > bestCount;
    const sameCount = count === bestCount;
    const smallerShift = sameCount && manhattan < bestManhattan - 1e-9;
    const sameShift = sameCount && Math.abs(manhattan - bestManhattan) <= 1e-9;
    const earlierId = sameShift && cmpCodeUnit(cand.id, best.id) < 0;

    if (betterCount || smallerShift || earlierId) {
      best = cand;
      bestCount = count;
      bestManhattan = manhattan;
    }
  }

  // Treat sub-tolerance consensus shift as exact (0, 0) so minor sub-pixel jitter does not report a fake shift
  const zeroAligned = candidates.filter(
    (item) => Math.abs(item.dx) <= tolerancePx && Math.abs(item.dy) <= tolerancePx,
  ).length;
  if (zeroAligned === bestCount && Math.abs(best.dx) <= tolerancePx && Math.abs(best.dy) <= tolerancePx) {
    return {
      dx: 0,
      dy: 0,
      alignedAnchors: zeroAligned,
      totalCommonAnchors: candidates.length,
    };
  }

  return {
    dx: round4(best.dx),
    dy: round4(best.dy),
    alignedAnchors: bestCount,
    totalCommonAnchors: candidates.length,
  };
}

function toNodeSummary(anchor: ExtractedSvgNodeAnchor): CoralSvgNodeSummary {
  return {
    id: anchor.id,
    kind: anchor.kind,
    label: anchor.label,
    bounds: anchor.bounds,
  };
}

function toEdgeSummary(anchor: ExtractedSvgEdgeAnchor): CoralSvgEdgeSummary {
  return {
    id: anchor.id,
    kind: anchor.kind,
    label: anchor.label,
    bounds: anchor.bounds,
  };
}

function edgesEqualAfterShift(
  before: ExtractedSvgEdgeAnchor,
  after: ExtractedSvgEdgeAnchor,
  frameShift: CoralSvgFrameShift,
  tolerancePx: number,
): boolean {
  if (before.label !== after.label) return false;
  if (before.elements && after.elements) {
    const beforeSig = buildCanonicalSignature(before.elements, 0, 0, before.kind);
    const afterSig = buildCanonicalSignature(after.elements, frameShift.dx, frameShift.dy, after.kind);
    return canonicalSignaturesEqual(beforeSig, afterSig, tolerancePx);
  }
  return before.signature === after.signature;
}

/**
 * Compute an anchor-aligned structural and geometric diff between two Coral SVGs.
 *
 * Pure XML (`saxes`) — requires no DOM, browser, or Playwright runtime.
 */
export function diffCoralSvg(
  beforeSvg: string,
  afterSvg: string,
  options: CoralSvgDiffOptions = {},
): CoralSvgDiffResult {
  const tolerancePx = options.tolerancePx ?? 0.5;
  if (!Number.isFinite(tolerancePx) || tolerancePx < 0) {
    throw new RangeError(
      `Invalid tolerancePx (${String(tolerancePx)}): expected a finite non-negative number.`,
    );
  }

  const beforeDoc: ExtractedSvgDocument = extractSvgAnchors(beforeSvg);
  const afterDoc: ExtractedSvgDocument = extractSvgAnchors(afterSvg);

  const diagramKind =
    beforeDoc.diagramKind === 'sequence' || afterDoc.diagramKind === 'sequence'
      ? 'sequence'
      : 'spatial';

  const beforeNodesByKey = new Map(beforeDoc.nodes.map((n) => [n.key, n]));
  const afterNodesByKey = new Map(afterDoc.nodes.map((n) => [n.key, n]));

  const frameShift = computeConsensusFrameShift(
    beforeDoc.nodes,
    afterNodesByKey,
    diagramKind,
    tolerancePx,
  );

  const nodes: CoralSvgNodeDiff = {
    added: [],
    removed: [],
    moved: [],
    relabeled: [],
    styledOrResized: [],
    unchanged: [],
  };

  for (const b of beforeDoc.nodes) {
    const a = afterNodesByKey.get(b.key);
    if (!a) {
      nodes.removed.push(toNodeSummary(b));
      continue;
    }
    const netDx = round4(a.x - b.x - frameShift.dx);
    const netDy = round4(a.y - b.y - frameShift.dy);
    const isMoved = Math.abs(netDx) > tolerancePx || Math.abs(netDy) > tolerancePx;
    const isRelabeled = b.label !== a.label;
    const sameStructure =
      b.canonicalSignature && a.canonicalSignature
        ? canonicalSignaturesEqual(b.canonicalSignature, a.canonicalSignature, tolerancePx)
        : b.relativeSignature === a.relativeSignature;
    const isStyledOrResized = !isRelabeled && !sameStructure;

    if (isMoved) {
      nodes.moved.push({
        id: a.id,
        kind: a.kind,
        label: a.label,
        netDx,
        netDy,
        beforeBounds: b.bounds,
        afterBounds: a.bounds,
      });
    }
    if (isRelabeled) {
      nodes.relabeled.push({
        id: a.id,
        kind: a.kind,
        beforeLabel: b.label,
        afterLabel: a.label,
        bounds: a.bounds,
      });
    }
    if (isStyledOrResized) {
      nodes.styledOrResized.push({
        id: a.id,
        kind: a.kind,
        label: a.label,
        beforeBounds: b.bounds,
        afterBounds: a.bounds,
      });
    }
    if (!isMoved && !isRelabeled && !isStyledOrResized) {
      nodes.unchanged.push(toNodeSummary(a));
    }
  }

  for (const a of afterDoc.nodes) {
    if (!beforeNodesByKey.has(a.key)) {
      nodes.added.push(toNodeSummary(a));
    }
  }

  const beforeEdgesByKey = new Map(beforeDoc.edges.map((e) => [e.key, e]));
  const afterEdgesByKey = new Map(afterDoc.edges.map((e) => [e.key, e]));

  const edges: CoralSvgEdgeDiff = {
    added: [],
    removed: [],
    changed: [],
    unchanged: [],
  };

  for (const b of beforeDoc.edges) {
    const a = afterEdgesByKey.get(b.key);
    if (!a) {
      edges.removed.push(toEdgeSummary(b));
      continue;
    }
    if (edgesEqualAfterShift(b, a, frameShift, tolerancePx)) {
      edges.unchanged.push(toEdgeSummary(a));
    } else {
      edges.changed.push({
        id: a.id,
        kind: a.kind,
        beforeLabel: b.label,
        afterLabel: a.label,
        beforeBounds: b.bounds,
        afterBounds: a.bounds,
      });
    }
  }

  for (const a of afterDoc.edges) {
    if (!beforeEdgesByKey.has(a.key)) {
      edges.added.push(toEdgeSummary(a));
    }
  }

  const viewBoxChanged = !viewBoxesEqual(beforeDoc.viewBox, afterDoc.viewBox, tolerancePx);
  const frameShifted =
    Math.abs(frameShift.dx) > tolerancePx || Math.abs(frameShift.dy) > tolerancePx;
  const hasSemanticChanges =
    nodes.added.length > 0 ||
    nodes.removed.length > 0 ||
    nodes.moved.length > 0 ||
    nodes.relabeled.length > 0 ||
    nodes.styledOrResized.length > 0 ||
    edges.added.length > 0 ||
    edges.removed.length > 0 ||
    edges.changed.length > 0;

  const status: CoralSvgDiffStatus = hasSemanticChanges
    ? 'changed'
    : frameShifted || viewBoxChanged
      ? 'frame-shift-only'
      : 'identical';

  return {
    status,
    diagramKind,
    tolerancePx,
    frameShift,
    viewBoxChanged,
    beforeViewBox: beforeDoc.viewBox,
    afterViewBox: afterDoc.viewBox,
    nodes,
    edges,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const BLOCKED_OVERLAY_ELEMENTS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'applet',
  'audio',
  'video',
  'canvas',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'animate',
  'set',
  'animatetransform',
  'animatemotion',
  'discard',
  'handler',
  'listener',
]);

const BLOCKED_OVERLAY_ATTRS = new Set([
  'base',
  'src',
  'action',
  'formaction',
  'poster',
  'background',
]);

const LOCAL_FRAGMENT_HREF_RE = /^#([A-Za-z_][A-Za-z0-9_.:-]*)$/;
const SAFE_WOFF2_DATA_URI_RE =
  /^data:font\/woff2(?:;charset=[A-Za-z0-9_-]+)?;base64,[A-Za-z0-9+/=]+$/i;
const DANGEROUS_CSS_RE =
  /@import\b|expression\s*\(|javascript\s*:|vbscript\s*:|-moz-binding\b|behavior\s*:|image-set\s*\(|cross-fade\s*\(|(?<![a-z-])src\s*\(|\\/i;
const CSS_URL_CALL_RE = /url\(\s*([^)]*)\s*\)/gi;

function xmlLocalName(name: string): string {
  const colon = name.indexOf(':');
  return (colon >= 0 ? name.slice(colon + 1) : name).toLowerCase();
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function sanitizeUrlCalls(
  value: string,
  prefix: string,
  definedIds: ReadonlySet<string>,
  allowWoff2DataUri: boolean,
): { ok: boolean; value: string } {
  let ok = true;
  const rewritten = value.replace(CSS_URL_CALL_RE, (_full, innerRaw: string) => {
    const trimmed = innerRaw.trim();
    const unquoted =
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
        ? trimmed.slice(1, -1).trim()
        : trimmed;
    const fragMatch = LOCAL_FRAGMENT_HREF_RE.exec(unquoted);
    if (fragMatch) {
      const id = fragMatch[1]!;
      const scopedId = definedIds.has(id) ? `${prefix}${id}` : id;
      return `url(#${scopedId})`;
    }
    if (allowWoff2DataUri && SAFE_WOFF2_DATA_URI_RE.test(unquoted)) {
      return `url('${unquoted}')`;
    }
    ok = false;
    return '';
  });
  return { ok, value: rewritten };
}

function sanitizeCssDeclarations(
  decls: string,
  prefix: string,
  definedIds: ReadonlySet<string>,
  allowWoff2DataUri: boolean,
): string {
  const clean = stripCssComments(decls);
  const parts: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let parenDepth = 0;

  const flush = () => {
    const stmt = current.trim();
    current = '';
    if (!stmt) return;
    if (DANGEROUS_CSS_RE.test(stmt)) return;
    const colon = stmt.indexOf(':');
    if (colon <= 0) return;
    const prop = stmt.slice(0, colon).trim().toLowerCase();
    const val = stmt.slice(colon + 1).trim();
    if (!prop || !val) return;
    if (prop === 'behavior' || prop === '-moz-binding') return;
    const urlCheck = sanitizeUrlCalls(val, prefix, definedIds, allowWoff2DataUri);
    if (!urlCheck.ok) return;
    parts.push(`${prop}: ${urlCheck.value}`);
  };

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]!;
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === '(') {
      parenDepth += 1;
      current += ch;
    } else if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      current += ch;
    } else if (ch === ';' && parenDepth === 0) {
      flush();
    } else {
      current += ch;
    }
  }
  flush();
  return parts.join('; ');
}

function splitCssSelectors(selectorList: string): string[] {
  const result: string[] = [];
  let cur = '';
  let depth = 0;
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i]!;
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === '(' || ch === '[') {
      depth += 1;
      cur += ch;
    } else if (ch === ')' || ch === ']') {
      depth = Math.max(0, depth - 1);
      cur += ch;
    } else if (ch === ',' && depth === 0) {
      if (cur.trim()) result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) result.push(cur.trim());
  return result;
}

function scopeCssSelector(
  selector: string,
  layerAttr: string,
  prefix: string,
  definedIds: ReadonlySet<string>,
): string {
  const rewrittenIds = selector.replace(/#([A-Za-z_][A-Za-z0-9_-]*)/g, (match, id: string) =>
    definedIds.has(id) ? `#${prefix}${id}` : match,
  );
  if (/^svg(?=$|[\s.#[:>~+])/i.test(rewrittenIds)) {
    return rewrittenIds.replace(/^svg/i, layerAttr);
  }
  return `${layerAttr} ${rewrittenIds}`;
}

interface ScopedCssBlocks {
  fontFaces: string[];
  rules: string[];
}

function parseTopLevelCssRules(css: string): Array<{ prelude: string; body?: string }> {
  const items: Array<{ prelude: string; body?: string }> = [];
  let i = 0;
  const len = css.length;

  while (i < len) {
    while (i < len && /\s/.test(css[i]!)) i += 1;
    if (i >= len) break;

    let prelude = '';
    let quote: '"' | "'" | null = null;
    while (i < len) {
      const ch = css[i]!;
      if (quote) {
        prelude += ch;
        if (ch === quote) quote = null;
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        prelude += ch;
        i += 1;
      } else if (ch === ';' || ch === '{') {
        break;
      } else {
        prelude += ch;
        i += 1;
      }
    }

    if (i >= len) break;
    if (css[i] === ';') {
      i += 1;
      items.push({ prelude: prelude.trim() });
      continue;
    }
    if (css[i] === '{') {
      i += 1;
      let depth = 1;
      let body = '';
      let bodyQuote: '"' | "'" | null = null;
      while (i < len && depth > 0) {
        const ch = css[i]!;
        if (bodyQuote) {
          body += ch;
          if (ch === bodyQuote) bodyQuote = null;
          i += 1;
          continue;
        }
        if (ch === '"' || ch === "'") {
          bodyQuote = ch;
          body += ch;
        } else if (ch === '{') {
          depth += 1;
          body += ch;
        } else if (ch === '}') {
          depth -= 1;
          if (depth > 0) body += ch;
        } else {
          body += ch;
        }
        i += 1;
      }
      items.push({ prelude: prelude.trim(), body });
    }
  }
  return items;
}

function sanitizeAndScopeCss(
  rawCss: string,
  layerName: 'before' | 'after',
  prefix: string,
  definedIds: ReadonlySet<string>,
): ScopedCssBlocks {
  const clean = stripCssComments(rawCss);
  const layerAttr = `[data-coral-diff-layer="${layerName}"]`;
  const fontFaces: string[] = [];
  const rules: string[] = [];

  for (const item of parseTopLevelCssRules(clean)) {
    const prelude = item.prelude;
    if (!prelude || item.body === undefined) continue;
    // Reject any prelude containing backslash escapes or @import
    if (prelude.includes('\\') || /^@import\b/i.test(prelude)) continue;

    if (/^@font-face\b/i.test(prelude)) {
      const decls = sanitizeCssDeclarations(item.body, prefix, definedIds, true);
      if (decls) {
        fontFaces.push(`@font-face { ${decls} }`);
      }
      continue;
    }

    if (/^@(?:media|supports)\b/i.test(prelude)) {
      if (DANGEROUS_CSS_RE.test(prelude)) continue;
      const nested = sanitizeAndScopeCss(item.body, layerName, prefix, definedIds);
      fontFaces.push(...nested.fontFaces);
      if (nested.rules.length > 0) {
        rules.push(`${prelude} { ${nested.rules.join(' ')} }`);
      }
      continue;
    }

    if (prelude.startsWith('@')) {
      // Drop unknown or potentially unsafe at-rules
      continue;
    }

    const decls = sanitizeCssDeclarations(item.body, prefix, definedIds, false);
    if (!decls) continue;
    const selectors = splitCssSelectors(prelude)
      .filter((s) => !DANGEROUS_CSS_RE.test(s))
      .map((s) => scopeCssSelector(s, layerAttr, prefix, definedIds));
    if (selectors.length > 0) {
      rules.push(`${selectors.join(', ')} { ${decls} }`);
    }
  }

  return { fontFaces, rules };
}

function collectDefinedIds(el: SvgXmlElement, out: Set<string>): void {
  if (el.attrs.id) out.add(el.attrs.id);
  for (const child of el.children) {
    if (typeof child !== 'string') collectDefinedIds(child, out);
  }
}

function sanitizeAndScopeElement(
  el: SvgXmlElement,
  layerName: 'before' | 'after',
  prefix: string,
  definedIds: ReadonlySet<string>,
  collectedStyles: ScopedCssBlocks,
): SvgXmlElement | null {
  const localTag = xmlLocalName(el.tag);
  if (BLOCKED_OVERLAY_ELEMENTS.has(localTag)) return null;

  if (localTag === 'style') {
    const rawCss = el.children.filter((c): c is string => typeof c === 'string').join('');
    const scoped = sanitizeAndScopeCss(rawCss, layerName, prefix, definedIds);
    collectedStyles.fontFaces.push(...scoped.fontFaces);
    collectedStyles.rules.push(...scoped.rules);
    return null;
  }

  const attrs: Record<string, string> = {};
  for (const [key, raw] of Object.entries(el.attrs)) {
    const localAttr = xmlLocalName(key);
    // Strip all inline event handlers and dangerous URL/base attributes regardless of namespace prefix
    if (localAttr.startsWith('on') || BLOCKED_OVERLAY_ATTRS.has(localAttr)) continue;

    let value = raw;
    if (localAttr === 'href') {
      const trimmed = value.trim();
      const fragMatch = LOCAL_FRAGMENT_HREF_RE.exec(trimmed);
      if (!fragMatch) continue;
      const id = fragMatch[1]!;
      value = `#${definedIds.has(id) ? `${prefix}${id}` : id}`;
    } else if (localAttr === 'id') {
      if (definedIds.has(value)) {
        value = `${prefix}${value}`;
      }
    } else if (localAttr === 'style') {
      const sanitized = sanitizeCssDeclarations(value, prefix, definedIds, false);
      if (!sanitized) continue;
      value = sanitized;
    } else if (localAttr === 'aria-labelledby' || localAttr === 'aria-describedby') {
      value = value
        .split(/\s+/)
        .map((tok) => (definedIds.has(tok) ? `${prefix}${tok}` : tok))
        .join(' ');
    } else if (/url\s*\(/i.test(value)) {
      const urlCheck = sanitizeUrlCalls(value, prefix, definedIds, false);
      if (!urlCheck.ok) continue;
      value = urlCheck.value;
    }
    attrs[key] = value;
  }

  const children: Array<SvgXmlElement | string> = [];
  for (const child of el.children) {
    if (typeof child === 'string') {
      children.push(child);
    } else {
      const scoped = sanitizeAndScopeElement(child, layerName, prefix, definedIds, collectedStyles);
      if (scoped) children.push(scoped);
    }
  }
  return { tag: el.tag, attrs, children };
}

function serializeXmlElement(el: SvgXmlElement): string {
  const attrStr = Object.entries(el.attrs)
    .map(([k, v]) => ` ${k}="${escapeXml(v)}"`)
    .join('');
  if (el.children.length === 0) {
    return `<${el.tag}${attrStr}/>`;
  }
  const inner = el.children
    .map((child) => (typeof child === 'string' ? escapeXmlText(child) : serializeXmlElement(child)))
    .join('');
  return `<${el.tag}${attrStr}>${inner}</${el.tag}>`;
}

function isOpaqueCanvasBackdrop(el: SvgXmlElement, viewBox: SvgViewBox): boolean {
  if (el.tag !== 'rect') return false;
  const fill = el.attrs.fill ?? '';
  if (!fill || fill === 'none' || fill.startsWith('url(')) return false;
  if (el.attrs['data-coral-node'] || el.attrs['data-coral-edge'] || el.attrs['data-coral-part-id']) {
    return false;
  }
  const w = Number(el.attrs.width);
  const h = Number(el.attrs.height);
  return (
    Number.isFinite(w) &&
    Number.isFinite(h) &&
    Math.abs(w - viewBox.width) <= 2 &&
    Math.abs(h - viewBox.height) <= 2
  );
}

function extractDefsAndBody(
  root: SvgXmlElement,
  viewBox: SvgViewBox,
): { defs: SvgXmlElement[]; body: SvgXmlElement[]; backdropFill?: string } {
  const defs: SvgXmlElement[] = [];
  const body: SvgXmlElement[] = [];
  let backdropFill: string | undefined;
  let skippedBackdrop = false;

  for (const child of root.children) {
    if (typeof child === 'string') continue;
    if (child.tag === 'title' || child.tag === 'desc') continue;
    if (child.tag === 'defs') {
      for (const defChild of child.children) {
        if (typeof defChild !== 'string') defs.push(defChild);
      }
      continue;
    }
    if (!skippedBackdrop && isOpaqueCanvasBackdrop(child, viewBox)) {
      backdropFill = child.attrs.fill;
      skippedBackdrop = true;
      continue;
    }
    body.push(child);
  }
  return { defs, body, backdropFill };
}

function formatSignedPx(value: number): string {
  const rounded = round2(value);
  return rounded >= 0 ? `+${rounded}` : `${rounded}`;
}

function renderAnnotationBox(
  bounds: SvgBounds,
  kind: 'added' | 'removed' | 'changed',
  badgeChar: '+' | '-' | '~',
  accessibleLabel: string,
): string {
  const pad = 4;
  const x = round2(bounds.x - pad);
  const y = round2(bounds.y - pad);
  const width = round2(Math.max(bounds.width + pad * 2, 16));
  const height = round2(Math.max(bounds.height + pad * 2, 16));

  const palette =
    kind === 'added'
      ? { stroke: '#16a34a', fill: '#16a34a', badgeBg: '#15803d', dash: '' }
      : kind === 'removed'
        ? { stroke: '#dc2626', fill: '#dc2626', badgeBg: '#b91c1c', dash: ' stroke-dasharray="5 3"' }
        : { stroke: '#d97706', fill: '#d97706', badgeBg: '#b45309', dash: ' stroke-dasharray="4 2"' };

  const badgeX = round2(x - 2);
  const badgeY = round2(y - 10);
  return [
    `<g data-coral-diff-annotation="${kind}" role="img" aria-label="${escapeXml(accessibleLabel)}">`,
    `<title>${escapeXml(accessibleLabel)}</title>`,
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="4" fill="${palette.fill}" fill-opacity="0.10" stroke="${palette.stroke}" stroke-width="1.8"${palette.dash}/>`,
    `<rect x="${badgeX}" y="${badgeY}" width="16" height="16" rx="8" fill="${palette.badgeBg}" stroke="#ffffff" stroke-width="1.2"/>`,
    `<text x="${round2(badgeX + 8)}" y="${round2(badgeY + 12)}" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="700" fill="#ffffff">${badgeChar}</text>`,
    '</g>',
  ].join('');
}

/**
 * Render a self-contained, `saxes`-verified aligned visual diff overlay SVG
 * superimposing ghosted `before` (`opacity="0.28"`) translated by the consensus
 * `frameShift` underneath `after`, with scoped `<defs>` IDs, scoped `<style>`
 * rules, sanitized markup, accessible `+` / `-` / `~` badges, and a compact
 * top-left legend.
 */
export function renderAlignedDiffOverlaySvg(
  beforeSvg: string,
  afterSvg: string,
  diffResult?: CoralSvgDiffResult,
  options: CoralSvgOverlayOptions = {},
): string {
  const diff = diffResult ?? diffCoralSvg(beforeSvg, afterSvg);
  const beforeRoot = parseSvgXmlTree(beforeSvg);
  const afterRoot = parseSvgXmlTree(afterSvg);

  const beforeIds = new Set<string>();
  collectDefinedIds(beforeRoot, beforeIds);
  const afterIds = new Set<string>();
  collectDefinedIds(afterRoot, afterIds);

  const beforeStyles: ScopedCssBlocks = { fontFaces: [], rules: [] };
  const afterStyles: ScopedCssBlocks = { fontFaces: [], rules: [] };

  const scopedBefore = sanitizeAndScopeElement(beforeRoot, 'before', 'before-', beforeIds, beforeStyles)!;
  const scopedAfter = sanitizeAndScopeElement(afterRoot, 'after', 'after-', afterIds, afterStyles)!;

  const beforeParts = extractDefsAndBody(scopedBefore, diff.beforeViewBox);
  const afterParts = extractDefsAndBody(scopedAfter, diff.afterViewBox);

  // Deduplicate @font-face declarations while preserving layer-scoped before/after CSS rules
  const uniqueFontFaces: string[] = [];
  const seenFontFaces = new Set<string>();
  for (const ff of [...beforeStyles.fontFaces, ...afterStyles.fontFaces]) {
    if (seenFontFaces.has(ff)) continue;
    seenFontFaces.add(ff);
    uniqueFontFaces.push(ff);
  }
  const combinedCss = [...uniqueFontFaces, ...beforeStyles.rules, ...afterStyles.rules].join('\n');

  const combinedDefs: SvgXmlElement[] = [];
  if (combinedCss) {
    combinedDefs.push({ tag: 'style', attrs: {}, children: [combinedCss] });
  }
  combinedDefs.push(...beforeParts.defs, ...afterParts.defs);

  const { dx, dy } = diff.frameShift;
  const beforeAlignedMinX = diff.beforeViewBox.x + dx;
  const beforeAlignedMinY = diff.beforeViewBox.y + dy;
  const beforeAlignedMaxX = beforeAlignedMinX + diff.beforeViewBox.width;
  const beforeAlignedMaxY = beforeAlignedMinY + diff.beforeViewBox.height;

  const afterMinX = diff.afterViewBox.x;
  const afterMinY = diff.afterViewBox.y;
  const afterMaxX = afterMinX + diff.afterViewBox.width;
  const afterMaxY = afterMinY + diff.afterViewBox.height;

  const contentMinX = Math.min(beforeAlignedMinX, afterMinX);
  const contentMinY = Math.min(beforeAlignedMinY, afterMinY);
  const contentMaxX = Math.max(beforeAlignedMaxX, afterMaxX);
  const contentMaxY = Math.max(beforeAlignedMaxY, afterMaxY);

  const legendBarHeight = 36;
  const pad = 12;
  const minWidth = 520;
  const viewX = round2(contentMinX - pad);
  const viewY = round2(contentMinY - legendBarHeight - pad);
  const viewWidth = round2(Math.max(contentMaxX - contentMinX + pad * 2, minWidth));
  const viewHeight = round2(Math.max(contentMaxY - contentMinY + legendBarHeight + pad * 2, 120));

  const backdropFill = afterParts.backdropFill ?? beforeParts.backdropFill ?? '#ffffff';
  const fontFamily =
    afterRoot.attrs['font-family'] ?? beforeRoot.attrs['font-family'] ?? 'ui-sans-serif, system-ui, sans-serif';

  const addedCount = diff.nodes.added.length + diff.edges.added.length;
  const removedCount = diff.nodes.removed.length + diff.edges.removed.length;
  const changedNodeIds = new Set<string>([
    ...diff.nodes.moved.map((n) => `${n.kind}:${n.id}`),
    ...diff.nodes.relabeled.map((n) => `${n.kind}:${n.id}`),
    ...diff.nodes.styledOrResized.map((n) => `${n.kind}:${n.id}`),
  ]);
  const changedCount = changedNodeIds.size + diff.edges.changed.length;

  const annotations: string[] = [];

  for (const node of diff.nodes.removed) {
    const shifted: SvgBounds = {
      x: node.bounds.x + dx,
      y: node.bounds.y + dy,
      width: node.bounds.width,
      height: node.bounds.height,
    };
    annotations.push(
      renderAnnotationBox(shifted, 'removed', '-', `Removed ${node.kind}: ${node.label || node.id}`),
    );
  }
  for (const edge of diff.edges.removed) {
    const shifted: SvgBounds = {
      x: edge.bounds.x + dx,
      y: edge.bounds.y + dy,
      width: edge.bounds.width,
      height: edge.bounds.height,
    };
    annotations.push(
      renderAnnotationBox(shifted, 'removed', '-', `Removed ${edge.kind}: ${edge.label || edge.id}`),
    );
  }

  for (const node of diff.nodes.added) {
    annotations.push(
      renderAnnotationBox(node.bounds, 'added', '+', `Added ${node.kind}: ${node.label || node.id}`),
    );
  }
  for (const edge of diff.edges.added) {
    annotations.push(
      renderAnnotationBox(edge.bounds, 'added', '+', `Added ${edge.kind}: ${edge.label || edge.id}`),
    );
  }

  const annotatedChangedNodes = new Set<string>();
  for (const moved of diff.nodes.moved) {
    const key = `${moved.kind}:${moved.id}`;
    annotatedChangedNodes.add(key);
    const fromCx = round2(moved.beforeBounds.x + dx + moved.beforeBounds.width / 2);
    const fromCy = round2(moved.beforeBounds.y + dy + moved.beforeBounds.height / 2);
    const toCx = round2(moved.afterBounds.x + moved.afterBounds.width / 2);
    const toCy = round2(moved.afterBounds.y + moved.afterBounds.height / 2);
    annotations.push(
      `<line data-coral-diff-motion="${escapeXml(moved.id)}" x1="${fromCx}" y1="${fromCy}" x2="${toCx}" y2="${toCy}" stroke="#d97706" stroke-width="1.6" stroke-dasharray="3 2"/>`,
    );
    annotations.push(
      renderAnnotationBox(
        moved.afterBounds,
        'changed',
        '~',
        `Moved ${moved.kind}: ${moved.label || moved.id} (${formatSignedPx(moved.netDx)}, ${formatSignedPx(moved.netDy)})`,
      ),
    );
  }
  for (const relabeled of diff.nodes.relabeled) {
    const key = `${relabeled.kind}:${relabeled.id}`;
    if (annotatedChangedNodes.has(key)) continue;
    annotatedChangedNodes.add(key);
    annotations.push(
      renderAnnotationBox(
        relabeled.bounds,
        'changed',
        '~',
        `Relabeled ${relabeled.kind}: ${relabeled.beforeLabel} -> ${relabeled.afterLabel}`,
      ),
    );
  }
  for (const styled of diff.nodes.styledOrResized) {
    const key = `${styled.kind}:${styled.id}`;
    if (annotatedChangedNodes.has(key)) continue;
    annotatedChangedNodes.add(key);
    annotations.push(
      renderAnnotationBox(
        styled.afterBounds,
        'changed',
        '~',
        `Updated ${styled.kind}: ${styled.label || styled.id}`,
      ),
    );
  }
  for (const edge of diff.edges.changed) {
    annotations.push(
      renderAnnotationBox(
        edge.afterBounds,
        'changed',
        '~',
        `Changed ${edge.kind}: ${edge.afterLabel || edge.id}`,
      ),
    );
  }

  const legendX = round2(viewX + 8);
  const legendY = round2(viewY + 6);
  const shiftSummary = `Frame shift: ${formatSignedPx(dx)}, ${formatSignedPx(dy)}`;
  const legendSvg = [
    `<g data-coral-diff-legend="true" transform="translate(${legendX},${legendY})">`,
    `<rect x="0" y="0" width="${round2(Math.min(viewWidth - 16, 504))}" height="24" rx="6" fill="#f8fafc" fill-opacity="0.94" stroke="#cbd5e1" stroke-width="1"/>`,
    `<rect x="8" y="5" width="14" height="14" rx="7" fill="#15803d"/>`,
    `<text x="15" y="15.5" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10" font-weight="700" fill="#ffffff">+</text>`,
    `<text x="27" y="16" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="600" fill="#0f172a">+ Added (${addedCount})</text>`,
    `<rect x="108" y="5" width="14" height="14" rx="7" fill="#b91c1c"/>`,
    `<text x="115" y="15.5" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10" font-weight="700" fill="#ffffff">-</text>`,
    `<text x="127" y="16" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="600" fill="#0f172a">- Removed (${removedCount})</text>`,
    `<rect x="220" y="5" width="14" height="14" rx="7" fill="#b45309"/>`,
    `<text x="227" y="15.5" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10" font-weight="700" fill="#ffffff">~</text>`,
    `<text x="239" y="16" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="600" fill="#0f172a">~ Changed (${changedCount})</text>`,
    `<text x="342" y="16" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" fill="#334155">${escapeXml(shiftSummary)}</text>`,
    '</g>',
  ].join('');

  const titleText = options.title ?? `Coral visual diff overlay (${diff.status})`;
  const descText = `Aligned visual diff overlay: ${addedCount} added, ${removedCount} removed, ${changedCount} changed. ${shiftSummary}.`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${viewWidth}" height="${viewHeight}" viewBox="${viewX} ${viewY} ${viewWidth} ${viewHeight}" font-family="${escapeXml(fontFamily)}" role="img" data-coral-diff-overlay="true" data-coral-diff-status="${diff.status}">`,
    `<title>${escapeXml(titleText)}</title>`,
    `<desc>${escapeXml(descText)}</desc>`,
    ...(combinedDefs.length > 0
      ? [`<defs>${combinedDefs.map(serializeXmlElement).join('')}</defs>`]
      : []),
    `<rect x="${viewX}" y="${viewY}" width="${viewWidth}" height="${viewHeight}" fill="${escapeXml(backdropFill)}"/>`,
    `<g data-coral-diff-layer="before" opacity="0.28" transform="translate(${round2(dx)},${round2(dy)})">`,
    ...beforeParts.body.map(serializeXmlElement),
    '</g>',
    '<g data-coral-diff-layer="after">',
    ...afterParts.body.map(serializeXmlElement),
    '</g>',
    '<g data-coral-diff-layer="annotations">',
    ...annotations,
    legendSvg,
    '</g>',
    '</svg>',
  ].join('\n');

  // Self-verify emitted XML via strict saxes parser
  parseSvgXmlTree(svg);
  return svg;
}

/** @internal Escape inline Markdown text against raw HTML, newlines, and link/formatting injection. */
export function escapeMarkdownInlineText(value: string): string {
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/([\\`[\]*_~])/g, '\\$1')
    .trim();
}

/** @internal Safely wrap arbitrary text in a CommonMark code span using dynamic backtick fences. */
export function formatMarkdownCodeSpan(value: string): string {
  const safe = value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  let maxTicks = 0;
  for (const match of safe.matchAll(/`+/g)) {
    if (match[0].length > maxTicks) maxTicks = match[0].length;
  }
  const fence = '`'.repeat(maxTicks + 1);
  const needsPad = safe.startsWith('`') || safe.endsWith('`') || (safe.startsWith(' ') && safe.endsWith(' ') && safe.trim().length > 0);
  return needsPad ? `${fence} ${safe} ${fence}` : `${fence}${safe}${fence}`;
}

function formatNodeName(id: string, label: string): string {
  return label && label !== id
    ? `${formatMarkdownCodeSpan(id)} ("${escapeMarkdownInlineText(label)}")`
    : formatMarkdownCodeSpan(id);
}

function formatEdgeName(id: string, label: string): string {
  return label
    ? `${formatMarkdownCodeSpan(id)} ("${escapeMarkdownInlineText(label)}")`
    : formatMarkdownCodeSpan(id);
}

function formatViewBox(vb: SvgViewBox): string {
  return `${round2(vb.x)} ${round2(vb.y)} ${round2(vb.width)} ${round2(vb.height)}`;
}

/**
 * Format a concise Pull Request Markdown summary from a {@link CoralSvgDiffResult}.
 */
export function formatDiffSummaryMarkdown(
  diff: CoralSvgDiffResult,
  options: CoralSvgMarkdownOptions = {},
): string {
  const lines: string[] = [];
  if (options.heading) {
    lines.push(`### ${escapeMarkdownInlineText(options.heading)}`);
    lines.push('');
  }

  if (diff.status === 'identical') {
    lines.push('**Status:** `identical` — no visual or semantic changes.');
  } else if (diff.status === 'frame-shift-only') {
    lines.push(
      '**Status:** `frame-shift-only` — no node or edge changes after anchor alignment.',
    );
  } else {
    const parts: string[] = [];
    if (diff.nodes.added.length) parts.push(`+${diff.nodes.added.length} node(s)`);
    if (diff.nodes.removed.length) parts.push(`-${diff.nodes.removed.length} node(s)`);
    if (diff.nodes.moved.length) parts.push(`~${diff.nodes.moved.length} moved`);
    if (diff.nodes.relabeled.length) parts.push(`~${diff.nodes.relabeled.length} relabeled`);
    if (diff.nodes.styledOrResized.length) {
      parts.push(`~${diff.nodes.styledOrResized.length} styled/resized`);
    }
    if (diff.edges.added.length) parts.push(`+${diff.edges.added.length} edge(s)`);
    if (diff.edges.removed.length) parts.push(`-${diff.edges.removed.length} edge(s)`);
    if (diff.edges.changed.length) parts.push(`~${diff.edges.changed.length} changed edge(s)`);
    lines.push(`**Status:** \`changed\` (${parts.join(', ')})`);
  }

  const hasFrameShift =
    Math.abs(diff.frameShift.dx) > diff.tolerancePx ||
    Math.abs(diff.frameShift.dy) > diff.tolerancePx;
  if (hasFrameShift || diff.viewBoxChanged) {
    const shiftBits: string[] = [];
    if (hasFrameShift) {
      shiftBits.push(
        `anchor frame shift \`dx=${formatSignedPx(diff.frameShift.dx)}px, dy=${formatSignedPx(diff.frameShift.dy)}px\` (${diff.frameShift.alignedAnchors}/${diff.frameShift.totalCommonAnchors} common anchors aligned)`,
      );
    }
    if (diff.viewBoxChanged) {
      shiftBits.push(
        `viewBox \`${formatViewBox(diff.beforeViewBox)}\` -> \`${formatViewBox(diff.afterViewBox)}\``,
      );
    }
    lines.push(`- **Frame alignment:** ${shiftBits.join('; ')}`);
  }

  if (diff.nodes.added.length > 0) {
    lines.push(
      `- **Added nodes (+):** ${diff.nodes.added.map((n) => formatNodeName(n.id, n.label)).join(', ')}`,
    );
  }
  if (diff.nodes.removed.length > 0) {
    lines.push(
      `- **Removed nodes (-):** ${diff.nodes.removed.map((n) => formatNodeName(n.id, n.label)).join(', ')}`,
    );
  }
  if (diff.nodes.moved.length > 0) {
    lines.push(
      `- **Moved nodes (~):** ${diff.nodes.moved
        .map(
          (n) =>
            `${formatNodeName(n.id, n.label)} (net \`${formatSignedPx(n.netDx)}px, ${formatSignedPx(n.netDy)}px\`)`,
        )
        .join(', ')}`,
    );
  }
  if (diff.nodes.relabeled.length > 0) {
    lines.push(
      `- **Relabeled nodes (~):** ${diff.nodes.relabeled
        .map(
          (n) =>
            `${formatMarkdownCodeSpan(n.id)} ("${escapeMarkdownInlineText(n.beforeLabel)}" -> "${escapeMarkdownInlineText(n.afterLabel)}")`,
        )
        .join(', ')}`,
    );
  }
  if (diff.nodes.styledOrResized.length > 0) {
    lines.push(
      `- **Styled/resized nodes (~):** ${diff.nodes.styledOrResized
        .map((n) => formatNodeName(n.id, n.label))
        .join(', ')}`,
    );
  }
  if (diff.edges.added.length > 0) {
    lines.push(
      `- **Added edges (+):** ${diff.edges.added.map((e) => formatEdgeName(e.id, e.label)).join(', ')}`,
    );
  }
  if (diff.edges.removed.length > 0) {
    lines.push(
      `- **Removed edges (-):** ${diff.edges.removed.map((e) => formatEdgeName(e.id, e.label)).join(', ')}`,
    );
  }
  if (diff.edges.changed.length > 0) {
    lines.push(
      `- **Changed edges (~):** ${diff.edges.changed
        .map((e) =>
          e.beforeLabel !== e.afterLabel
            ? `${formatMarkdownCodeSpan(e.id)} ("${escapeMarkdownInlineText(e.beforeLabel)}" -> "${escapeMarkdownInlineText(e.afterLabel)}")`
            : formatEdgeName(e.id, e.afterLabel),
        )
        .join(', ')}`,
    );
  }

  return lines.join('\n');
}
