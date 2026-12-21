/**
 * Pure-XML (`saxes`) anchor extractor for Coral SVG diagrams.
 *
 * Parses spatial and sequence Coral SVGs without any DOM or browser dependency,
 * extracting normalized anchor bounds, labels, and coordinate-relative
 * structural signatures for shift-invariant visual diffs.
 */
import { SaxesParser } from 'saxes';

/** Structured error code emitted by {@link SvgDiffParseError}. */
export type SvgDiffErrorCode =
  | 'coral.diff.xml.invalid'
  | 'coral.diff.svg.root-required'
  | 'coral.diff.svg.unsafe-doctype'
  | 'coral.diff.svg.limit-exceeded';

/** Error thrown when an SVG input fails strict XML or root-element validation. */
export class SvgDiffParseError extends Error {
  /** Machine-readable diagnostic code. */
  readonly code: SvgDiffErrorCode;

  constructor(code: SvgDiffErrorCode, message: string) {
    super(message);
    this.name = 'SvgDiffParseError';
    this.code = code;
  }
}

/** Parsed SVG `viewBox` rectangle. */
export interface SvgViewBox {
  /** Minimum X coordinate of the viewBox. */
  x: number;
  /** Minimum Y coordinate of the viewBox. */
  y: number;
  /** Width of the viewBox in user units. */
  width: number;
  /** Height of the viewBox in user units. */
  height: number;
}

/** Axis-aligned bounding box in SVG user coordinates. */
export interface SvgBounds {
  /** Left edge X coordinate. */
  x: number;
  /** Top edge Y coordinate. */
  y: number;
  /** Width in user units. */
  width: number;
  /** Height in user units. */
  height: number;
}

/** Semantic kind of an extracted Coral SVG anchor. */
export type SvgAnchorKind =
  | 'node'
  | 'edge'
  | 'participant'
  | 'message'
  | 'activation'
  | 'note'
  | 'fragment'
  | 'region'
  | 'group';

/** @internal Parsed XML element node preserving attribute and child order. */
export interface SvgXmlElement {
  tag: string;
  attrs: Record<string, string>;
  children: Array<SvgXmlElement | string>;
}

/** @internal Structural signature separating invariant tokens from numeric coordinates. */
export interface CanonicalSignature {
  tokens: string[];
  numbers: number[];
}

/** Extracted node or sequence-element anchor from a Coral SVG. */
export interface ExtractedSvgNodeAnchor {
  /** Stable semantic identifier (from `data-coral-node` or `data-coral-sequence-*`). */
  id: string;
  /** Composite key (`kind:id`) preventing cross-kind ID collisions. */
  key: string;
  /** Semantic anchor kind. */
  kind: Exclude<SvgAnchorKind, 'edge' | 'message'>;
  /** Primary anchor X coordinate in SVG user units. */
  x: number;
  /** Primary anchor Y coordinate in SVG user units. */
  y: number;
  /** Approximate bounding box in SVG user units. */
  bounds: SvgBounds;
  /** Normalized visible `<text>` label content. */
  label: string;
  /** Canonical structural signature normalized relative to `(x, y)`. */
  relativeSignature: string;
  /** @internal Numeric-tolerance structural signature relative to `(x, y)`. */
  readonly canonicalSignature?: CanonicalSignature;
}

/** Extracted edge or sequence-message anchor from a Coral SVG. */
export interface ExtractedSvgEdgeAnchor {
  /** Stable semantic identifier (from `data-coral-edge` or `data-coral-sequence-message`). */
  id: string;
  /** Composite key (`kind:id`). */
  key: string;
  /** Semantic edge kind (`'edge'` for spatial, `'message'` for sequence). */
  kind: 'edge' | 'message';
  /** Approximate bounding box covering route, markers, and labels. */
  bounds: SvgBounds;
  /** Normalized visible `<text>` label content (including deferred label layers). */
  label: string;
  /** Extracted route `<path d="...">` strings. */
  paths: string[];
  /** Extracted marker contact coordinates (`data-coral-marker-contact`). */
  markerContacts: Array<{ x: number; y: number }>;
  /** Canonical structural signature at zero frame shift. */
  signature: string;
  /** @internal Raw XML elements owned by this edge (route + deferred label groups). */
  readonly elements?: readonly SvgXmlElement[];
}

/** Extracted metadata and anchor inventory for a parsed Coral SVG document. */
export interface ExtractedSvgDocument {
  /** Root `<svg>` width attribute (or `viewBox.width` fallback). */
  width: number;
  /** Root `<svg>` height attribute (or `viewBox.height` fallback). */
  height: number;
  /** Root `<svg>` viewBox rectangle. */
  viewBox: SvgViewBox;
  /** Whether the SVG is a spatial diagram or a sequence diagram. */
  diagramKind: 'spatial' | 'sequence';
  /** Value of `data-coral-sequence` on sequence SVGs, if present. */
  sequenceId?: string;
  /** Extracted node and sequence element anchors in deterministic order. */
  nodes: ExtractedSvgNodeAnchor[];
  /** Extracted edge and sequence message anchors in deterministic order. */
  edges: ExtractedSvgEdgeAnchor[];
  /** @internal Parsed XML root element. */
  readonly root?: SvgXmlElement;
}

interface Transform2D {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
}

const IDENTITY_TRANSFORM: Transform2D = { tx: 0, ty: 0, sx: 1, sy: 1 };

/** Defensive XML parser caps preventing pathological memory or recursion DoS. */
export const SVG_DIFF_PARSE_LIMITS = Object.freeze({
  maxBytes: 16 * 1024 * 1024,
  maxElements: 100_000,
  maxDepth: 128,
});

const KNOWN_CORAL_ID_SUFFIX =
  '(?:coral-marker|anemone-|shadow|elevation|symbol|artwork|pattern|filter|marker|grad)';

const CORAL_INSTANCE_KNOWN_RE = new RegExp(
  `\\bcoral-instance-[A-Za-z0-9_-]+?(?=-${KNOWN_CORAL_ID_SUFFIX})`,
  'g',
);
const CORAL_INSTANCE_HEX_RE = /\bcoral-instance(?:-[0-9a-f]+)+(?=-|$)/g;
const CORAL_GLYPH_TITLE_RE = /\bcoral-glyph-title-[A-Za-z0-9_-]+/g;
const SEQUENCE_ORDINAL_RE =
  /\b(Participant|Actor|Message|Activation|Note|Fragment|Operand|Region|Group)\s+\d+\s+of\s+\d+/gi;

const SEQUENCE_NODE_ATTRS: ReadonlyArray<readonly [string, Exclude<SvgAnchorKind, 'node' | 'edge' | 'message'>]> = [
  ['data-coral-sequence-participant', 'participant'],
  ['data-coral-sequence-activation', 'activation'],
  ['data-coral-sequence-note', 'note'],
  ['data-coral-sequence-fragment', 'fragment'],
  ['data-coral-sequence-region', 'region'],
  ['data-coral-sequence-group', 'group'],
];

const ALL_ANCHOR_ATTRS: ReadonlySet<string> = new Set([
  'data-coral-node',
  'data-coral-edge',
  'data-coral-edge-label-owner',
  'data-coral-sequence-message',
  ...SEQUENCE_NODE_ATTRS.map(([attr]) => attr),
]);

function isAnchorElement(el: SvgXmlElement): boolean {
  for (const attr of ALL_ANCHOR_ATTRS) {
    if (el.attrs[attr] !== undefined) return true;
  }
  return false;
}

/** Normalize ephemeral Coral instance and glyph-title DOM IDs inside any attribute string. */
export function normalizeEphemeralCoralDomIds(value: string): string {
  return value
    .replace(CORAL_GLYPH_TITLE_RE, 'coral-glyph-title-NORM')
    .replace(CORAL_INSTANCE_KNOWN_RE, 'coral-instance-NORM')
    .replace(CORAL_INSTANCE_HEX_RE, 'coral-instance-NORM');
}

function normalizeSequenceOrdinalLabel(value: string): string {
  return value.replace(SEQUENCE_ORDINAL_RE, '$1 N of M');
}

/** Parse strict XML into an element tree, rejecting malformed XML, DOCTYPE, excessive inputs, and non-SVG roots. */
export function parseSvgXmlTree(svgText: string): SvgXmlElement {
  if (typeof svgText !== 'string' || svgText.trim().length === 0) {
    throw new SvgDiffParseError('coral.diff.xml.invalid', 'SVG input is empty.');
  }
  const byteLength = new TextEncoder().encode(svgText).byteLength;
  if (byteLength > SVG_DIFF_PARSE_LIMITS.maxBytes) {
    throw new SvgDiffParseError(
      'coral.diff.svg.limit-exceeded',
      `SVG input is ${byteLength} bytes; maximum supported size is ${SVG_DIFF_PARSE_LIMITS.maxBytes} bytes.`,
    );
  }

  const parser = new SaxesParser({ xmlns: false });
  const stack: SvgXmlElement[] = [];
  let root: SvgXmlElement | undefined;
  let elementCount = 0;

  parser.on('error', (err) => {
    throw new SvgDiffParseError('coral.diff.xml.invalid', `Invalid SVG XML: ${err.message}`);
  });
  parser.on('doctype', () => {
    throw new SvgDiffParseError(
      'coral.diff.svg.unsafe-doctype',
      'SVG DOCTYPE and entity declarations are not permitted.',
    );
  });
  parser.on('opentag', (tag) => {
    elementCount += 1;
    if (elementCount > SVG_DIFF_PARSE_LIMITS.maxElements) {
      throw new SvgDiffParseError(
        'coral.diff.svg.limit-exceeded',
        `SVG element count exceeds maximum limit of ${SVG_DIFF_PARSE_LIMITS.maxElements}.`,
      );
    }
    if (stack.length >= SVG_DIFF_PARSE_LIMITS.maxDepth) {
      throw new SvgDiffParseError(
        'coral.diff.svg.limit-exceeded',
        `SVG nesting depth exceeds maximum limit of ${SVG_DIFF_PARSE_LIMITS.maxDepth}.`,
      );
    }
    const attrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(tag.attributes)) {
      attrs[k] = typeof v === 'string' ? v : String(v);
    }
    const element: SvgXmlElement = { tag: tag.name, attrs, children: [] };
    if (stack.length > 0) {
      stack[stack.length - 1]!.children.push(element);
    } else if (!root) {
      root = element;
    } else {
      throw new SvgDiffParseError(
        'coral.diff.xml.invalid',
        'SVG XML must contain a single root element.',
      );
    }
    stack.push(element);
  });
  parser.on('text', (text) => {
    if (stack.length === 0) return;
    stack[stack.length - 1]!.children.push(text);
  });
  parser.on('cdata', (text) => {
    if (stack.length === 0) return;
    stack[stack.length - 1]!.children.push(text);
  });
  parser.on('closetag', () => {
    stack.pop();
  });

  try {
    parser.write(svgText).close();
  } catch (err) {
    if (err instanceof SvgDiffParseError) throw err;
    throw new SvgDiffParseError(
      'coral.diff.xml.invalid',
      `Invalid SVG XML: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (!root || root.tag !== 'svg') {
    throw new SvgDiffParseError(
      'coral.diff.svg.root-required',
      `Expected root <svg> element, found ${root ? `<${root.tag}>` : 'none'}.`,
    );
  }
  return root;
}

function parseFiniteLength(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const match = raw.trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(?:px)?$/);
  if (!match) return undefined;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : undefined;
}

function parseViewBoxAttr(raw: string | undefined, fallbackW: number, fallbackH: number): SvgViewBox {
  if (raw) {
    const nums = raw
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    if (nums.length === 4) {
      return { x: nums[0]!, y: nums[1]!, width: nums[2]!, height: nums[3]! };
    }
  }
  return { x: 0, y: 0, width: fallbackW, height: fallbackH };
}

function parseTransformAttr(raw: string | undefined): Transform2D {
  if (!raw) return IDENTITY_TRANSFORM;
  let tx = 0;
  let ty = 0;
  let sx = 1;
  let sy = 1;
  const fnRe = /(translate|scale|matrix)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = fnRe.exec(raw)) !== null) {
    const fn = match[1]!;
    const args = match[2]!
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    if (fn === 'translate' && args.length >= 1) {
      tx += (args[0] ?? 0) * sx;
      ty += (args[1] ?? 0) * sy;
    } else if (fn === 'scale' && args.length >= 1) {
      const lx = args[0] ?? 1;
      const ly = args.length >= 2 ? args[1]! : lx;
      sx *= lx;
      sy *= ly;
    } else if (fn === 'matrix' && args.length === 6) {
      tx += args[4]! * sx;
      ty += args[5]! * sy;
      sx *= args[0]!;
      sy *= args[3]!;
    }
  }
  return { tx, ty, sx, sy };
}

function composeTransform(parent: Transform2D, local: Transform2D): Transform2D {
  return {
    tx: parent.tx + local.tx * parent.sx,
    ty: parent.ty + local.ty * parent.sy,
    sx: parent.sx * local.sx,
    sy: parent.sy * local.sy,
  };
}

interface PathSegment {
  cmd: string;
  args: number[];
}

const NUMBER_STICKY_RE = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;

function parseSvgPathSegments(d: string): PathSegment[] {
  const segments: PathSegment[] = [];
  let i = 0;
  const len = d.length;
  let cmd = '';

  const skipSep = () => {
    while (i < len && (d[i] === ' ' || d[i] === '\t' || d[i] === '\n' || d[i] === '\r' || d[i] === ',')) {
      i += 1;
    }
  };
  const readNumber = (): number | undefined => {
    skipSep();
    if (i >= len) return undefined;
    NUMBER_STICKY_RE.lastIndex = i;
    const m = NUMBER_STICKY_RE.exec(d);
    if (!m) return undefined;
    i = NUMBER_STICKY_RE.lastIndex;
    const v = Number(m[0]);
    return Number.isFinite(v) ? v : undefined;
  };
  const readFlag = (): number | undefined => {
    skipSep();
    if (i >= len) return undefined;
    const ch = d[i];
    if (ch === '0' || ch === '1') {
      i += 1;
      return ch === '1' ? 1 : 0;
    }
    return undefined;
  };

  const paramCount = (c: string): number => {
    switch (c.toUpperCase()) {
      case 'M':
      case 'L':
      case 'T':
        return 2;
      case 'H':
      case 'V':
        return 1;
      case 'C':
        return 6;
      case 'S':
      case 'Q':
        return 4;
      case 'A':
        return 7;
      case 'Z':
        return 0;
      default:
        return -1;
    }
  };

  while (i < len) {
    skipSep();
    if (i >= len) break;
    const ch = d[i]!;
    if (/[A-Za-z]/.test(ch)) {
      cmd = ch;
      i += 1;
      if (cmd === 'Z' || cmd === 'z') {
        segments.push({ cmd, args: [] });
        continue;
      }
    } else if (!cmd) {
      break;
    }
    const count = paramCount(cmd);
    if (count <= 0) {
      if (count === 0) segments.push({ cmd, args: [] });
      else break;
      continue;
    }

    let firstInCommand = true;
    while (i < len) {
      skipSep();
      if (i >= len || /[A-Za-z]/.test(d[i]!)) break;
      const effectiveCmd =
        !firstInCommand && cmd === 'M'
          ? 'L'
          : !firstInCommand && cmd === 'm'
            ? 'l'
            : cmd;
      const args: number[] = [];
      let ok = true;
      if (effectiveCmd === 'A' || effectiveCmd === 'a') {
        const rx = readNumber();
        const ry = readNumber();
        const rot = readNumber();
        const la = readFlag();
        const sw = readFlag();
        const x = readNumber();
        const y = readNumber();
        if (
          rx === undefined ||
          ry === undefined ||
          rot === undefined ||
          la === undefined ||
          sw === undefined ||
          x === undefined ||
          y === undefined
        ) {
          ok = false;
        } else {
          args.push(rx, ry, rot, la, sw, x, y);
        }
      } else {
        for (let k = 0; k < count; k += 1) {
          const val = readNumber();
          if (val === undefined) {
            ok = false;
            break;
          }
          args.push(val);
        }
      }
      if (!ok) break;
      segments.push({ cmd: effectiveCmd, args });
      firstInCommand = false;
    }
  }
  return segments;
}

class BoundsAccumulator {
  minX = Infinity;
  minY = Infinity;
  maxX = -Infinity;
  maxY = -Infinity;

  addPoint(x: number, y: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < this.minX) this.minX = x;
    if (y < this.minY) this.minY = y;
    if (x > this.maxX) this.maxX = x;
    if (y > this.maxY) this.maxY = y;
  }

  hasBounds(): boolean {
    return Number.isFinite(this.minX) && Number.isFinite(this.minY);
  }

  toBounds(): SvgBounds {
    if (!this.hasBounds()) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    return {
      x: round4(this.minX),
      y: round4(this.minY),
      width: round4(Math.max(0, this.maxX - this.minX)),
      height: round4(Math.max(0, this.maxY - this.minY)),
    };
  }
}

function round4(n: number): number {
  const r = Math.round(n * 10000) / 10000;
  return r === 0 ? 0 : r;
}

function addPathBounds(d: string, transform: Transform2D, acc: BoundsAccumulator): void {
  const segments = parseSvgPathSegments(d);
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  const push = (x: number, y: number) => {
    acc.addPoint(transform.tx + x * transform.sx, transform.ty + y * transform.sy);
  };

  for (let idx = 0; idx < segments.length; idx += 1) {
    const { cmd, args } = segments[idx]!;
    switch (cmd) {
      case 'M':
        cx = args[0]!;
        cy = args[1]!;
        startX = cx;
        startY = cy;
        push(cx, cy);
        break;
      case 'm':
        if (idx === 0) {
          cx = args[0]!;
          cy = args[1]!;
        } else {
          cx += args[0]!;
          cy += args[1]!;
        }
        startX = cx;
        startY = cy;
        push(cx, cy);
        break;
      case 'L':
      case 'T':
        cx = args[0]!;
        cy = args[1]!;
        push(cx, cy);
        break;
      case 'l':
      case 't':
        cx += args[0]!;
        cy += args[1]!;
        push(cx, cy);
        break;
      case 'H':
        cx = args[0]!;
        push(cx, cy);
        break;
      case 'h':
        cx += args[0]!;
        push(cx, cy);
        break;
      case 'V':
        cy = args[0]!;
        push(cx, cy);
        break;
      case 'v':
        cy += args[0]!;
        push(cx, cy);
        break;
      case 'C':
        push(args[0]!, args[1]!);
        push(args[2]!, args[3]!);
        cx = args[4]!;
        cy = args[5]!;
        push(cx, cy);
        break;
      case 'c':
        push(cx + args[0]!, cy + args[1]!);
        push(cx + args[2]!, cy + args[3]!);
        cx += args[4]!;
        cy += args[5]!;
        push(cx, cy);
        break;
      case 'S':
      case 'Q':
        push(args[0]!, args[1]!);
        cx = args[2]!;
        cy = args[3]!;
        push(cx, cy);
        break;
      case 's':
      case 'q':
        push(cx + args[0]!, cy + args[1]!);
        cx += args[2]!;
        cy += args[3]!;
        push(cx, cy);
        break;
      case 'A':
        cx = args[5]!;
        cy = args[6]!;
        push(cx, cy);
        break;
      case 'a':
        cx += args[5]!;
        cy += args[6]!;
        push(cx, cy);
        break;
      case 'Z':
      case 'z':
        cx = startX;
        cy = startY;
        break;
    }
  }
}

function isParticipantLifelineElement(el: SvgXmlElement, anchorKind: SvgAnchorKind): boolean {
  if (anchorKind !== 'participant' || el.tag !== 'line') return false;
  const x1 = parseFiniteLength(el.attrs.x1);
  const x2 = parseFiniteLength(el.attrs.x2);
  return x1 !== undefined && x2 !== undefined && Math.abs(x1 - x2) < 0.01 && Boolean(el.attrs['stroke-dasharray']);
}

function collectElementBounds(
  el: SvgXmlElement,
  parentTransform: Transform2D,
  acc: BoundsAccumulator,
  anchorKind: SvgAnchorKind,
  includeTextFallback: boolean,
  ownedRoots: ReadonlySet<SvgXmlElement>,
  skipNestedAnchors: boolean,
): void {
  if (el.tag === 'defs' || el.tag === 'title' || el.tag === 'desc' || el.tag === 'style') {
    return;
  }
  if (skipNestedAnchors && !ownedRoots.has(el) && isAnchorElement(el)) {
    return;
  }
  if (isParticipantLifelineElement(el, anchorKind)) {
    return;
  }
  const current = composeTransform(parentTransform, parseTransformAttr(el.attrs.transform));

  if (el.tag === 'rect' || el.tag === 'use') {
    const x = parseFiniteLength(el.attrs.x) ?? 0;
    const y = parseFiniteLength(el.attrs.y) ?? 0;
    const w = parseFiniteLength(el.attrs.width) ?? 0;
    const h = parseFiniteLength(el.attrs.height) ?? 0;
    if (w > 0 || h > 0 || el.attrs.x !== undefined || el.attrs.y !== undefined) {
      const x1 = current.tx + x * current.sx;
      const y1 = current.ty + y * current.sy;
      const x2 = current.tx + (x + w) * current.sx;
      const y2 = current.ty + (y + h) * current.sy;
      acc.addPoint(x1, y1);
      acc.addPoint(x2, y2);
    }
  } else if (el.tag === 'circle') {
    const cx = parseFiniteLength(el.attrs.cx) ?? 0;
    const cy = parseFiniteLength(el.attrs.cy) ?? 0;
    const r = parseFiniteLength(el.attrs.r) ?? 0;
    acc.addPoint(current.tx + (cx - r) * current.sx, current.ty + (cy - r) * current.sy);
    acc.addPoint(current.tx + (cx + r) * current.sx, current.ty + (cy + r) * current.sy);
  } else if (el.tag === 'ellipse') {
    const cx = parseFiniteLength(el.attrs.cx) ?? 0;
    const cy = parseFiniteLength(el.attrs.cy) ?? 0;
    const rx = parseFiniteLength(el.attrs.rx) ?? 0;
    const ry = parseFiniteLength(el.attrs.ry) ?? 0;
    acc.addPoint(current.tx + (cx - rx) * current.sx, current.ty + (cy - ry) * current.sy);
    acc.addPoint(current.tx + (cx + rx) * current.sx, current.ty + (cy + ry) * current.sy);
  } else if (el.tag === 'line') {
    const x1 = parseFiniteLength(el.attrs.x1);
    const y1 = parseFiniteLength(el.attrs.y1);
    const x2 = parseFiniteLength(el.attrs.x2);
    const y2 = parseFiniteLength(el.attrs.y2);
    if (x1 !== undefined && y1 !== undefined && x2 !== undefined && y2 !== undefined) {
      acc.addPoint(current.tx + x1 * current.sx, current.ty + y1 * current.sy);
      acc.addPoint(current.tx + x2 * current.sx, current.ty + y2 * current.sy);
    }
  } else if ((el.tag === 'polygon' || el.tag === 'polyline') && el.attrs.points) {
    const nums = el.attrs.points
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    for (let k = 0; k + 1 < nums.length; k += 2) {
      acc.addPoint(current.tx + nums[k]! * current.sx, current.ty + nums[k + 1]! * current.sy);
    }
  } else if (el.tag === 'path' && el.attrs.d) {
    addPathBounds(el.attrs.d, current, acc);
  } else if (el.attrs['data-coral-marker-contact']) {
    const parts = el.attrs['data-coral-marker-contact'].split(',').map(Number);
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      acc.addPoint(current.tx + parts[0]! * current.sx, current.ty + parts[1]! * current.sy);
    }
  } else if (includeTextFallback && el.tag === 'text') {
    const x = parseFiniteLength(el.attrs.x);
    const y = parseFiniteLength(el.attrs.y);
    if (x !== undefined && y !== undefined) {
      acc.addPoint(current.tx + x * current.sx, current.ty + y * current.sy);
    }
  }

  for (const child of el.children) {
    if (typeof child !== 'string') {
      collectElementBounds(
        child,
        current,
        acc,
        anchorKind,
        includeTextFallback,
        ownedRoots,
        skipNestedAnchors,
      );
    }
  }
}

function computeAnchorBounds(
  elements: readonly SvgXmlElement[],
  anchorKind: SvgAnchorKind,
): SvgBounds {
  const ownedRoots = new Set(elements);
  // First pass: parent's own geometry excluding nested child anchors
  const acc = new BoundsAccumulator();
  for (const el of elements) {
    collectElementBounds(el, IDENTITY_TRANSFORM, acc, anchorKind, false, ownedRoots, true);
  }
  if (!acc.hasBounds()) {
    // Fallback for wrapper-only container anchors: include nested child anchor bounds
    for (const el of elements) {
      collectElementBounds(el, IDENTITY_TRANSFORM, acc, anchorKind, false, ownedRoots, false);
    }
  }
  if (!acc.hasBounds()) {
    for (const el of elements) {
      collectElementBounds(el, IDENTITY_TRANSFORM, acc, anchorKind, true, ownedRoots, true);
    }
  }
  return acc.toBounds();
}

function collectTextFromElement(
  el: SvgXmlElement,
  ownedRoots: ReadonlySet<SvgXmlElement>,
  out: string[],
): void {
  if (el.tag === 'title' || el.tag === 'desc' || el.tag === 'defs' || el.tag === 'style') {
    return;
  }
  if (!ownedRoots.has(el) && isAnchorElement(el)) {
    return;
  }
  if (el.tag === 'text') {
    const parts: string[] = [];
    const walkText = (node: SvgXmlElement) => {
      for (const child of node.children) {
        if (typeof child === 'string') {
          const trimmed = child.trim();
          if (trimmed) parts.push(trimmed);
        } else if (child.tag === 'tspan') {
          walkText(child);
        }
      }
    };
    walkText(el);
    const joined = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (joined) out.push(joined);
    return;
  }
  for (const child of el.children) {
    if (typeof child !== 'string') {
      collectTextFromElement(child, ownedRoots, out);
    }
  }
}

function extractNormalizedLabel(elements: readonly SvgXmlElement[]): string {
  const ownedRoots = new Set(elements);
  const texts: string[] = [];
  for (const el of elements) {
    collectTextFromElement(el, ownedRoots, texts);
  }
  return texts.join(' ').replace(/\s+/g, ' ').trim();
}

function pushShiftedPathSignature(
  d: string,
  shiftX: number,
  shiftY: number,
  applyShift: boolean,
  tokens: string[],
  numbers: number[],
): void {
  const segments = parseSvgPathSegments(d);
  for (let idx = 0; idx < segments.length; idx += 1) {
    const { cmd, args } = segments[idx]!;
    tokens.push(cmd);
    if (!applyShift) {
      for (const v of args) {
        tokens.push('#');
        numbers.push(v);
      }
      continue;
    }
    switch (cmd) {
      case 'M':
      case 'L':
      case 'T':
        tokens.push('#', '#');
        numbers.push(args[0]! - shiftX, args[1]! - shiftY);
        break;
      case 'm':
        tokens.push('#', '#');
        if (idx === 0) {
          numbers.push(args[0]! - shiftX, args[1]! - shiftY);
        } else {
          numbers.push(args[0]!, args[1]!);
        }
        break;
      case 'H':
        tokens.push('#');
        numbers.push(args[0]! - shiftX);
        break;
      case 'V':
        tokens.push('#');
        numbers.push(args[0]! - shiftY);
        break;
      case 'C':
        tokens.push('#', '#', '#', '#', '#', '#');
        numbers.push(
          args[0]! - shiftX,
          args[1]! - shiftY,
          args[2]! - shiftX,
          args[3]! - shiftY,
          args[4]! - shiftX,
          args[5]! - shiftY,
        );
        break;
      case 'S':
      case 'Q':
        tokens.push('#', '#', '#', '#');
        numbers.push(args[0]! - shiftX, args[1]! - shiftY, args[2]! - shiftX, args[3]! - shiftY);
        break;
      case 'A':
        tokens.push(
          String(round4(args[0]!)),
          String(round4(args[1]!)),
          String(round4(args[2]!)),
          String(args[3]!),
          String(args[4]!),
          '#',
          '#',
        );
        numbers.push(args[5]! - shiftX, args[6]! - shiftY);
        break;
      case 'a':
        tokens.push(
          String(round4(args[0]!)),
          String(round4(args[1]!)),
          String(round4(args[2]!)),
          String(args[3]!),
          String(args[4]!),
          '#',
          '#',
        );
        numbers.push(args[5]!, args[6]!);
        break;
      default:
        for (const v of args) {
          tokens.push('#');
          numbers.push(v);
        }
        break;
    }
  }
}

function transformHasTranslate(raw: string | undefined): boolean {
  return typeof raw === 'string' && /\btranslate\s*\(/.test(raw);
}

function pushShiftedTransformSignature(
  raw: string,
  shiftX: number,
  shiftY: number,
  applyShift: boolean,
  tokens: string[],
  numbers: number[],
): boolean {
  let translated = false;
  let runningSx = 1;
  let runningSy = 1;
  const fnRe = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = fnRe.exec(raw)) !== null) {
    const fn = match[1]!;
    const args = match[2]!
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    if (fn === 'translate' && args.length >= 1 && args.every((n) => Number.isFinite(n))) {
      const tx = args[0]!;
      const ty = args[1] ?? 0;
      tokens.push('translate(#,#)');
      if (applyShift && !translated) {
        const adjDx = runningSx !== 0 ? shiftX / runningSx : shiftX;
        const adjDy = runningSy !== 0 ? shiftY / runningSy : shiftY;
        numbers.push(tx - adjDx, ty - adjDy);
        translated = true;
      } else {
        numbers.push(tx, ty);
      }
    } else if (fn === 'scale' && args.length >= 1 && args.every((n) => Number.isFinite(n))) {
      const sx = round4(args[0]!);
      const sy = round4(args[1] ?? sx);
      runningSx *= args[0]!;
      runningSy *= args[1] ?? args[0]!;
      tokens.push(`scale(${sx},${sy})`);
    } else if (fn === 'matrix' && args.length === 6 && args.every((n) => Number.isFinite(n))) {
      runningSx *= args[0]!;
      runningSy *= args[3]!;
      tokens.push(`matrix(${args.map((n) => String(round4(n))).join(',')})`);
    } else {
      tokens.push(`${fn}(${args.map((n) => (Number.isFinite(n) ? String(round4(n)) : '')).join(',')})`);
    }
  }
  return translated;
}

/** Build a coordinate-normalized canonical structural signature for one or more XML elements. */
export function buildCanonicalSignature(
  elements: readonly SvgXmlElement[],
  shiftX: number,
  shiftY: number,
  anchorKind: SvgAnchorKind,
): CanonicalSignature {
  const ownedRoots = new Set(elements);
  const tokens: string[] = [];
  const numbers: number[] = [];

  const visit = (el: SvgXmlElement, alreadyShifted: boolean): void => {
    if (!ownedRoots.has(el) && isAnchorElement(el)) {
      return;
    }
    tokens.push(`<${el.tag}`);
    const isLifeline = isParticipantLifelineElement(el, anchorKind);
    const keys = Object.keys(el.attrs).sort();
    // Pre-check whether this element carries its own translate(...) transform so we never
    // double-subtract both the element's transform and its own local x/y/d/points attributes.
    const ownTranslateShifts = !alreadyShifted && transformHasTranslate(el.attrs.transform);
    const coordsShiftedOnSelf = alreadyShifted || ownTranslateShifts;
    let childShifted = coordsShiftedOnSelf;

    for (const key of keys) {
      if (key === 'data-coral-part-id') continue;
      const raw = el.attrs[key]!;
      if (key === 'transform') {
        tokens.push('transform=');
        const didTranslate = pushShiftedTransformSignature(
          raw,
          shiftX,
          shiftY,
          !alreadyShifted,
          tokens,
          numbers,
        );
        if (didTranslate) childShifted = true;
        continue;
      }
      if (key === 'd' && el.tag === 'path') {
        tokens.push('d=');
        pushShiftedPathSignature(raw, shiftX, shiftY, !coordsShiftedOnSelf, tokens, numbers);
        continue;
      }
      if (key === 'points' && (el.tag === 'polygon' || el.tag === 'polyline')) {
        tokens.push('points=');
        const nums = raw
          .trim()
          .split(/[\s,]+/)
          .filter(Boolean)
          .map(Number)
          .filter((n) => Number.isFinite(n));
        for (let k = 0; k < nums.length; k += 2) {
          tokens.push('#', '#');
          const px = nums[k]!;
          const py = nums[k + 1] ?? 0;
          numbers.push(coordsShiftedOnSelf ? px : px - shiftX, coordsShiftedOnSelf ? py : py - shiftY);
        }
        continue;
      }
      if (key === 'data-coral-marker-contact') {
        const parts = raw.split(',').map(Number);
        if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
          tokens.push('data-coral-marker-contact=#,#');
          numbers.push(
            coordsShiftedOnSelf ? parts[0]! : parts[0]! - shiftX,
            coordsShiftedOnSelf ? parts[1]! : parts[1]! - shiftY,
          );
          continue;
        }
      }
      if (isLifeline && key === 'y2') {
        tokens.push('y2=LIFELINE_END');
        continue;
      }
      if (!coordsShiftedOnSelf && (key === 'x' || key === 'cx' || key === 'x1' || key === 'x2')) {
        const n = parseFiniteLength(raw);
        if (n !== undefined) {
          tokens.push(`${key}=#`);
          numbers.push(n - shiftX);
          continue;
        }
      }
      if (!coordsShiftedOnSelf && (key === 'y' || key === 'cy' || key === 'y1' || key === 'y2')) {
        const n = parseFiniteLength(raw);
        if (n !== undefined) {
          tokens.push(`${key}=#`);
          numbers.push(n - shiftY);
          continue;
        }
      }
      if (key === 'width' || key === 'height' || key === 'r' || key === 'rx' || key === 'ry') {
        const n = parseFiniteLength(raw);
        if (n !== undefined) {
          tokens.push(`${key}=#`);
          numbers.push(n);
          continue;
        }
      }
      let normalized = normalizeEphemeralCoralDomIds(raw).trim();
      if (key === 'aria-label') {
        normalized = normalizeSequenceOrdinalLabel(normalized);
      }
      tokens.push(`${key}=${normalized}`);
    }

    for (const child of el.children) {
      if (typeof child === 'string') {
        const trimmed = child.replace(/\s+/g, ' ').trim();
        if (trimmed) {
          tokens.push(
            `T:${el.tag === 'title' ? normalizeSequenceOrdinalLabel(trimmed) : trimmed}`,
          );
        }
      } else {
        visit(child, childShifted);
      }
    }
    tokens.push(`</${el.tag}>`);
  };

  for (const el of elements) {
    visit(el, false);
  }
  return { tokens, numbers };
}

/** Serialize a {@link CanonicalSignature} to a deterministic string (2-decimal rounding). */
export function formatCanonicalSignature(sig: CanonicalSignature): string {
  let numIdx = 0;
  return sig.tokens
    .map((tok) =>
      tok.replace(/#/g, () => {
        const n = sig.numbers[numIdx++] ?? 0;
        const rounded = Math.round(n * 100) / 100;
        return String(rounded === 0 ? 0 : rounded);
      }),
    )
    .join('|');
}

/** Compare two {@link CanonicalSignature} values within a numeric coordinate tolerance. */
export function canonicalSignaturesEqual(
  before: CanonicalSignature,
  after: CanonicalSignature,
  tolerancePx: number,
): boolean {
  if (before.tokens.length !== after.tokens.length) return false;
  if (before.numbers.length !== after.numbers.length) return false;
  for (let i = 0; i < before.tokens.length; i += 1) {
    if (before.tokens[i] !== after.tokens[i]) return false;
  }
  for (let i = 0; i < before.numbers.length; i += 1) {
    if (Math.abs(before.numbers[i]! - after.numbers[i]!) > tolerancePx) return false;
  }
  return true;
}

function collectEdgeMetadata(
  elements: readonly SvgXmlElement[],
): { paths: string[]; markerContacts: Array<{ x: number; y: number }> } {
  const ownedRoots = new Set(elements);
  const paths: string[] = [];
  const markerContacts: Array<{ x: number; y: number }> = [];
  const walk = (el: SvgXmlElement) => {
    if (!ownedRoots.has(el) && isAnchorElement(el)) return;
    if (el.tag === 'path' && el.attrs.d) {
      paths.push(el.attrs.d);
    }
    if (el.attrs['data-coral-marker-contact']) {
      const parts = el.attrs['data-coral-marker-contact'].split(',').map(Number);
      if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
        markerContacts.push({ x: parts[0]!, y: parts[1]! });
      }
    }
    for (const child of el.children) {
      if (typeof child !== 'string') walk(child);
    }
  };
  for (const el of elements) walk(el);
  return { paths, markerContacts };
}

function cmpCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Extract Coral spatial or sequence SVG anchors, bounds, labels, and relative
 * structural signatures using strict `saxes` XML parsing.
 */
export function extractSvgAnchors(svgText: string): ExtractedSvgDocument {
  const root = parseSvgXmlTree(svgText);
  const rawWidth = parseFiniteLength(root.attrs.width);
  const rawHeight = parseFiniteLength(root.attrs.height);
  const viewBox = parseViewBoxAttr(root.attrs.viewBox, rawWidth ?? 0, rawHeight ?? 0);
  const width = rawWidth ?? viewBox.width;
  const height = rawHeight ?? viewBox.height;

  const hasSequenceAttr = Object.prototype.hasOwnProperty.call(root.attrs, 'data-coral-sequence');
  const sequenceId = hasSequenceAttr ? root.attrs['data-coral-sequence'] : undefined;

  const nodeBuckets = new Map<
    string,
    { id: string; kind: Exclude<SvgAnchorKind, 'edge' | 'message'>; elements: SvgXmlElement[] }
  >();
  const edgeBuckets = new Map<
    string,
    { id: string; kind: 'edge' | 'message'; elements: SvgXmlElement[] }
  >();

  let sawSequenceElement = hasSequenceAttr;

  const walk = (el: SvgXmlElement): void => {
    if (el.tag === 'defs' || el.tag === 'style') return;

    if (el.attrs['data-coral-node'] !== undefined) {
      const id = el.attrs['data-coral-node']!;
      const key = `node:${id}`;
      let bucket = nodeBuckets.get(key);
      if (!bucket) {
        bucket = { id, kind: 'node', elements: [] };
        nodeBuckets.set(key, bucket);
      }
      bucket.elements.push(el);
    } else if (el.attrs['data-coral-edge'] !== undefined) {
      const id = el.attrs['data-coral-edge']!;
      const key = `edge:${id}`;
      let bucket = edgeBuckets.get(key);
      if (!bucket) {
        bucket = { id, kind: 'edge', elements: [] };
        edgeBuckets.set(key, bucket);
      }
      bucket.elements.push(el);
    } else if (el.attrs['data-coral-edge-label-owner'] !== undefined) {
      const id = el.attrs['data-coral-edge-label-owner']!;
      const key = `edge:${id}`;
      let bucket = edgeBuckets.get(key);
      if (!bucket) {
        bucket = { id, kind: 'edge', elements: [] };
        edgeBuckets.set(key, bucket);
      }
      bucket.elements.push(el);
    } else if (el.attrs['data-coral-sequence-message'] !== undefined) {
      sawSequenceElement = true;
      const id = el.attrs['data-coral-sequence-message']!;
      const key = `message:${id}`;
      let bucket = edgeBuckets.get(key);
      if (!bucket) {
        bucket = { id, kind: 'message', elements: [] };
        edgeBuckets.set(key, bucket);
      }
      bucket.elements.push(el);
    } else {
      for (const [attr, kind] of SEQUENCE_NODE_ATTRS) {
        if (el.attrs[attr] !== undefined) {
          sawSequenceElement = true;
          const id = el.attrs[attr]!;
          const key = `${kind}:${id}`;
          let bucket = nodeBuckets.get(key);
          if (!bucket) {
            bucket = { id, kind, elements: [] };
            nodeBuckets.set(key, bucket);
          }
          bucket.elements.push(el);
          break;
        }
      }
    }

    // Always descend so nested anchors inside containers or intermediate wrapper <g>s are discovered.
    for (const child of el.children) {
      if (typeof child !== 'string') walk(child);
    }
  };

  for (const child of root.children) {
    if (typeof child !== 'string') walk(child);
  }

  const nodes: ExtractedSvgNodeAnchor[] = [...nodeBuckets.values()]
    .map(({ id, kind, elements }) => {
      const bounds = computeAnchorBounds(elements, kind);
      const label = extractNormalizedLabel(elements);
      const canonical = buildCanonicalSignature(elements, bounds.x, bounds.y, kind);
      return {
        id,
        key: `${kind}:${id}`,
        kind,
        x: bounds.x,
        y: bounds.y,
        bounds,
        label,
        relativeSignature: formatCanonicalSignature(canonical),
        canonicalSignature: canonical,
      };
    })
    .sort((a, b) => cmpCodeUnit(a.key, b.key));

  const edges: ExtractedSvgEdgeAnchor[] = [...edgeBuckets.values()]
    .map(({ id, kind, elements }) => {
      const bounds = computeAnchorBounds(elements, kind);
      const label = extractNormalizedLabel(elements);
      const { paths, markerContacts } = collectEdgeMetadata(elements);
      const canonical = buildCanonicalSignature(elements, 0, 0, kind);
      return {
        id,
        key: `${kind}:${id}`,
        kind,
        bounds,
        label,
        paths,
        markerContacts,
        signature: formatCanonicalSignature(canonical),
        elements,
      };
    })
    .sort((a, b) => cmpCodeUnit(a.key, b.key));

  return {
    width,
    height,
    viewBox,
    diagramKind: sawSequenceElement ? 'sequence' : 'spatial',
    ...(sequenceId !== undefined ? { sequenceId } : {}),
    nodes,
    edges,
    root,
  };
}
