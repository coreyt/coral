import { computeElkLayout } from '../layout/engine.js';
import type { LayoutDirection } from '../layout/types.js';
import type { Settings } from './format.js';
import type { TextScene } from './types.js';

/** Resolve the arrowhead glyph for a terminal segment direction. */
export function terminalSegmentGlyph(dx: number, dy: number, glyph: Settings['glyph']): string {
  return dx > 0 ? glyph.right : dx < 0 ? glyph.left : dy < 0 ? glyph.up : glyph.down;
}

function preservesAuthoredHorizontalOrder(
  layoutNodes: readonly { id: string; absolutePosition: { x: number; y: number } }[],
  authoredPositions?: ReadonlyMap<string, { x: number; y: number }>,
): boolean {
  if (!authoredPositions || authoredPositions.size < 2) return true;
  const positioned = layoutNodes.filter((n) => authoredPositions.has(n.id));
  for (let i = 0; i < positioned.length; i += 1) {
    for (let j = i + 1; j < positioned.length; j += 1) {
      const a = positioned[i]!;
      const b = positioned[j]!;
      const authDx = authoredPositions.get(a.id)!.x - authoredPositions.get(b.id)!.x;
      if (authDx === 0) continue;
      const layoutDx = a.absolutePosition.x - b.absolutePosition.x;
      if (Math.sign(layoutDx) !== 0 && Math.sign(layoutDx) !== Math.sign(authDx)) return false;
    }
  }
  return true;
}

/** Try a single horizontal picture for compact comments. If a caption or
 * orthogonal section would overwrite another mark, use vertical bands. */
export async function compactLayout(
  scene: TextScene,
  cfg: Settings,
  direction?: LayoutDirection,
  authoredPositions?: ReadonlyMap<string, { x: number; y: number }>,
): Promise<TextScene> {
  if (cfg.profile !== 'comment' || cfg.density !== 'compact' ||
      (direction !== undefined && direction !== 'RIGHT' && direction !== 'LEFT') ||
      scene.bands.length < 2 ||
      scene.bands.some(b => b.frames.length) || scene.repeated.length || !scene.edges.length) return scene;
  const nodes = scene.bands.map(b => ({ id: b.id, width: Math.max(...b.rows.map(r => r.length)), height: b.rows.length }));
  // A horizontal layer needs at least the widest node and its label corridor.
  const gap = Math.max(3, ...scene.edges.map(e => e.label.length + e.marker.length + 3));
  if (gap + Math.max(...nodes.map(n => n.width)) > cfg.width) return scene;
  const runElk = (dir: LayoutDirection) => computeElkLayout({ id: 'text', nodes, edges: scene.edges,
    defaults: { algorithm: 'layered', direction: dir, edgeRouting: 'ORTHOGONAL',
      spacing: { nodeNode: 2, nodeEdge: 1, edgeEdge: 1, layerSpacing: gap },
      elkOptions: { 'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES' } } });
  let layout = await runElk(direction ?? 'RIGHT');
  if (!preservesAuthoredHorizontalOrder(layout.nodes, authoredPositions)) {
    if (direction === undefined) {
      const reversed = await runElk('LEFT');
      if (preservesAuthoredHorizontalOrder(reversed.nodes, authoredPositions)) layout = reversed;
      else return scene;
    } else {
      return scene;
    }
  }
  const x0 = Math.min(...layout.nodes.map(n => n.absolutePosition.x)), y0 = Math.min(...layout.nodes.map(n => n.absolutePosition.y));
  const width = Math.max(...layout.nodes.map(n => Math.round(n.absolutePosition.x - x0) + n.width));
  const height = Math.max(...layout.nodes.map(n => Math.round(n.absolutePosition.y - y0) + n.height));
  if (width > cfg.width || height > cfg.height || height > scene.bands.reduce((n, b) => n + b.rows.length, 0)) return scene;
  const grid = Array.from({ length: height }, () => Array<string>(width).fill(''));
  const put = (x: number, y: number, ch: string) => {
    if (x < 0 || y < 0 || x >= width || y >= height || grid[y][x]) return false;
    grid[y][x] = ch; return true;
  };
  for (const n of layout.nodes) {
    const band = scene.bands.find(b => b.id === n.id)!;
    band.rows.forEach((line, row) => [...line].forEach((ch, col) =>
      put(Math.round(n.absolutePosition.x - x0) + col, Math.round(n.absolutePosition.y - y0) + row, ch)));
  }
  for (const route of layout.edges) {
    const edge = scene.edges.find(e => e.id === route.id)!;
    if (route.sections.length !== 1) return scene;
    const s = route.sections[0];
    const points = [s.startPoint, ...s.bendPoints, s.endPoint].map(p => ({ x: Math.floor(p.x - x0), y: Math.floor(p.y - y0) }));
    let caption = edge.label;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
      if (dx && dy) return scene;
      const dist = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      const shiftedLeftStart = i === 1 && dx < 0 && Boolean(grid[a.y]?.[a.x]);
      const startX = shiftedLeftStart ? a.x - 1 : a.x;
      const extendedLeftEnd = i === points.length - 1 && dx < 0 && !shiftedLeftStart && !grid[b.y]?.[b.x];
      // Leave the bend corner cell free for segment i + 1's '+' when shifted left.
      const steps = shiftedLeftStart && i < points.length - 1
        ? Math.max(0, dist - 1)
        : extendedLeftEnd
          ? dist + 1
          : dist;
      if (caption && dx && dist >= caption.length + 2) {
        const left = Math.min(a.x, b.x) + (dx < 0 ? 0 : 1);
        if (![...caption].every((c, j) => put(left + j, a.y - 1, c))) return scene;
        caption = '';
      }
      for (let j = 0; j < steps; j++) {
        const last = i === points.length - 1 && j === steps - 1;
        const ch = last ? (edge.marker || terminalSegmentGlyph(dx, dy, cfg.glyph)) :
          i > 1 && j === 0 ? '+' : dx ? cfg.glyph.h : cfg.glyph.v;
        if (ch.length !== 1 || !put(startX + j * dx, a.y + j * dy, ch)) return scene;
      }
    }
    if (caption) return scene;
  }
  const rows = grid.map(row => row.map(c => c || ' ').join('').trimEnd());
  return { ...scene, edges: [], bands: [{ id: scene.bands[0].id, frames: [], rows, notes: scene.bands.flatMap(b => b.notes) }] };
}
