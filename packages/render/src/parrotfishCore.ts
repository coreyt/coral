/**
 * Pure presentation model engine for Coral's Anemone v2 output style and
 * Parrotfish modeled presentation transforms. Never alters layout coordinates,
 * flow direction, port contacts, or edge routes.
 */
import type { GraphEdge, GraphNode } from './types.js';
import type { SceneBounds028, ScenePartRecord028 } from './renderScene028.js';
import type { PreparedSpatialScene028 } from './svg/serialize.js';
import { sceneNodeShape029 } from './catalogLookup029.js';
import { markerId } from './scene.js';
import { fontMetrics, resolveFont } from './text/fonts.js';
import { measureText } from './text/metrics.js';

export interface ParrotfishSymbolGlyph {
  readonly name: string;
  readonly viewBox: string;
  readonly paths: readonly { readonly d: string; readonly filled?: boolean }[];
}

export interface ParrotfishNodeStyle {
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly strokeDasharray?: string;
  readonly textColor?: string;
  readonly secondaryTextColor?: string;
  readonly glyphFill?: string;
  readonly glyphStroke?: string;
  readonly accentColor?: string;
  readonly accentPosition?: 'left' | 'top' | 'none';
  readonly accentThickness?: number;
  readonly filterId?: 'anemone-shadow-sm' | 'anemone-shadow-md';
  readonly headerBandFill?: string;
  readonly headerBandBorder?: string;
  readonly iconBadgeFill?: string;
  readonly iconBadgeBorder?: string;
  readonly pillFill?: string;
  readonly pillBorder?: string;
  readonly pillTextColor?: string;
  readonly symbolGlyph?: ParrotfishSymbolGlyph;
}

export interface ParrotfishEdgeStyle {
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly dash?: string;
  readonly labelColor?: string;
  readonly labelBackground?: string;
  readonly labelStroke?: string;
  readonly labelRadius?: number;
  readonly labelPadX?: number;
  readonly labelPadY?: number;
  readonly markerColor?: string;
}

export interface ParrotfishPalette {
  readonly background: string;
  readonly paper: string;
  readonly ink: string;
  readonly softInk: string;
  readonly edge: string;
  readonly containerFill: string;
  readonly containerNestedFill: string;
  readonly containerStroke: string;
  readonly containerDasharray?: string;
  readonly containerLabelColor: string;
  readonly containerLabelBackground?: string;
  readonly containerLabelStroke?: string;
  readonly edgeLabelBackground: string;
  readonly edgeLabelStroke?: string;
  readonly edgeLabelRadius?: number;
  readonly dividerColor?: string;
}

export interface ParrotfishNodeContext {
  readonly id: string;
  readonly notationId?: string;
  readonly type?: string;
  readonly symbolId?: string;
  readonly container: boolean;
  readonly nestingDepth: number;
  readonly theme: 'light' | 'dark';
  readonly node: GraphNode;
}

export interface ParrotfishEdgeContext {
  readonly id: string;
  readonly notationId?: string;
  readonly relationType?: string;
  readonly sourceId: string;
  readonly targetId: string;
  readonly theme: 'light' | 'dark';
  readonly edge: GraphEdge;
}

export interface ParrotfishPaletteContext {
  readonly notationId?: string;
  readonly theme: 'light' | 'dark';
}

export interface ParrotfishCanvasPattern {
  readonly color: string;
  readonly opacity: number;
  readonly pitch: number;
}

export interface ParrotfishModel {
  readonly name: string;
  readonly extends?: 'anemone' | 'ane' | 'monochrome' | 'parrotfish' | 'pf';
  readonly light?: Partial<ParrotfishPalette>;
  readonly dark?: Partial<ParrotfishPalette>;
  readonly resolvePalette?: (ctx: ParrotfishPaletteContext) => Partial<ParrotfishPalette> | undefined;
  readonly resolveCanvasPattern?: (ctx: ParrotfishPaletteContext) => ParrotfishCanvasPattern | undefined;
  readonly nodes?: Readonly<Record<string, ParrotfishNodeStyle>>;
  readonly resolveNode?: (ctx: ParrotfishNodeContext) => ParrotfishNodeStyle | undefined;
  readonly edges?: Readonly<Record<string, ParrotfishEdgeStyle>>;
  readonly resolveEdge?: (ctx: ParrotfishEdgeContext) => ParrotfishEdgeStyle | undefined;
  readonly symbols?: Readonly<Record<string, ParrotfishSymbolGlyph>>;
}

export type ParrotfishPresetName = 'anemone' | 'ane' | 'monochrome' | 'parrotfish' | 'pf';
export type ParrotfishModelInput = ParrotfishPresetName | ParrotfishModel;

const mkPal = (s: string, edgeLabelRadius?: number): ParrotfishPalette => {
  const h = (v?: string) => (!v ? undefined : v === 'none' ? v : `#${v}`);
  const [background, paper, ink, softInk, edge, containerFill, containerNestedFill, containerStroke,
    containerDasharray, containerLabelColor, containerLabelBackground, containerLabelStroke,
    edgeLabelBackground, edgeLabelStroke, dividerColor] = s.split('|') as string[];
  return Object.freeze({
    background: h(background)!, paper: h(paper)!, ink: h(ink)!, softInk: h(softInk)!, edge: h(edge)!,
    containerFill: h(containerFill)!, containerNestedFill: h(containerNestedFill)!, containerStroke: h(containerStroke)!,
    ...(containerDasharray !== '' ? { containerDasharray } : {}),
    containerLabelColor: h(containerLabelColor)!,
    ...(containerLabelBackground ? { containerLabelBackground: h(containerLabelBackground) } : {}),
    ...(containerLabelStroke ? { containerLabelStroke: h(containerLabelStroke) } : {}),
    edgeLabelBackground: h(edgeLabelBackground)!,
    ...(edgeLabelStroke ? { edgeLabelStroke: h(edgeLabelStroke) } : {}),
    ...(edgeLabelRadius ? { edgeLabelRadius } : {}),
    ...(dividerColor ? { dividerColor: h(dividerColor) } : {}),
  });
};

export const ANEMONE_LIGHT_PALETTE_0214 = mkPal('f8fafc|ffffff|0f172a|475569|64748b|f1f5f9|e8eff7|708095|6 4|0f172a|ffffff|708095|ffffff|708095|e2e8f0', 6);
export const ANEMONE_DARK_PALETTE_0214 = mkPal('0b101b|192235|f1f5f9|94a3b8|7c8da6|111827|162033|5a6f91|6 4|f1f5f9|192235|64748b|192235|64748b|263249', 6);
const ANEMONE_SKETCH_LIGHT = mkPal('faf8f4|fffdf9|1e293b|57534e|1e293b|ffffff|f6f2ea|78716c|8 6|44403c|faf8f4|78716c|faf8f4|78716c|d6cfc2', 6);
const ANEMONE_SKETCH_DARK = mkPal('161513|22201d|f3f0e8|a8a29e|e7e2d8|1d1b18|24211d|78716c|8 6|e7e2d8|22201d|8c857d|161513|8c857d|3a3630', 6);
const MONO_LIGHT = mkPal('ffffff|ffffff|22272b|57606a|22272b|none|none|22272b||22272b|||ffffff||');
const MONO_DARK = mkPal('1e1e1e|1e1e1e|f1f5f9|a9bfdc|f1f5f9|none|none|f1f5f9||f1f5f9|||1e1e1e||');

type AnemoneAccentKey =
  | 'coral' | 'indigo' | 'teal' | 'sky' | 'amber' | 'violet' | 'emerald' | 'slate'
  | 'aws' | 'gcp' | 'k8s';

interface AnemoneAccentRamp {
  readonly badge: string; readonly ink: string; readonly border: string;
  readonly soft: string; readonly head: string;
}

const ACCENT_RAW: Readonly<Record<'light' | 'dark', Readonly<Record<AnemoneAccentKey, string>>>> = {
  light: {
    coral: 'ffe4e6|be123c|e04f6d|fff5f6|fff1f2',
    indigo: 'eef2ff|4338ca|6b73e8|f5f7ff',
    teal: 'ecfeff|0e7490|158f99|f2fcfd',
    sky: 'e0f2fe|0369a1|1f87c2|f4faff',
    amber: 'fef3c7|b45309|bd7411|fffdf5|fffbeb',
    violet: 'f3e8ff|7e22ce|8c5be0|faf5ff|f5f3ff',
    emerald: 'd1fae5|047857|189469|f3fdf8|ecfdf5',
    slate: 'f1f5f9|475569|6e7f96|f8fafc',
    aws: 'fff7ed|c2410c|cc5d1a|fffbf5',
    gcp: 'eff6ff|1d4ed8|3d7be6|f5f9ff',
    k8s: 'eef2ff|2553c4|5a6ee0|f5f7ff',
  },
  dark: {
    coral: '3b1522|fb7185|c94068|241019',
    indigo: '1e254b|818cf8|6366f1|161b36',
    teal: '102e38|22d3ee|1f8ea3|0e222b',
    sky: '102b42|38bdf8|2589c2|0d2032',
    amber: '34240e|fbbf24|b87514|241a0c',
    violet: '2a1944|c084fc|9358d9|1e1432',
    emerald: '0e2e23|34d399|1f9d73|0c221b',
    slate: '1f293b|94a3b8|6e7f96|151d2b',
    aws: '361e10|fb923c|c26527|26170e',
    gcp: '142442|60a5fa|4a7ad8|101b33',
    k8s: '172554|60a5fa|527ce0|101b33',
  },
};

function accentOf(theme: 'light' | 'dark', key: AnemoneAccentKey): AnemoneAccentRamp {
  const [badge, ink, border, soft, head] = ACCENT_RAW[theme][key].split('|') as string[];
  return { badge: `#${badge!}`, ink: `#${ink!}`, border: `#${border!}`, soft: `#${soft!}`, head: `#${head ?? badge!}` };
}

type DuotoneGlyphPath = { readonly d: string; readonly filled?: boolean };

const ICON_GLYPHS: Readonly<Record<string, readonly DuotoneGlyphPath[]>> = {
  user: [
    { d: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8ZM5 20c1.2-4 4-6 7-6s5.8 2 7 6Z', filled: true },
    { d: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M5 20c1.2-4 4-6 7-6s5.8 2 7 6' },
  ],
  server: [
    { d: 'M4 5h16v6H4zM4 13h16v6H4z', filled: true },
    { d: 'M4 5h16v6H4zM4 13h16v6H4zM7 8h.01M7 16h.01M11 8h6M11 16h6' },
  ],
  database: [
    { d: 'M5 6a7 2.5 0 1 1 14 0v12a7 2.5 0 0 1-14 0Z', filled: true },
    { d: 'M5 6a7 2.5 0 1 0 14 0a7 2.5 0 1 0-14 0M5 6v12a7 2.5 0 0 0 14 0V6M5 12a7 2.5 0 0 0 14 0' },
  ],
  queue: [
    { d: 'M4 6h11v12H4z', filled: true },
    { d: 'M4 7h12M4 12h16M4 17h12M17 4l3 3l-3 3M17 14l3 3l-3 3' },
  ],
  gateway: [
    { d: 'M9 6h6v12H9z', filled: true },
    { d: 'M4 12h5M15 12h5M9 6h6v12H9zM12 3v3M12 18v3' },
  ],
  shield: [
    { d: 'M12 3l7.5 3v5.5c0 4.6-3.1 8.3-7.5 9.5c-4.4-1.2-7.5-4.9-7.5-9.5V6z', filled: true },
    { d: 'M12 3l7.5 3v5.5c0 4.6-3.1 8.3-7.5 9.5c-4.4-1.2-7.5-4.9-7.5-9.5V6zM9 12l2 2l4-4' },
  ],
  sparkle: [
    { d: 'M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2z', filled: true },
    { d: 'M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2z' },
  ],
  bot: [
    { d: 'M5 7h14v12H5z', filled: true },
    { d: 'M5 7h14v12H5zM12 3v4M9 12h.01M15 12h.01M9.5 15.5h5' },
  ],
  cloud: [
    { d: 'M6.5 19h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 9.5A3.8 3.8 0 0 0 6.5 19z', filled: true },
    { d: 'M6.5 19h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 9.5A3.8 3.8 0 0 0 6.5 19z' },
  ],
  code: [
    { d: 'M8 7l-5 5l5 5v-10zM16 7l5 5l-5 5v-10z', filled: true },
    { d: 'M8 7l-5 5l5 5M16 7l5 5l-5 5M13.5 5l-3 14' },
  ],
  layers: [
    { d: 'M12 3L3 8l9 5l9-5z', filled: true },
    { d: 'M12 3L3 8l9 5l9-5zM3 13l9 5l9-5M3 17l9 5l9-5' },
  ],
  bolt: [
    { d: 'M13 3L5 14h6l-1 7l8-11h-6z', filled: true },
    { d: 'M13 3L5 14h6l-1 7l8-11h-6z' },
  ],
  brain: [
    { d: 'M9 4a3.5 3.5 0 0 0-3 5.2A3.5 3.5 0 0 0 6 15.8A3.5 3.5 0 0 0 11 19V5a3 3 0 0 0-2-1Z', filled: true },
    { d: 'M12 5a3 3 0 0 0-6 1.5a3.5 3.5 0 0 0 0 6.5a3.5 3.5 0 0 0 6 5V5ZM12 5a3 3 0 0 1 6 1.5a3.5 3.5 0 0 1 0 6.5a3.5 3.5 0 0 1-6 5' },
  ],
  cube: [
    { d: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z', filled: true },
    { d: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5l8-4.5M12 12v9' },
  ],
  'neural-net': [
    { d: 'M6 7a2 2 0 1 0 0 4a2 2 0 1 0 0-4ZM6 13a2 2 0 1 0 0 4a2 2 0 1 0 0-4ZM18 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4Z', filled: true },
    { d: 'M8 9h2l6 3M8 15h2l6-3M6 7a2 2 0 1 0 0 4a2 2 0 1 0 0-4M6 13a2 2 0 1 0 0 4a2 2 0 1 0 0-4M18 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4' },
  ],
  chip: [
    { d: 'M7 7h10v10H7z', filled: true },
    { d: 'M7 7h10v10H7zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4M10 10h4v4h-4z' },
  ],
  'chat-bubble': [
    { d: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4z', filled: true },
    { d: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4zM8 9h8M8 12.5h5' },
  ],
  gear: [
    { d: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7Z', filled: true },
    { d: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8' },
  ],
  funnel: [
    { d: 'M4 5h16l-6 7v6l-4 2v-8z', filled: true },
    { d: 'M4 5h16l-6 7v6l-4 2v-8z' },
  ],
  warehouse: [
    { d: 'M4 10l8-5l8 5v9H4z', filled: true },
    { d: 'M4 10l8-5l8 5v9H4zM8 19v-5h8v5M8 11h8' },
  ],
  lake: [
    { d: 'M4 9c3-2 5 2 8 0s5 2 8 0v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z', filled: true },
    { d: 'M4 9c3-2 5 2 8 0s5 2 8 0M4 14c3-2 5 2 8 0s5 2 8 0M4 9v8a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V9' },
  ],
  wave: [
    { d: 'M3 12c2.5-5 5.5-5 8 0s5.5 5 10-1v5c-4.5 5-7.5 1-10-4s-5.5-1-8 4z', filled: true },
    { d: 'M3 10c2.5-4 5.5-4 9 0s6.5 4 9 0M3 15c2.5-4 5.5-4 9 0s6.5 4 9 0' },
  ],
  dashboard: [
    { d: 'M4 5h16v14H4z', filled: true },
    { d: 'M4 5h16v14H4zM8 16v-4M12 16V9M16 16v-6' },
  ],
  container: [
    { d: 'M3 8h18v10H3z', filled: true },
    { d: 'M3 8h18v10H3zM7 8v10M12 8v10M17 8v10M8 5h8' },
  ],
  balancer: [
    { d: 'M4 10h4v4H4zM16 6h4v4h-4zM16 14h4v4h-4z', filled: true },
    { d: 'M8 12h4M12 12V8h4M12 12v4h4M4 10h4v4H4zM16 6h4v4h-4zM16 14h4v4h-4z' },
  ],
  bucket: [
    { d: 'M5 8h14l-1.5 12h-11z', filled: true },
    { d: 'M5 8h14l-1.5 12h-11zM7 8a5 4 0 0 1 10 0M8 13h8' },
  ],
  dns: [
    { d: 'M5 5h14v5H5zM5 14h14v5H5z', filled: true },
    { d: 'M5 5h14v5H5zM5 14h14v5H5zM12 10v4M8 7.5h5M8 16.5h5' },
  ],
  globe: [
    { d: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16Z', filled: true },
    { d: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16' },
  ],
  browser: [
    { d: 'M3 5h18v4H3z', filled: true },
    { d: 'M3 5h18v14H3zM3 9h18M6.5 7h.01M9.5 7h.01' },
  ],
  mobile: [
    { d: 'M7 3h10v18H7z', filled: true },
    { d: 'M7 3h10v18H7zM10 18h4M7 6h10' },
  ],
  terminal: [
    { d: 'M3 5h18v14H3z', filled: true },
    { d: 'M3 5h18v14H3zM7 9l3 3l-3 3M12 15h5' },
  ],
  module: [
    { d: 'M4 4h7v7H4zM13 13h7v7h-7z', filled: true },
    { d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  ],
  pkg: [
    { d: 'M12 3l8 4v10l-8 4l-8-4V7z', filled: true },
    { d: 'M12 3l8 4v10l-8 4l-8-4V7zM4 7l8 4l8-4M12 11v10M8 5l8 4' },
  ],
  api: [
    { d: 'M5 8h4v8H5zM15 8h4v8h-4z', filled: true },
    { d: 'M9 12h6M5 8h4v8H5zM15 8h4v8h-4zM3 12h2M19 12h2' },
  ],
  play: [
    { d: 'M7 5l12 7l-12 7z', filled: true },
    { d: 'M7 5l12 7l-12 7z' },
  ],
  stop: [
    { d: 'M6 6h12v12H6z', filled: true },
    { d: 'M6 6h12v12H6z' },
  ],
  flag: [
    { d: 'M6 4h11l-2.5 4.5L17 13H6z', filled: true },
    { d: 'M6 4v16M6 4h11l-2.5 4.5L17 13H6' },
  ],
  clock: [
    { d: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16Z', filled: true },
    { d: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 7v5l3.5 2' },
  ],
  mail: [
    { d: 'M4 6h16v12H4z', filled: true },
    { d: 'M4 6h16v12H4zM4 7l8 6l8-6' },
  ],
  doc: [
    { d: 'M6 3h9l4 4v14H6z', filled: true },
    { d: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5' },
  ],
  checklist: [
    { d: 'M4 5h16v14H4z', filled: true },
    { d: 'M4 5h16v14H4zM7 9l1.5 1.5L11 8M13 9.5h4M7 14l1.5 1.5L11 13M13 14.5h4' },
  ],
  branch: [
    { d: 'M7 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4ZM7 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4ZM17 7a2 2 0 1 0 0 4a2 2 0 1 0 0-4Z', filled: true },
    { d: 'M7 8v8M17 11c0 3-3 3-10 3M7 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4M7 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4M17 7a2 2 0 1 0 0 4a2 2 0 1 0 0-4' },
  ],
  table: [
    { d: 'M4 5h16v4H4z', filled: true },
    { d: 'M4 5h16v14H4zM4 9h16M4 14h16M10 9v10' },
  ],
  key: [
    { d: 'M8 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z', filled: true },
    { d: 'M8 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 12h9M17 12v3M20 12v2' },
  ],
  'class-box': [
    { d: 'M4 4h16v5H4z', filled: true },
    { d: 'M4 4h16v16H4zM4 9h16M4 14h16M7 11.5h6M7 17h8' },
  ],
  'enum-list': [
    { d: 'M4 4h16v5H4z', filled: true },
    { d: 'M4 4h16v16H4zM4 9h16M7 12.5h10M7 16h7' },
  ],
  note: [
    { d: 'M5 4h10l4 4v12H5z', filled: true },
    { d: 'M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 15.5h5' },
  ],
  bulb: [
    { d: 'M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z', filled: true },
    { d: 'M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3M9.5 19h5M10.5 21h3' },
  ],
};

export const ANEMONE_CARD_CLIPART_SHAPES_0221 = new Set([
  'brain', 'cube', 'neural-net', 'chip', 'chat-bubble', 'shield',
  'gear', 'funnel', 'warehouse', 'lake', 'wave', 'dashboard',
]);

function isAnemoneCardShape(
  rn: PreparedSpatialScene028['resolved']['nodes'][number] | undefined,
  allowClipartCards = false,
): boolean {
  return Boolean(rn && !rn.container && !rn.classifier && !rn.artwork029
    && (rn.shapeId === 'rectangle' || (allowClipartCards && ANEMONE_CARD_CLIPART_SHAPES_0221.has(rn.shapeId))));
}

const iconOf = (k?: string): ParrotfishSymbolGlyph | undefined => {
  const paths = k ? ICON_GLYPHS[k] : undefined;
  return paths ? { name: k!, viewBox: '0 0 24 24', paths } : undefined;
};

function elevatedCard(
  theme: 'light' | 'dark',
  accentKey: AnemoneAccentKey,
  opts: {
    fill?: string; stroke?: string; strokeWidth?: number; strokeDasharray?: string;
    topCap?: boolean; headerBand?: boolean; icon?: string;
  } = {},
): ParrotfishNodeStyle {
  const dark = theme === 'dark';
  const a = accentOf(theme, accentKey);
  const symbolGlyph = iconOf(opts.icon);
  return {
    fill: opts.fill ?? (dark ? '#192235' : '#ffffff'),
    stroke: opts.stroke ?? a.border,
    strokeWidth: opts.strokeWidth ?? 1.35,
    ...(opts.strokeDasharray ? { strokeDasharray: opts.strokeDasharray } : {}),
    textColor: dark ? '#f1f5f9' : '#0f172a',
    secondaryTextColor: dark ? '#94a3b8' : '#475569',
    glyphStroke: a.ink,
    glyphFill: a.ink,
    accentColor: a.ink,
    accentPosition: opts.topCap ? 'top' : 'none',
    accentThickness: 2.6,
    filterId: 'anemone-shadow-sm',
    ...(opts.headerBand ? { headerBandFill: a.head, headerBandBorder: a.border } : {}),
    iconBadgeFill: a.badge,
    iconBadgeBorder: a.border,
    pillFill: dark ? '#222e44' : '#f1f5f9',
    pillBorder: dark ? '#72859e' : '#708095',
    pillTextColor: a.ink,
    ...(symbolGlyph ? { symbolGlyph } : {}),
  };
}

function resolveProviderTag0220(provider: string): 'AWS' | 'GCP' | 'Azure' | 'K8s' | undefined {
  if (provider === 'aws') return 'AWS';
  if (provider === 'gcp') return 'GCP';
  if (provider === 'azure') return 'Azure';
  if (provider === 'k8s' || provider === 'kubernetes') return 'K8s';
  return undefined;
}

function resolveProviderAccent0220(provider: string, keywordText: string): AnemoneAccentKey | undefined {
  if (provider === 'aws' || provider === 'gcp') return provider;
  if (provider === 'azure') return 'sky';
  if (provider === 'k8s' || provider === 'kubernetes') return 'k8s';
  return /\b(k8s|kube|kubernetes|pod|eks|gke|aks)\b/.test(keywordText) ? 'k8s' : undefined;
}

function resolveAnemoneContainer0220(ctx: ParrotfishNodeContext): ParrotfishNodeStyle | undefined {
  const notation = (ctx.notationId ?? '').toLowerCase();
  const sym = (ctx.symbolId ?? '').toLowerCase();
  const type = (ctx.type ?? '').toLowerCase();
  const variant = (ctx.node.variant ?? '').toLowerCase();
  const label = (ctx.node.label ?? '').toLowerCase();
  const dark = ctx.theme === 'dark';
  const nested = ctx.nestingDepth >= 1;
  const props = ctx.node.properties as Record<string, unknown> | undefined;
  const provider = String(props?.provider ?? '').trim().toLowerCase();
  const tech = String(props?.technology ?? '').trim().toLowerCase();

  if (sym === 'uml-state-region' || (notation === 'uml-state' && type === 'region')) {
    return { strokeDasharray: '6 4', stroke: '#64748b', fill: dark ? '#131d30' : '#f8fafc' };
  }
  if (notation === 'uml-state' || sym === 'uml-state-composite') {
    return { strokeDasharray: '', stroke: '#64748b' };
  }
  if (notation === 'sketch' || sym === 'sketch-group') {
    return {
      fill: dark ? (nested ? '#26231e' : '#1d1b18') : (nested ? '#f3eee4' : '#faf8f4'),
      stroke: dark ? '#a8a29e' : '#78716c',
      strokeWidth: 1.75,
      strokeDasharray: '8 5',
      textColor: dark ? '#e7e2d8' : '#44403c',
    };
  }
  if (notation === 'bpmn' || sym === 'bpmn-pool' || sym === 'bpmn-lane' || sym === 'bpmn-subprocess' || type === 'pool' || type === 'lane') {
    const tier = Math.min(2, ctx.nestingDepth);
    const fill = dark
      ? (tier === 0 ? '#131c2e' : tier === 1 ? '#192438' : '#202d45')
      : (tier === 0 ? '#f1f5f9' : tier === 1 ? '#e8eff7' : '#dfe8f3');
    return {
      fill,
      stroke: dark ? '#64748b' : '#475569',
      strokeWidth: sym === 'bpmn-pool' || type === 'pool' ? 1.75 : 1.35,
      strokeDasharray: '',
      textColor: dark ? '#f8fafc' : '#0f172a',
    };
  }
  const keywordScope = notation === 'infrastructure' || sym === 'infra-boundary'
    ? `${sym} ${type} ${variant} ${label} ${tech}`
    : `${sym} ${type} ${variant} ${tech}`;
  const provAccent = resolveProviderAccent0220(provider, keywordScope);
  const isInfraBoundary = sym === 'infra-boundary' || notation === 'infrastructure' || Boolean(provAccent)
    || /^(vpc|vnet|subnet|az|availabilityzone|region|account|subscription|project|cluster|cloud|securitygroup)$/.test(type);
  if (isInfraBoundary) {
    const isPublic = variant === 'public' || type === 'public' || /\bpublic\b/.test(label);
    const isPrivate = variant === 'private' || type === 'private' || /\bprivate\b/.test(label);
    const accentKey: AnemoneAccentKey = provAccent
      ?? (isPublic ? 'emerald'
        : isPrivate ? 'sky'
          : variant === 'cluster' || type === 'cluster' ? 'indigo'
            : variant === 'vpc' || type === 'vpc' || type === 'vnet' ? 'sky'
              : 'slate');
    const a = accentOf(ctx.theme, accentKey);
    const dash = variant === 'public' || isPublic ? '6 3'
      : variant === 'private' || isPrivate ? '3 3'
        : variant === 'vpc' || type === 'vpc' || type === 'vnet' ? '8 4'
          : variant === 'region' || /^(region|az|availabilityzone|account|subscription|project|cloud)$/.test(type) ? '10 4'
            : variant === 'cluster' || type === 'cluster' ? '5 3'
              : '6 4';
    return {
      fill: nested ? a.badge : a.soft,
      stroke: dark ? a.border : a.ink,
      strokeWidth: 1.5,
      strokeDasharray: dash,
      textColor: a.ink,
    };
  }
  if (sym === 'arch-system-boundary' || sym === 'arch-container-boundary' || type === 'systemboundary' || type === 'containerboundary') {
    const isSys = sym === 'arch-system-boundary' || type === 'systemboundary';
    const a = accentOf(ctx.theme, isSys ? 'indigo' : 'slate');
    return {
      fill: nested ? a.badge : a.soft,
      stroke: dark ? a.border : a.ink,
      strokeWidth: 1.5,
      strokeDasharray: isSys ? '8 4' : '4 3',
      textColor: a.ink,
    };
  }
  return undefined;
}

function resolveAnemoneV2Node(ctx: ParrotfishNodeContext): ParrotfishNodeStyle | undefined {
  if (ctx.container) return resolveAnemoneContainer0220(ctx);
  if ((ctx.notationId ?? '').toLowerCase() === 'uml-state') {
    const dark = ctx.theme === 'dark';
    if (ctx.symbolId === 'uml-state-initial') {
      return { fill: dark ? '#34d399' : '#047857', stroke: dark ? '#34d399' : '#047857', accentPosition: 'none' };
    }
    if (ctx.symbolId === 'uml-state-final' || ctx.symbolId === 'uml-state-terminate') {
      return { stroke: dark ? '#fb7185' : '#be123c', accentPosition: 'none' };
    }
    if (ctx.symbolId === 'uml-state-history' || ctx.symbolId === 'uml-state-deep-history'
      || ctx.symbolId === 'uml-state-entry-point' || ctx.symbolId === 'uml-state-exit-point') {
      return {
        fill: dark ? '#192235' : '#ffffff',
        stroke: dark ? '#cbd5e1' : '#334155',
        accentPosition: 'none',
      };
    }
    if (ctx.symbolId === 'uml-state-fork' || ctx.symbolId === 'uml-state-join') {
      return { fill: dark ? '#cbd5e1' : '#334155', stroke: dark ? '#cbd5e1' : '#334155', accentPosition: 'none' };
    }
    if (ctx.symbolId === 'uml-state-choice') {
      const a = accentOf(ctx.theme, 'amber');
      return elevatedCard(ctx.theme, 'amber', { fill: a.soft, stroke: a.ink, strokeWidth: 1.5 });
    }
    if (ctx.symbolId === 'uml-state-note') {
      return elevatedCard(ctx.theme, 'amber', { fill: dark ? '#282012' : '#fffbeb', stroke: dark ? '#b47b19' : '#a16207' });
    }
    return elevatedCard(ctx.theme, 'teal', { topCap: true, headerBand: true });
  }
  const notation = (ctx.notationId ?? '').toLowerCase();
  const sym = (ctx.symbolId ?? '').toLowerCase();
  const key = `${sym} ${(ctx.type ?? '').toLowerCase()}`;
  const dark = ctx.theme === 'dark';
  const props = ctx.node.properties as Record<string, unknown> | undefined;
  const provider = String(props?.provider ?? '').trim().toLowerCase();
  const tech = String(props?.technology ?? '').trim().toLowerCase();
  const card = (k: AnemoneAccentKey, o?: Parameters<typeof elevatedCard>[2]) => elevatedCard(ctx.theme, k, o);
  const acc = (k: AnemoneAccentKey) => accentOf(ctx.theme, k);

  if (notation === 'sketch') {
    const ink = dark ? '#f3f0e8' : '#1e293b';
    const isSketchLabel = sym.includes('label') || (ctx.type ?? '').toLowerCase() === 'label';
    const fill = key.includes('decision') ? (dark ? '#3a2f17' : '#fef3c7')
      : key.includes('circle') ? (dark ? '#162e22' : '#dcfce7')
      : key.includes('cloud') ? (dark ? '#381b22' : '#ffe4e6')
      : key.includes('box') ? (dark ? '#2a1e3b' : '#f3e8ff')
      : isSketchLabel ? 'none' : (dark ? '#162a3a' : '#e0f2fe');
    return { fill, stroke: isSketchLabel ? 'none' : ink, strokeWidth: 2, textColor: ink,
      secondaryTextColor: dark ? '#a8a29e' : '#57534e', glyphStroke: ink, glyphFill: ink, accentPosition: 'none' };
  }
  if (/(note|annot|callout|comment)/.test(key)) {
    return card('amber', { fill: dark ? '#282012' : '#fffbeb', stroke: dark ? '#b47b19' : '#a16207', icon: 'note' });
  }
  if (notation === 'erd' || notation === 'uml-class') {
    return card(sym.includes('view') || sym.includes('interface') ? 'teal' : sym.includes('weak') || sym.includes('enum') ? 'amber' : 'indigo', { headerBand: true });
  }
  if (notation === 'bpmn') {
    if (sym.includes('start')) { const a = acc('emerald'); return card('emerald', { fill: a.head, stroke: a.ink, strokeWidth: 2 }); }
    if (sym.includes('end')) { const a = acc('coral'); return card('coral', { fill: a.head, stroke: a.ink, strokeWidth: 3 }); }
    if (sym.includes('intermediate') || sym.includes('gateway')) {
      const a = acc('amber');
      return card('amber', { fill: sym.includes('gateway') ? a.soft : a.head, stroke: a.ink, strokeWidth: 1.7 });
    }
    return card(sym.includes('data') ? 'amber' : 'indigo', { icon: sym.includes('data') ? 'doc' : 'checklist' });
  }
  if (notation === 'flowchart') {
    if (sym.includes('terminal')) {
      const k: AnemoneAccentKey = /(end|stop|done|exit|cancel|fail|reject|error)/.test((ctx.node.label ?? '').toLowerCase()) ? 'coral' : 'emerald';
      const a = acc(k);
      return card(k, { fill: a.head, stroke: a.border, strokeWidth: 1.5 });
    }
    if (sym.includes('decision')) { const a = acc('amber'); return card('amber', { fill: a.soft, stroke: a.ink, strokeWidth: 1.5 }); }
    return card(sym.includes('document') || sym.includes('io') ? 'sky' : 'indigo', { icon: sym.includes('document') ? 'doc' : undefined });
  }
  if (notation === 'block') {
    if (sym.includes('diamond') || sym.includes('cylinder')) return card('amber');
    if (/(pill|circle|oval)/.test(sym)) return card('indigo');
    return card('slate', { stroke: dark ? '#64748b' : '#708095' });
  }
  if (/(external|thirdparty)/.test(key)) {
    return card('slate', { fill: dark ? '#121928' : '#f8fafc', stroke: dark ? '#64748b' : '#708095', strokeDasharray: '5 4', icon: 'cloud' });
  }
  if (/(person|actor|user|client)/.test(key)) {
    return card('coral', { stroke: acc('coral').ink, icon: 'user' });
  }
  const provKey = resolveProviderAccent0220(provider, `${key} ${(ctx.node.label ?? '').toLowerCase()} ${tech}`);
  if (/(aiml-embedding|neural-net)/.test(key)) return card(provKey ?? 'violet', { topCap: true, icon: 'neural-net' });
  if (/(aiml-prompt|chat-bubble)/.test(key)) return card(provKey ?? 'violet', { topCap: true, icon: 'chat-bubble' });
  if (/(aiml-gpu|infra-compute|\bchip\b)/.test(key)) return card(provKey ?? 'amber', { topCap: true, icon: 'chip' });
  if (/(aiml-tool|\bgear\b)/.test(key)) return card(provKey ?? 'slate', { topCap: true, icon: 'gear' });
  if (/(data-transform|\bfunnel\b)/.test(key)) return card(provKey ?? 'amber', { topCap: true, icon: 'funnel' });
  if (/(data-warehouse|\bwarehouse\b)/.test(key)) return card(provKey ?? 'emerald', { topCap: true, icon: 'warehouse' });
  if (/(data-lake|\blake\b)/.test(key)) return card(provKey ?? 'teal', { topCap: true, icon: 'lake' });
  if (/(data-stream|data-cdc|\bwave\b)/.test(key)) return card(provKey ?? 'sky', { topCap: true, icon: 'wave' });
  if (/(data-dashboard|infra-monitoring|\bdashboard\b)/.test(key)) return card(provKey ?? 'sky', { topCap: true, icon: 'dashboard' });
  if (/(aiml-vector-store|infra-container|\bcube\b)/.test(key)) return card(provKey ?? 'indigo', { topCap: true, icon: 'cube' });
  if (/(aiml-model|aiml-llm|infra-ml|\bbrain\b)/.test(key)) return card(provKey ?? 'indigo', { topCap: true, icon: 'brain' });
  if (/(aiml-guardrail|data-quality|infra-waf|infra-iam|\bshield\b)/.test(key)) return card(provKey ?? 'emerald', { topCap: true, icon: 'shield' });
  if (/(database|store|storage|cache|bucket|\bdb\b|dataset|vector|memory)/.test(key)) {
    return card('amber', { stroke: acc(provider === 'aws' ? 'aws' : 'amber').border, topCap: true, icon: 'database' });
  }
  if (/(queue|broker|event|stream|topic|kafka|pubsub|bus|agent)/.test(key)) {
    return card('violet', { topCap: true, icon: sym.includes('agent') ? 'bot' : 'queue' });
  }
  if (/(gateway|balancer|cdn|firewall|ingress|dns|proxy|router|network|guardrail|quality)/.test(key)) {
    const sec = /(firewall|guardrail|quality)/.test(key);
    return card(sec ? 'emerald' : 'sky', { topCap: true, icon: sec ? 'shield' : 'gateway' });
  }
  if (/(system|llm|model|cluster|k8s|kube|orchestrator|class)/.test(key)) {
    return card(provKey ?? 'indigo', { topCap: true, icon: /(llm|model)/.test(key) ? 'sparkle' : 'layers' });
  }
  if (/(function|lambda|tool|type)/.test(key)) {
    return card(sym.includes('type') ? 'violet' : 'teal', { topCap: true, icon: sym.includes('type') ? 'code' : 'bolt' });
  }
  if (provKey) return card(provKey, { topCap: true, icon: 'server' });
  if (/(start|begin|input|source|ingest|trigger)/.test(key)) return card('emerald', { topCap: true });
  if (/(end|stop|error|reject|alert|fail|terminate)/.test(key)) return card('coral', { topCap: true });
  return card('teal', { topCap: true, icon: notation === 'code' ? 'code' : 'server' });
}

export const ANEMONE_MODEL_0214: ParrotfishModel = Object.freeze<ParrotfishModel>({
  name: 'anemone',
  light: ANEMONE_LIGHT_PALETTE_0214,
  dark: ANEMONE_DARK_PALETTE_0214,
  resolvePalette: (ctx) => (ctx.notationId ?? '').toLowerCase() === 'sketch'
    ? (ctx.theme === 'dark' ? ANEMONE_SKETCH_DARK : ANEMONE_SKETCH_LIGHT)
    : (ctx.theme === 'dark' ? ANEMONE_DARK_PALETTE_0214 : ANEMONE_LIGHT_PALETTE_0214),
  resolveCanvasPattern: (ctx) => (ctx.notationId ?? '').toLowerCase() === 'sketch'
    ? { color: ctx.theme === 'dark' ? '#33302b' : '#d6cfc2', opacity: 0.6, pitch: 22 }
    : { color: ctx.theme === 'dark' ? '#263248' : '#cbd5e1', opacity: 0.48, pitch: 20 },
  resolveNode: resolveAnemoneV2Node,
  resolveEdge(ctx: ParrotfishEdgeContext) {
    const rel = (ctx.relationType ?? '').toLowerCase();
    const lbl = (ctx.edge.label ?? '').trim().toLowerCase();
    const dark = ctx.theme === 'dark';
    if ((ctx.notationId ?? '').toLowerCase() === 'uml-state' && rel === 'annotation') {
      return { stroke: dark ? '#64748b' : '#94a3b8', dash: '4 3' };
    }
    if ((ctx.notationId ?? '').toLowerCase() === 'sketch') {
      return {
        stroke: dark ? '#e7e2d8' : '#1e293b', strokeWidth: 1.9,
        labelColor: dark ? '#d6cfc2' : '#44403c', labelBackground: dark ? '#161513' : '#faf8f4',
        labelStroke: dark ? '#3a3630' : '#e7e0d2', labelRadius: 6, labelPadX: 5, labelPadY: 2,
      };
    }
    const edgeWith = (k: AnemoneAccentKey, dash?: string): ParrotfishEdgeStyle => {
      const a = accentOf(ctx.theme, k);
      return { stroke: a.ink, strokeWidth: 1.65, ...(dash ? { dash } : {}),
        labelColor: a.ink, labelBackground: a.soft, labelStroke: a.border, labelRadius: 6, labelPadX: 6, labelPadY: 2.5 };
    };
    if (/^(async|event|stream|stream-flow|streamflow)$/.test(rel)) return edgeWith('violet', '5 4');
    if (/^(data|data-flow|dataflow|reads|writes)$/.test(rel)) return edgeWith('amber');
    if (/^(error|fail|reject)$/.test(rel) || /^(no|fail|false|error|reject|blocked|declined)$/.test(lbl)) return edgeWith('coral', '4 3');
    if (/^(yes|pass|true|ok|approved|valid)$/.test(lbl)) return edgeWith('emerald');
    return {
      stroke: dark ? '#7c8da6' : '#64748b', strokeWidth: 1.65,
      labelColor: dark ? '#e2e8f0' : '#0f172a', labelBackground: dark ? '#192235' : '#ffffff',
      labelStroke: dark ? '#2a3750' : '#dde4ee', labelRadius: 6, labelPadX: 6, labelPadY: 2.5,
    };
  },
});

export const MONOCHROME_MODEL_0214: ParrotfishModel = Object.freeze({
  name: 'monochrome',
  light: MONO_LIGHT,
  dark: MONO_DARK,
});

const extraPresets = new Map<string, ParrotfishModel>();
export function registerParrotfishPreset0215(name: string, model: ParrotfishModel): void {
  extraPresets.set(name, model);
}

export interface ParrotfishSequenceTheme0215 {
  readonly background: string; readonly fill: string; readonly stroke: string;
  readonly text: string; readonly edge: string; readonly noteFill: string;
  readonly polished?: boolean;
  readonly participantHeaderFill?: string;
  readonly participantStroke?: string;
  readonly lifelineStroke?: string;
  readonly activationFill?: string;
  readonly activationStroke?: string;
  readonly fragmentFill?: string;
  readonly fragmentStroke?: string;
  readonly fragmentTabFill?: string;
  readonly groupFill?: string;
  readonly groupStroke?: string;
  readonly regionTints?: readonly string[];
  readonly regionBadgeFill?: string;
  readonly regionBadgeBorder?: string;
  readonly noteStroke?: string;
}

export function resolveParrotfishSequenceTheme0215(
  modelInput: ParrotfishModelInput,
  theme: 'light' | 'dark' = 'light',
): ParrotfishSequenceTheme0215 {
  const model = resolveParrotfishModel(modelInput);
  const dark = theme === 'dark';
  const dynPalette = model.resolvePalette?.({ notationId: 'uml-sequence', theme });
  const fallback = model.name === 'monochrome'
    ? (dark ? MONO_DARK : MONO_LIGHT)
    : (dark ? ANEMONE_DARK_PALETTE_0214 : ANEMONE_LIGHT_PALETTE_0214);
  const palette: ParrotfishPalette = { ...fallback, ...(dark ? model.dark : model.light), ...dynPalette };
  if (model.name === 'anemone') {
    return {
      background: palette.background,
      fill: palette.paper,
      stroke: '#64748b',
      text: palette.ink,
      edge: palette.edge,
      noteFill: dark ? '#282012' : '#fffbeb',
      polished: true,
      participantHeaderFill: dark ? '#1e254b' : '#eef2ff',
      participantStroke: '#6366f1',
      lifelineStroke: '#64748b',
      activationFill: dark ? '#102b42' : '#e0f2fe',
      activationStroke: dark ? '#38bdf8' : '#0284c7',
      fragmentFill: dark ? '#111827' : '#f1f5f9',
      fragmentStroke: '#64748b',
      fragmentTabFill: dark ? '#1e293b' : '#e2e8f0',
      groupFill: dark ? '#111827' : '#f1f5f9',
      groupStroke: dark ? '#64748b' : '#708095',
      regionTints: dark ? ['#111827', '#161b36'] : ['#f1f5f9', '#eef2ff'],
      regionBadgeFill: dark ? '#192235' : '#ffffff',
      regionBadgeBorder: dark ? '#64748b' : '#708095',
      noteStroke: dark ? '#b47b19' : '#a16207',
    };
  }
  const pStyle = model.resolveNode?.({
    id: '__p', notationId: 'uml-sequence', type: 'participant', symbolId: 'uml-participant',
    container: false, nestingDepth: 0, theme, node: { id: '__p', type: 'participant', label: '' },
  });
  const nStyle = model.resolveNode?.({
    id: '__n', notationId: 'uml-sequence', type: 'note', symbolId: 'note',
    container: false, nestingDepth: 0, theme, node: { id: '__n', type: 'note', label: '' },
  });
  const eStyle = model.resolveEdge?.({
    id: '__e', notationId: 'uml-sequence', relationType: 'sync',
    sourceId: 'a', targetId: 'b', theme, edge: { id: '__e', source: 'a', target: 'b' },
  });
  return {
    background: palette.background,
    fill: pStyle?.fill ?? palette.paper,
    stroke: pStyle?.stroke ?? palette.edge,
    text: pStyle?.textColor ?? palette.ink,
    edge: eStyle?.stroke ?? palette.edge,
    noteFill: nStyle?.fill ?? (dark ? '#282012' : '#fffbeb'),
    ...(model.name !== 'monochrome' ? {
      participantHeaderFill: pStyle?.fill ?? palette.paper,
      participantStroke: pStyle?.stroke ?? palette.edge,
      lifelineStroke: eStyle?.stroke ?? palette.edge,
      activationFill: pStyle?.fill ?? palette.paper,
      activationStroke: pStyle?.stroke ?? palette.edge,
      fragmentFill: palette.containerFill,
      fragmentStroke: palette.containerStroke,
      fragmentTabFill: pStyle?.fill ?? palette.containerNestedFill,
      groupFill: palette.containerFill,
      groupStroke: palette.containerStroke,
      regionTints: [palette.containerFill, palette.containerNestedFill],
      regionBadgeFill: pStyle?.fill ?? palette.paper,
      regionBadgeBorder: palette.containerStroke,
      noteStroke: nStyle?.stroke ?? pStyle?.stroke ?? palette.edge,
    } : {}),
  };
}

export function resolveParrotfishModel(input: ParrotfishModelInput): ParrotfishModel {
  if (typeof input === 'string') {
    if (input === 'anemone' || input === 'ane') return ANEMONE_MODEL_0214;
    if (input === 'monochrome') return MONOCHROME_MODEL_0214;
    const reg = extraPresets.get(input);
    if (reg) return reg;
    return ANEMONE_MODEL_0214;
  }
  if (!input.extends) return input;
  const base = resolveParrotfishModel(input.extends);
  return {
    name: input.name,
    light: { ...base.light, ...input.light },
    dark: { ...base.dark, ...input.dark },
    resolvePalette: (ctx) => ({
      ...base.resolvePalette?.(ctx),
      ...(ctx.theme === 'dark' ? input.dark : input.light),
      ...input.resolvePalette?.(ctx),
    }),
    resolveCanvasPattern: input.resolveCanvasPattern ?? base.resolveCanvasPattern,
    nodes: { ...base.nodes, ...input.nodes },
    edges: { ...base.edges, ...input.edges },
    symbols: { ...base.symbols, ...input.symbols },
    resolveNode: (ctx) => ({ ...base.resolveNode?.(ctx), ...input.resolveNode?.(ctx) }),
    resolveEdge: (ctx) => ({ ...base.resolveEdge?.(ctx), ...input.resolveEdge?.(ctx) }),
  };
}

function nodeNestingDepth(
  node: GraphNode,
  byId: ReadonlyMap<string, GraphNode>,
  parentById?: ReadonlyMap<string, string | undefined>,
): number {
  let depth = 0;
  let cur: string | undefined = node.parent ?? parentById?.get(node.id);
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    depth += 1;
    cur = byId.get(cur)?.parent ?? parentById?.get(cur);
  }
  return depth;
}

const rRectPath = (w: number, h: number, r: number): string => {
  const c = Math.min(r, w / 2, h / 2);
  return `M${c} 0 H${w - c} Q${w} 0 ${w} ${c} V${h - c} Q${w} ${h} ${w - c} ${h} H${c} Q0 ${h} 0 ${h - c} V${c} Q0 0 ${c} 0 Z`;
};

const topBandPath = (w: number, h: number, r: number): string => {
  const c = Math.min(r, w / 2, h);
  return `M${c} 0 H${w - c} Q${w} 0 ${w} ${c} V${h} H0 V${c} Q0 0 ${c} 0 Z`;
};

const overlaps = (a: SceneBounds028, b: SceneBounds028, p = 2): boolean =>
  a.x - p < b.x + b.width && a.x + a.width + p > b.x && a.y - p < b.y + b.height && a.y + a.height + p > b.y;

function fittedOutlineBox0220(
  part: ScenePartRecord028,
  rn: PreparedSpatialScene028['resolved']['nodes'][number] | undefined,
): SceneBounds028 {
  if (part.geometry.kind === 'stencil-path' && rn && !rn.classifier) {
    const shape = sceneNodeShape029(rn);
    const vb = shape?.viewBox.trim().split(/[\s,]+/).map(Number);
    if (vb && vb.length === 4 && vb.every(Number.isFinite) && vb[2]! > 0 && vb[3]! > 0) {
      const t = part.geometry.transform;
      return {
        x: t.x + vb[0]! * t.scale,
        y: t.y + vb[1]! * t.scale,
        width: vb[2]! * t.scale,
        height: vb[3]! * t.scale,
      };
    }
  }
  return part.bounds;
}

function appendGlyphPaths0220(
  styledParts: ScenePartRecord028[],
  idPrefix: string,
  owner: ScenePartRecord028['owner'],
  bounds: SceneBounds028,
  glyph: ParrotfishSymbolGlyph,
  ns: ParrotfishNodeStyle,
  fallbackInk: string,
  strokeWidth: number,
  presentationOnly: boolean,
  mkDeco: (
    id: string, owner: ScenePartRecord028['owner'], bounds: SceneBounds028, d: string,
    fill: string, name: string, stroke?: string, strokeWidth?: number, scaleX?: number, scaleY?: number, presentationOnly?: boolean,
  ) => ScenePartRecord028,
): void {
  const [, , gw, gh] = glyph.viewBox.split(/\s+/).map(Number);
  const sx = bounds.width / (gw || 24);
  const sy = bounds.height / (gh || 24);
  const isDuotone = glyph.paths.some((p) => p.filled) && glyph.paths.some((p) => !p.filled);
  glyph.paths.forEach((p, idx) => {
    const pFill = p.filled
      ? (isDuotone ? (ns.iconBadgeBorder ?? ns.accentColor ?? ns.glyphFill ?? ns.stroke ?? fallbackInk) : (ns.glyphFill ?? ns.stroke ?? fallbackInk))
      : 'none';
    const pStroke = isDuotone && p.filled ? 'none' : (ns.glyphStroke ?? ns.stroke ?? fallbackInk);
    const pStrokeWidth = isDuotone && p.filled ? 0 : strokeWidth;
    styledParts.push(mkDeco(
      `${idPrefix}:${idx + 1}`, owner, bounds, p.d,
      pFill, glyph.name, pStroke, pStrokeWidth, sx, sy, presentationOnly,
    ));
  });
}

export function applyParrotfishToScene0214(
  scene: PreparedSpatialScene028,
  modelInput: ParrotfishModelInput = 'anemone',
  theme: 'light' | 'dark' = 'light',
): PreparedSpatialScene028 {
  const model = resolveParrotfishModel(modelInput);
  const fallbackPalette = model.name === 'monochrome'
    ? (theme === 'dark' ? MONO_DARK : MONO_LIGHT)
    : (theme === 'dark' ? ANEMONE_DARK_PALETTE_0214 : ANEMONE_LIGHT_PALETTE_0214);
  const palette: ParrotfishPalette = {
    ...fallbackPalette,
    ...(theme === 'dark' ? model.dark : model.light),
    ...model.resolvePalette?.({ notationId: scene.notationId, theme }),
  };
  const canvasPattern = model.resolveCanvasPattern?.({ notationId: scene.notationId, theme });

  const placedById = new Map(scene.nodes.map((n) => [n.node.id, n] as const));
  const rawNodeById = new Map(scene.nodes.map((n) => [n.node.id, n.node] as const));
  const resolvedNodeById = new Map(scene.resolved.nodes.map((n) => [n.id, n] as const));
  const resolvedParentById = new Map(scene.resolved.nodes.map((n) => [n.id, n.parentId] as const));
  const resolvedEdgeById = new Map(scene.resolved.edges.map((e) => [e.id, e] as const));
  const semanticEdgeById = new Map(scene.semantic.edges.map((e) => [e.id, e] as const));

  const nodeTextBoxes = new Map<string, SceneBounds028[]>();
  const nodeTextStrings = new Map<string, string[]>();
  const nodeMarkerBoxes = new Map<string, SceneBounds028[]>();
  const nodeOutlineFitBoxes = new Map<string, SceneBounds028>();
  const nodeFirstDividerY = new Map<string, number>();
  for (const part of scene.parts) {
    if (part.owner.kind !== 'node') continue;
    if (part.geometry.kind === 'text') {
      const list = nodeTextBoxes.get(part.owner.id) ?? [];
      list.push(part.bounds);
      nodeTextBoxes.set(part.owner.id, list);
      const texts = nodeTextStrings.get(part.owner.id) ?? [];
      texts.push(part.geometry.text);
      nodeTextStrings.set(part.owner.id, texts);
    } else if (part.role === 'symbol-marker') {
      const list = nodeMarkerBoxes.get(part.owner.id) ?? [];
      list.push(part.bounds);
      nodeMarkerBoxes.set(part.owner.id, list);
    } else if (part.role === 'outline' && part.geometry.kind === 'stencil-path') {
      nodeOutlineFitBoxes.set(part.owner.id, fittedOutlineBox0220(part, resolvedNodeById.get(part.owner.id)));
    } else if (part.geometry.kind === 'divider') {
      const prev = nodeFirstDividerY.get(part.owner.id);
      if (prev === undefined || part.geometry.y1 < prev) nodeFirstDividerY.set(part.owner.id, part.geometry.y1);
    }
  }

  const mkDeco = (
    id: string, owner: ScenePartRecord028['owner'], bounds: SceneBounds028, d: string,
    fill: string, name: string, stroke = 'none', strokeWidth = 0, scaleX = 1, scaleY = 1, presentationOnly = true,
  ): ScenePartRecord028 => ({
    id, owner, role: 'glyph', bounds, presentationOnly,
    geometry: { kind: 'decoration-path', d, fill, stroke, strokeWidth, name, transform: { x: bounds.x, y: bounds.y, scaleX, scaleY } },
  });
  const explicitSymbolOf = (id: string, symId?: string, type?: string) =>
    model.symbols?.[id] ?? (symId ? model.symbols?.[symId] : undefined) ?? (type ? model.symbols?.[type] : undefined);

  const nodeStyleMap = new Map<string, ParrotfishNodeStyle>();
  for (const rn of scene.resolved.nodes) {
    const raw = rawNodeById.get(rn.id);
    if (!raw) continue;
    const dyn = model.resolveNode?.({
      id: rn.id, notationId: scene.notationId, type: raw.type, symbolId: rn.symbolId,
      container: Boolean(rn.container), nestingDepth: nodeNestingDepth(raw, rawNodeById, resolvedParentById), theme, node: raw,
    });
    const byId = model.nodes?.[rn.id];
    const glyphOverride = explicitSymbolOf(rn.id, rn.symbolId, raw.type);
    const rawMeta = (raw.properties as { coralStyle0214?: {
      fill?: string; stroke?: string; accentColor?: string; strokeColor?: string; fillColor?: string;
      lineStyle?: 'solid' | 'dashed' | 'dotted'; strokeWeight?: 'regular' | 'thick';
    } & Partial<ParrotfishNodeStyle> } | undefined)?.coralStyle0214;
    const metaStyle: ParrotfishNodeStyle | undefined = rawMeta ? {
      ...rawMeta,
      ...(rawMeta.fillColor ? { fill: rawMeta.fillColor } : {}),
      ...(rawMeta.strokeColor ? { stroke: rawMeta.strokeColor, accentColor: rawMeta.accentColor ?? rawMeta.strokeColor } : {}),
      ...(rawMeta.lineStyle === 'dashed' ? { strokeDasharray: '6 4' }
        : rawMeta.lineStyle === 'dotted' ? { strokeDasharray: '2 3' }
        : rawMeta.lineStyle === 'solid' ? { strokeDasharray: '' } : {}),
      ...(rawMeta.strokeWeight === 'thick' ? { strokeWidth: 2.5 } : {}),
    } : undefined;
    nodeStyleMap.set(rn.id, {
      ...(rn.symbolId ? model.nodes?.[rn.symbolId] : undefined),
      ...(raw.type ? model.nodes?.[raw.type] : undefined),
      ...dyn, ...byId, ...metaStyle,
      ...(glyphOverride && !byId?.symbolGlyph ? { symbolGlyph: glyphOverride } : {}),
    });
  }

  const edgeStyleMap = new Map<string, ParrotfishEdgeStyle>();
  for (const re of scene.resolved.edges) {
    const relationType = semanticEdgeById.get(re.id)?.type;
    const raw: GraphEdge = {
      id: re.id, source: re.sourceId, target: re.targetId,
      ...(relationType ? { type: relationType } : {}), ...(re.label ? { label: re.label } : {}),
    };
    const dyn = model.resolveEdge?.({
      id: re.id, notationId: scene.notationId, relationType, sourceId: re.sourceId, targetId: re.targetId, theme, edge: raw,
    });
    edgeStyleMap.set(re.id, { ...(relationType ? model.edges?.[relationType] : undefined), ...dyn, ...model.edges?.[re.id] });
  }

  const overriddenGlyphNodes = new Set<string>();
  const addedAccents = new Set<string>();
  const addedHeaderBands = new Set<string>();
  const seenFirstDivider = new Set<string>();
  const addedNativeGlyphBadges = new Set<string>();
  const injectedBadgeBoxes = new Map<string, SceneBounds028>();
  const addedProviderPills = new Set<string>();
  const compartmentRowCounts = new Map<string, number>();
  const styledParts: ScenePartRecord028[] = [];
  let usesElevation = false;

  for (const part of scene.parts) {
    if (part.owner.kind === 'edge') {
      const es = edgeStyleMap.get(part.owner.id);
      const re = resolvedEdgeById.get(part.owner.id);
      const edgeStroke = es?.stroke ?? palette.edge;
      const markerStroke = es?.markerColor ?? edgeStroke;
      if (part.geometry.kind === 'route') {
        styledParts.push({
          ...part,
          geometry: {
            ...part.geometry,
            stroke: edgeStroke,
            strokeWidth: es?.strokeWidth ?? part.geometry.strokeWidth,
            ...(es?.dash !== undefined ? { dash: es.dash || undefined } : {}),
            ...(re?.source.marker ? { markerStart: markerId(re.source.marker, markerStroke) } : {}),
            ...(re?.target.marker ? { markerEnd: markerId(re.target.marker, markerStroke) } : {}),
          },
        });
      } else if (part.geometry.kind === 'marker') {
        styledParts.push({ ...part, geometry: { ...part.geometry, stroke: markerStroke } });
      } else if (part.geometry.kind === 'text') {
        if (part.role === 'endpoint-label') {
          styledParts.push({
            ...part,
            geometry: { ...part.geometry, fill: palette.softInk, background: palette.background, backgroundRadius: 3, backgroundPadX: 2, backgroundPadY: 0.5 },
          });
        } else {
          const bgRadius = es?.labelRadius ?? palette.edgeLabelRadius;
          const bgStroke = es?.labelStroke ?? palette.edgeLabelStroke;
          styledParts.push({
            ...part,
            geometry: {
              ...part.geometry,
              fill: es?.labelColor ?? palette.ink,
              background: es?.labelBackground ?? part.geometry.background ?? palette.edgeLabelBackground,
              ...(bgStroke ? { backgroundStroke: bgStroke } : {}),
              ...(bgRadius ? { backgroundRadius: bgRadius } : {}),
              ...(es?.labelPadX !== undefined ? { backgroundPadX: es.labelPadX } : {}),
              ...(es?.labelPadY !== undefined ? { backgroundPadY: es.labelPadY } : {}),
            },
          });
        }
      } else {
        styledParts.push(part);
      }
      continue;
    }

    const rn = resolvedNodeById.get(part.owner.id);
    const placed = placedById.get(part.owner.id);
    const ns = nodeStyleMap.get(part.owner.id);
    const isContainer = Boolean(rn?.container);

    if (part.geometry.kind === 'stencil-path') {
      const isFilledInner = part.role === 'inner-outline' && part.geometry.fill !== 'none';
      const fill = isContainer
        ? (ns?.fill ?? (placed && nodeNestingDepth(placed.node, rawNodeById, resolvedParentById) > 0 ? palette.containerNestedFill : palette.containerFill))
        : isFilledInner
          ? (ns?.glyphFill ?? ns?.stroke ?? palette.ink)
          : (part.geometry.fill === 'none' ? 'none' : (ns?.fill ?? palette.paper));
      const stroke = isContainer
        ? (ns?.stroke ?? palette.containerStroke)
        : (isFilledInner && part.geometry.stroke === 'none' ? 'none' : (ns?.stroke ?? palette.ink));
      const rawDash = isContainer
        ? (ns?.strokeDasharray !== undefined ? ns.strokeDasharray
          : (palette.containerDasharray !== undefined ? palette.containerDasharray : part.geometry.strokeDasharray))
        : (ns?.strokeDasharray !== undefined ? ns.strokeDasharray : part.geometry.strokeDasharray);
      const strokeDasharray = rawDash ? rawDash : undefined;
      const strokeWidth = ns?.strokeWidth !== undefined ? ns.strokeWidth / part.geometry.transform.scale : part.geometry.strokeWidth;
      const filterId = !isContainer && part.role === 'outline' && fill !== 'none' ? ns?.filterId : undefined;
      if (filterId) usesElevation = true;
      const clipartCard = model.name === 'anemone' && !isContainer && part.role === 'outline'
        && Boolean(rn && ANEMONE_CARD_CLIPART_SHAPES_0221.has(rn.shapeId) && !rn.artwork029 && !rn.classifier);
      const fitBox0221 = nodeOutlineFitBoxes.get(part.owner.id) ?? part.bounds;
      const { strokeDasharray: _omitDash, ...restGeom } = part.geometry;
      void _omitDash;
      styledParts.push({
        ...part,
        ...(clipartCard ? { bounds: fitBox0221 } : {}),
        geometry: {
          ...restGeom,
          fill,
          stroke,
          ...(clipartCard ? {
            d: rRectPath(fitBox0221.width, fitBox0221.height, Math.min(10, fitBox0221.width * 0.14, fitBox0221.height * 0.14)),
            transform: { x: fitBox0221.x, y: fitBox0221.y, scale: 1 },
            strokeWidth: ns?.strokeWidth ?? 1.35,
          } : { strokeWidth }),
          ...(strokeDasharray ? { strokeDasharray } : {}),
          ...(filterId ? { filterId } : {}),
        },
      });

      const firstDivY = nodeFirstDividerY.get(part.owner.id);
      if (!isContainer && part.role === 'outline' && firstDivY !== undefined && ns?.headerBandFill && !addedHeaderBands.has(part.owner.id)) {
        addedHeaderBands.add(part.owner.id);
        const bw = Math.max(0, part.bounds.width - 1.5);
        const bh = Math.max(0, firstDivY - part.bounds.y - 0.75);
        if (bw > 4 && bh > 4) {
          const cornerR = typeof rn?.shapeParameters?.cornerRadius === 'number' ? rn.shapeParameters.cornerRadius : 4;
          styledParts.push(mkDeco(`${part.owner.id}:anemone-header-band`, part.owner,
            { x: part.bounds.x + 0.75, y: part.bounds.y + 0.75, width: bw, height: bh },
            topBandPath(bw, bh, cornerR), ns.headerBandFill, 'Header band'));
        }
      }

      if (!isContainer && part.role === 'outline' && !addedAccents.has(part.owner.id)
        && isAnemoneCardShape(rn, model.name === 'anemone') && firstDivY === undefined
        && ns?.accentColor && ns.accentPosition && ns.accentPosition !== 'none' && placed) {
        addedAccents.add(part.owner.id);
        const { x: ax, y: ay, width: aw, height: ah } = clipartCard ? fitBox0221 : part.bounds;
        const t = ns.accentThickness ?? 2.6;
        const inset = Math.min(8, Math.max(4, Math.min(aw, ah) * 0.1));
        const isTop = ns.accentPosition === 'top';
        const w = isTop ? Math.max(0, aw - inset * 2) : t;
        const h = isTop ? t : Math.max(0, ah - inset * 2);
        styledParts.push(mkDeco(`${part.owner.id}:parrotfish-accent`, part.owner,
          { x: isTop ? ax + inset : ax + 1, y: isTop ? ay + 0.75 : ay + inset, width: w, height: h },
          rRectPath(w, h, Math.min(1.5, t / 2)), ns.accentColor, 'Accent'));
      }

      const badgeShape = rn?.shapeId;
      if (!isContainer && part.role === 'outline' && ns?.symbolGlyph && !rn?.glyph && !rn?.artwork029 && !rn?.classifier
        && (isAnemoneCardShape(rn, model.name === 'anemone') || badgeShape === 'stadium' || badgeShape === 'cylinder' || badgeShape === 'note')
        && firstDivY === undefined && !overriddenGlyphNodes.has(part.owner.id) && placed) {
        const fitBox = nodeOutlineFitBoxes.get(part.owner.id) ?? part.bounds;
        const boxes = nodeTextBoxes.get(part.owner.id) ?? [];
        const markers = nodeMarkerBoxes.get(part.owner.id) ?? [];
        const compactWideClipartCard = clipartCard && fitBox.width >= 60 && fitBox.height < 44;
        const compactClipartCard = clipartCard && fitBox.width < 96 && fitBox.height >= 44 && !compactWideClipartCard;
        const badgeSize = compactWideClipartCard
          ? Math.min(18, Math.max(14, Math.floor(fitBox.height - 10)))
          : compactClipartCard
            ? Math.min(20, Math.max(16, Math.round(fitBox.height * 0.36)))
            : Math.min(20, Math.max(16, fitBox.height * 0.34));
        const insetX = badgeShape === 'stadium' ? Math.max(10, Math.round(fitBox.height * 0.25)) : compactWideClipartCard ? 6 : 8;
        const topAccentClearY = ns.accentPosition === 'top' ? 0.75 + (ns.accentThickness ?? 2.6) + 4 : 0;
        const insetY = compactWideClipartCard
          ? Math.max(4, (fitBox.height - badgeSize) / 2)
          : compactClipartCard
            ? Math.max(7, topAccentClearY)
            : badgeShape === 'cylinder'
              ? Math.ceil(fitBox.height * 0.40)
              : badgeShape === 'stadium' && fitBox.height < 52
                ? Math.max(6, (fitBox.height - badgeSize) / 2)
                : Math.max(ns.accentPosition === 'top' ? 9 : 8, topAccentClearY);
        const bottomInset = badgeShape === 'cylinder' ? Math.max(6, fitBox.height * 0.15) : compactWideClipartCard ? 3 : 6;
        const candidate: SceneBounds028 = {
          x: compactClipartCard ? fitBox.x + (fitBox.width - badgeSize) / 2 : fitBox.x + insetX,
          y: fitBox.y + insetY,
          width: badgeSize,
          height: badgeSize,
        };
        const clearNoteCorner = badgeShape !== 'note' || candidate.y >= fitBox.y + fitBox.height * 0.25
          || candidate.x + badgeSize <= fitBox.x + fitBox.width * 0.8 - 2;
        const fitsContour = candidate.x >= fitBox.x + (compactClipartCard ? 4 : insetX) - 1e-6
          && candidate.x + badgeSize <= fitBox.x + fitBox.width - (compactClipartCard ? 4 : insetX) + 1e-6
          && candidate.y >= fitBox.y + insetY - 1e-6
          && candidate.y + badgeSize <= fitBox.y + fitBox.height - bottomInset + 1e-6
          && clearNoteCorner;
        const clear = fitsContour
          && !boxes.some((b) => overlaps(candidate, b, 4))
          && !markers.some((m) => overlaps(candidate, m, 2));
        if (clear) {
          overriddenGlyphNodes.add(part.owner.id);
          injectedBadgeBoxes.set(part.owner.id, candidate);
          const pad = ns.iconBadgeFill ? 3.5 : 0;
          const iconSize = Math.max(10, badgeSize - pad * 2);
          if (ns.iconBadgeFill) {
            styledParts.push(mkDeco(`${part.owner.id}:anemone-icon-badge`, part.owner, candidate,
              rRectPath(badgeSize, badgeSize, 5.5), ns.iconBadgeFill, 'Icon badge',
              ns.iconBadgeBorder ?? 'none', ns.iconBadgeBorder ? 0.75 : 0));
          }
          const ib = { x: candidate.x + pad, y: candidate.y + pad, width: iconSize, height: iconSize };
          appendGlyphPaths0220(styledParts, `${part.owner.id}:parrotfish-glyph`, part.owner, ib,
            ns.symbolGlyph, ns, palette.ink, 1.75, true, mkDeco);
        }
      }
      continue;
    }

    if (part.geometry.kind === 'decoration-path') {
      if (part.role === 'glyph' && ns?.symbolGlyph && explicitSymbolOf(part.owner.id, rn?.symbolId, placed?.node.type)) {
        if (!overriddenGlyphNodes.has(part.owner.id)) {
          overriddenGlyphNodes.add(part.owner.id);
          appendGlyphPaths0220(styledParts, `${part.owner.id}:glyph`, part.owner, part.bounds,
            ns.symbolGlyph, ns, palette.ink, 1.5, false, mkDeco);
        }
        continue;
      }
      if (part.role === 'glyph' && ns?.iconBadgeFill && !addedNativeGlyphBadges.has(part.owner.id) && part.bounds.width > 0 && part.bounds.height > 0) {
        addedNativeGlyphBadges.add(part.owner.id);
        const boxes = nodeTextBoxes.get(part.owner.id) ?? [];
        const fitBox = nodeOutlineFitBoxes.get(part.owner.id);
        const topAccentBottom = ns.accentPosition === 'top' && fitBox
          ? fitBox.y + 0.75 + (ns.accentThickness ?? 2.6)
          : Number.NEGATIVE_INFINITY;
        const padded: SceneBounds028 = {
          x: part.bounds.x - 3,
          y: part.bounds.y - 3,
          width: part.bounds.width + 6,
          height: part.bounds.height + 6,
        };
        const snug: SceneBounds028 = {
          x: part.bounds.x - 1,
          y: part.bounds.y - 1,
          width: part.bounds.width + 2,
          height: part.bounds.height + 2,
        };
        const chosen = !boxes.some((b) => overlaps(padded, b, 4)) && padded.y >= topAccentBottom + 4
          ? padded
          : !boxes.some((b) => overlaps(snug, b, 4)) && snug.y >= topAccentBottom + 3.5
            ? snug
            : undefined;
        if (chosen) {
          styledParts.push(mkDeco(`${part.owner.id}:anemone-native-glyph-badge`, part.owner,
            chosen,
            rRectPath(chosen.width, chosen.height, chosen === padded ? 5 : 4), ns.iconBadgeFill, 'Glyph badge',
            ns.iconBadgeBorder ?? 'none', ns.iconBadgeBorder ? 0.75 : 0));
        }
      }
      const gStroke = ns?.glyphStroke ?? ns?.stroke ?? palette.ink;
      const gFill = part.geometry.fill === 'none' ? 'none' : (ns?.glyphFill ?? gStroke);
      styledParts.push({ ...part, geometry: { ...part.geometry, fill: gFill, stroke: gStroke } });
      continue;
    }

    if (part.geometry.kind === 'divider') {
      const isFirst = !seenFirstDivider.has(part.owner.id);
      seenFirstDivider.add(part.owner.id);
      styledParts.push({
        ...part,
        geometry: {
          ...part.geometry,
          stroke: isFirst ? (ns?.headerBandBorder ?? ns?.stroke ?? palette.containerStroke) : (palette.dividerColor ?? ns?.stroke ?? palette.containerStroke),
        },
      });
      continue;
    }

    if (part.geometry.kind === 'artwork') {
      styledParts.push({ ...part, geometry: { ...part.geometry, ...(part.geometry.tint ? { tint: ns?.glyphStroke ?? ns?.stroke ?? palette.ink } : {}) } });
      continue;
    }

    if (part.geometry.kind === 'text') {
      const hasCardMeta = Boolean(placed && (
        (typeof placed.node.properties?.technology === 'string' && placed.node.properties.technology.length > 0)
        || (typeof placed.node.description === 'string' && placed.node.description.length > 0)
      ));
      const trimmed = part.geometry.text.trim();
      const isTechLine = hasCardMeta && part.role === 'node-label' && !part.id.endsWith(':label:1')
        && trimmed.startsWith('[') && trimmed.endsWith(']');
      const isSecondary = part.role === 'classifier-stereotype'
        || (hasCardMeta && part.role === 'node-label' && !part.id.endsWith(':label:1'));

      if (isContainer) {
        const bg = palette.containerLabelBackground;
        styledParts.push({
          ...part,
          geometry: {
            ...part.geometry,
            fill: ns?.textColor ?? palette.containerLabelColor,
            ...(bg ? { background: bg, backgroundStroke: palette.containerLabelStroke ?? palette.containerStroke, backgroundRadius: 6, backgroundPadX: 8, backgroundPadY: 2.5 } : {}),
          },
        });
        continue;
      }
      if (model.name === 'anemone' && part.role === 'classifier-row'
        && (scene.notationId === 'erd' || scene.notationId === 'uml-class')) {
        const outline = nodeOutlineFitBoxes.get(part.owner.id);
        const compId = part.geometry.compartmentId ?? 'rows';
        const rowKey = `${part.owner.id}:${compId}`;
        const rowIdx = compartmentRowCounts.get(rowKey) ?? 0;
        compartmentRowCounts.set(rowKey, rowIdx + 1);
        const { fontFamily: rf, fontSize: rSize, fontWeight: rWeight, lineHeight: rLH } = part.geometry;
        const resolvedRF = resolveFont({ family: rf, size: rSize, weight: rWeight, lineHeight: rLH });
        const rMetrics = fontMetrics(resolvedRF.id, resolvedRF.weight);
        const rowH = Math.ceil(rSize * rLH);
        const rowTop = part.geometry.y - rMetrics.ascent * rSize - 2;
        if (outline && rowIdx % 2 === 1) {
          const zX = outline.x + 1.5;
          const zW = Math.max(0, outline.width - 3);
          const zY = Math.max(outline.y + 1.5, rowTop);
          const zH = Math.max(0, Math.min(outline.y + outline.height - 2, rowTop + rowH) - zY);
          if (zW > 4 && zH > 4) {
            styledParts.push(mkDeco(
              `${part.owner.id}:anemone-zebra:${compId}:${rowIdx}`,
              part.owner,
              { x: zX, y: zY, width: zW, height: zH },
              rRectPath(zW, zH, 1.5),
              theme === 'dark' ? '#1f2b42' : '#f8fafc',
              'Row tint',
            ));
          }
        }
        const rawText = part.geometry.text;
        const rowCompartmentId = part.geometry.compartmentId;
        let nameX = part.geometry.x;
        let bodyText = rawText;
        let typeText: string | undefined;
        const mkSubText = (
          id: string, text: string, x: number, y: number, w: number, h: number,
          fontSize: number, fontWeight: number, fill: string,
        ): ScenePartRecord028 => ({
          id,
          owner: part.owner,
          role: 'classifier-row',
          bounds: { x, y: y - rMetrics.ascent * fontSize, width: w, height: h },
          presentationOnly: true,
          geometry: {
            kind: 'text', id, ownerId: part.owner.id, role: 'classifier-row',
            ...(rowCompartmentId ? { compartmentId: rowCompartmentId } : {}),
            text, x, y,
            inkBounds: { x, y: y - rMetrics.ascent * fontSize, width: w, height: h },
            anchor: 'start', fontFamily: rf, fontSize, fontWeight, lineHeight: rLH, fill,
          },
        });

        if (scene.notationId === 'erd') {
          const keyMatch = /^((?:PK|FK|UK)(?:,(?:PK|FK|UK))*)\s+(.*)$/.exec(rawText);
          if (keyMatch) {
            const tags = keyMatch[1]!.split(',');
            const badgeFontSize = Math.max(8.5, rSize - 4);
            const bFont = resolveFont({ family: rf, size: badgeFontSize, weight: 700, lineHeight: 1.1 });
            const bMetrics = fontMetrics(bFont.id, bFont.weight);
            const bH = Math.ceil(badgeFontSize * 1.15) + 2;
            const bY = part.geometry.y - rMetrics.ascent * rSize + Math.max(0, (rSize - bH) / 2);
            const bBaseline = bY + (bH - (bMetrics.ascent + bMetrics.descent) * badgeFontSize) / 2 + bMetrics.ascent * badgeFontSize;
            const pillMetrics = tags.map((tag) => {
              const tw = measureText({ text: tag, fontSize: badgeFontSize, fontFamily: rf, fontWeight: 700, lineHeight: 1.1 }).width;
              return { tag, tw, pillW: tw + 6 };
            });
            const totalPillWidth = pillMetrics.reduce((sum, item, idx) => sum + item.pillW + (idx > 0 ? 4 : 0), 0);
            if (!outline || nameX + totalPillWidth <= outline.x + outline.width - 8) {
              bodyText = keyMatch[2]!;
              pillMetrics.forEach(({ tag, tw, pillW }, tagIdx) => {
                const ramp = accentOf(theme, tag === 'PK' ? 'amber' : tag === 'FK' ? 'sky' : 'teal');
                styledParts.push(mkDeco(
                  `${part.owner.id}:anemone-key-bg:${compId}:${rowIdx}:${tagIdx}`,
                  part.owner,
                  { x: nameX, y: bY, width: pillW, height: bH },
                  rRectPath(pillW, bH, 3),
                  ramp.badge,
                  `${tag} badge`,
                  ramp.border,
                  0.75,
                ));
                styledParts.push(mkSubText(
                  `${part.owner.id}:anemone-key:${compId}:${rowIdx}:${tagIdx}`,
                  tag, nameX + 3, bBaseline, tw, bH, badgeFontSize, 700, ramp.ink,
                ));
                nameX += pillW + 4;
              });
            }
          }
          const erdType = /^([^:]+):\s*(.+)$/.exec(bodyText);
          if (erdType) {
            bodyText = erdType[1]!.trimEnd();
            typeText = erdType[2]!.trim();
          }
        } else {
          const visMatch = /^([+\-#~])\s+(.*)$/.exec(rawText);
          if (visMatch) {
            const symChar = visMatch[1]!;
            bodyText = visMatch[2]!;
            const vColor = accentOf(theme, symChar === '+' ? 'emerald' : symChar === '-' ? 'coral' : symChar === '#' ? 'amber' : 'sky').ink;
            const vw = measureText({ text: symChar, fontSize: rSize, fontFamily: rf, fontWeight: 700, lineHeight: rLH }).width;
            styledParts.push(mkSubText(
              `${part.owner.id}:anemone-vis:${compId}:${rowIdx}`,
              symChar, nameX, part.geometry.y, vw, rowH, rSize, 700, vColor,
            ));
            nameX += vw + 5;
          }
          let parenDepth = 0;
          let angleDepth = 0;
          let bracketDepth = 0;
          let quote: "'" | '"' | undefined;
          let splitAt = -1;
          for (let i = 0; i < bodyText.length; i += 1) {
            const ch = bodyText[i];
            if (quote) {
              if (ch === '\\') { i += 1; continue; }
              if (ch === quote) quote = undefined;
              continue;
            }
            if (ch === '"' || ch === "'") quote = ch;
            else if (ch === '(') parenDepth += 1;
            else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
            else if (ch === '<') angleDepth += 1;
            else if (ch === '>') angleDepth = Math.max(0, angleDepth - 1);
            else if (ch === '[') bracketDepth += 1;
            else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
            else if (
              ch === ':' &&
              parenDepth === 0 &&
              angleDepth === 0 &&
              bracketDepth === 0 &&
              bodyText[i - 1] !== ':' &&
              bodyText[i + 1] !== ':'
            ) {
              splitAt = i;
              break;
            }
          }
          if (splitAt > 0) {
            const lhs = bodyText.slice(0, splitAt).trimEnd();
            const rhs = bodyText.slice(splitAt + 1).trim();
            if (lhs && rhs) {
              bodyText = lhs;
              typeText = rhs;
            }
          }
        }

        const nameW = measureText({ text: bodyText, fontSize: rSize, fontFamily: rf, fontWeight: rWeight, lineHeight: rLH }).width;
        const typeFontSize = Math.max(9.5, rSize - 1);
        const typeW = typeText
          ? measureText({ text: typeText, fontSize: typeFontSize, fontFamily: rf, fontWeight: 500, lineHeight: rLH }).width
          : 0;
        const rightEdge = outline ? outline.x + outline.width - 12 : nameX + nameW + 10 + typeW;
        const typeX = rightEdge - typeW;
        const canRightAlign = Boolean(typeText && outline && nameX + nameW + 10 <= typeX && typeX >= outline.x + 8);
        const finalText = canRightAlign ? bodyText : (typeText ? `${bodyText}: ${typeText}` : bodyText);
        styledParts.push({
          ...part,
          bounds: { ...part.bounds, x: nameX, width: canRightAlign ? nameW : measureText({ text: finalText, fontSize: rSize, fontFamily: rf, fontWeight: rWeight, lineHeight: rLH }).width },
          geometry: {
            ...part.geometry,
            text: finalText,
            x: nameX,
            fill: ns?.textColor ?? palette.ink,
          },
        });
        if (canRightAlign && typeText) {
          styledParts.push(mkSubText(
            `${part.owner.id}:anemone-type:${compId}:${rowIdx}`,
            typeText, typeX, part.geometry.y, typeW, rowH, typeFontSize, 500, ns?.secondaryTextColor ?? palette.softInk,
          ));
        }
        continue;
      }
      if (isTechLine && ns?.pillFill) {
        styledParts.push({
          ...part,
          geometry: {
            ...part.geometry,
            fill: ns.pillTextColor ?? ns.secondaryTextColor ?? palette.softInk,
            fontSize: Math.max(10.5, part.geometry.fontSize - 2), fontWeight: 500,
            background: ns.pillFill, ...(ns.pillBorder ? { backgroundStroke: ns.pillBorder } : {}),
            backgroundRadius: 4.5, backgroundPadX: 5, backgroundPadY: 1,
          },
        });
      } else {
        styledParts.push({
          ...part,
          geometry: {
            ...part.geometry,
            fill: isSecondary ? (ns?.secondaryTextColor ?? palette.softInk) : (ns?.textColor ?? palette.ink),
            ...(isSecondary && hasCardMeta && part.role === 'node-label' ? { fontSize: Math.max(11, part.geometry.fontSize - 1.5), fontWeight: 400 } : {}),
          },
        });
      }
      if (!addedProviderPills.has(part.owner.id)) {
        addedProviderPills.add(part.owner.id);
        const rawProv = String((placed?.node.properties as Record<string, unknown> | undefined)?.provider ?? '').trim().toLowerCase();
        const tag = resolveProviderTag0220(rawProv);
        const fitBox = nodeOutlineFitBoxes.get(part.owner.id);
        const existingTexts = nodeTextStrings.get(part.owner.id) ?? [];
        const alreadyTagged = tag ? existingTexts.some((t) => t.toLowerCase().includes(`[${tag.toLowerCase()}]`)) : false;
        const isCompactWideCard = model.name === 'anemone' && Boolean(rn && ANEMONE_CARD_CLIPART_SHAPES_0221.has(rn.shapeId))
          && Boolean(fitBox && fitBox.width >= 60 && fitBox.height < 44);
        const isCompactClipartCard = model.name === 'anemone' && Boolean(rn && ANEMONE_CARD_CLIPART_SHAPES_0221.has(rn.shapeId))
          && Boolean(fitBox && fitBox.width < 96 && fitBox.height >= 44);
        if (tag && !alreadyTagged && isAnemoneCardShape(rn, model.name === 'anemone')
          && nodeFirstDividerY.get(part.owner.id) === undefined && fitBox
          && ((fitBox.width >= 96 && fitBox.height >= 44) || (isCompactClipartCard && fitBox.width >= 40) || isCompactWideCard)
          && ns?.pillFill && ns.pillTextColor) {
          const fontSize = (isCompactClipartCard || isCompactWideCard) ? 8.5 : 9.5;
          const fontWeight = 600;
          const lineHeight = 1.2;
          const padX = (isCompactClipartCard || isCompactWideCard) ? 3.5 : 4;
          const padY = 1;
          const pillFontFamily = part.geometry.fontFamily;
          const measured = measureText({ text: tag, fontSize, fontFamily: pillFontFamily, fontWeight, lineHeight });
          const resolvedFont = resolveFont({ family: pillFontFamily, size: fontSize, weight: fontWeight, lineHeight });
          const metrics = fontMetrics(resolvedFont.id, resolvedFont.weight);
          const pillW = measured.width;
          const pillH = Math.ceil(fontSize * lineHeight);
          const topAccent = ns.accentPosition === 'top' ? (ns.accentThickness ?? 2.6) : 0;
          const badgeBox = injectedBadgeBoxes.get(part.owner.id);
          const rightMargin = (isCompactWideCard ? 6 : 8) + padX;
          const topMargin = topAccent + 6 + padY;
          const pillX = isCompactClipartCard
            ? fitBox.x + (fitBox.width - pillW) / 2
            : fitBox.x + fitBox.width - rightMargin - pillW;
          const pillY = isCompactWideCard
            ? fitBox.y + (fitBox.height - pillH) / 2
            : isCompactClipartCard && badgeBox
              ? badgeBox.y + badgeBox.height + 4 + padY
              : fitBox.y + topMargin;
          const pillBounds: SceneBounds028 = { x: pillX, y: pillY, width: pillW, height: pillH };
          const paddedBox: SceneBounds028 = { x: pillX - padX, y: pillY - padY, width: pillW + padX * 2, height: pillH + padY * 2 };
          const boxes = nodeTextBoxes.get(part.owner.id) ?? [];
          const markers = nodeMarkerBoxes.get(part.owner.id) ?? [];
          const sidePad = (isCompactClipartCard || isCompactWideCard) ? 3 : 6;
          const fitsInside = paddedBox.x >= fitBox.x + sidePad
            && paddedBox.y >= fitBox.y + (isCompactWideCard ? 2 : 4)
            && paddedBox.x + paddedBox.width <= fitBox.x + fitBox.width - sidePad
            && paddedBox.y + paddedBox.height <= fitBox.y + fitBox.height - (isCompactWideCard ? 2 : 3);
          const clear = fitsInside
            && !boxes.some((b) => overlaps(paddedBox, b, 3))
            && !markers.some((m) => overlaps(paddedBox, m, 2))
            && !(badgeBox && overlaps(paddedBox, badgeBox, (isCompactClipartCard || isCompactWideCard) ? 2 : 3));
          if (clear) {
            const textHeight = (metrics.ascent + metrics.descent) * fontSize;
            const baselineY = pillY + metrics.ascent * fontSize + Math.max(0, (pillH - textHeight) / 2);
            styledParts.push({
              id: `${part.owner.id}:anemone-provider-pill`,
              owner: part.owner,
              role: 'node-label',
              bounds: pillBounds,
              presentationOnly: true,
              geometry: {
                kind: 'text',
                id: `${part.owner.id}:anemone-provider-pill`,
                ownerId: part.owner.id,
                role: 'node-label',
                text: tag,
                x: pillX,
                y: baselineY,
                inkBounds: pillBounds,
                anchor: 'start',
                fontFamily: pillFontFamily,
                fontSize,
                fontWeight,
                lineHeight,
                fill: ns.pillTextColor,
                background: ns.pillFill,
                ...(ns.pillBorder ? { backgroundStroke: ns.pillBorder } : {}),
                backgroundRadius: 4,
                backgroundPadX: padX,
                backgroundPadY: padY,
              },
            });
          }
        }
      }
      continue;
    }

    styledParts.push(part);
  }

  const partIndex: Record<string, number> = {};
  const ownerPartIds: Record<string, string[]> = Object.create(null);
  styledParts.forEach((p, idx) => {
    partIndex[p.id] = idx;
    const key = `${p.owner.kind}:${p.owner.id}`;
    (ownerPartIds[key] ??= []).push(p.id);
  });

  return {
    ...scene,
    parts: styledParts, partIndex,
    ownerLookup: { ...scene.ownerLookup, partIds: ownerPartIds },
    renderStyle0214: model.name === 'anemone' ? 'anemone' : scene.renderStyle0214 ?? scene.style,
    background0214: palette.background,
    parrotfishModel0214: model.name,
    ...(canvasPattern ? { canvasPattern0216: canvasPattern } : {}),
    ...(usesElevation ? { elevationTheme0216: theme } : {}),
  };
}
