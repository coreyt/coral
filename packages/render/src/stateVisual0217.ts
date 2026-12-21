/** Compact UML State pseudostate geometry (edition 0.2.17). */
import type { GraphNode } from '@graph-ir/core';
import type { LayoutDirection } from './layout/types.js';
import type { RenderStyle028 } from './visualStyle028.js';
import type { StencilPathPrimitive028 } from './drawingPrimitives028.js';
import { roundedRectanglePath028 } from './roundedRectanglePath028.js';

export function isStateCircleSymbol0217(symbolId: string | undefined): boolean {
  return symbolId === 'uml-state-initial' || symbolId === 'uml-state-final'
    || symbolId === 'uml-state-history' || symbolId === 'uml-state-deep-history'
    || symbolId === 'uml-state-entry-point' || symbolId === 'uml-state-exit-point'
    || symbolId === 'uml-state-terminate';
}

export function isStateSyncBarSymbol0217(symbolId: string | undefined): boolean {
  return symbolId === 'uml-state-fork' || symbolId === 'uml-state-join';
}

export function isStateMarkerSymbol0217(symbolId: string | undefined): boolean {
  return isStateCircleSymbol0217(symbolId) || isStateSyncBarSymbol0217(symbolId);
}

export function isUnlabeledStateChoice0217(
  node: Pick<GraphNode, 'id' | 'label'>, symbolId: string | undefined,
): boolean {
  return symbolId === 'uml-state-choice' && (!node.label || node.label === node.id);
}

export function stateMarkerSize0217(
  symbolId: string | undefined, direction: LayoutDirection = 'RIGHT',
): { width: number; height: number } {
  if (symbolId === 'uml-state-initial') return { width: 24, height: 24 };
  if (symbolId === 'uml-state-final') return { width: 28, height: 28 };
  if (symbolId === 'uml-state-history') return { width: 26, height: 26 };
  if (symbolId === 'uml-state-deep-history') return { width: 28, height: 28 };
  if (symbolId === 'uml-state-entry-point' || symbolId === 'uml-state-exit-point') {
    return { width: 20, height: 20 };
  }
  if (symbolId === 'uml-state-terminate') return { width: 22, height: 22 };
  return direction === 'DOWN' || direction === 'UP'
    ? { width: 72, height: 10 } : { width: 10, height: 72 };
}

export function stateCircleRadius0217(width: number, height: number): number {
  return Math.max(4, Math.min(width, height) / 2 - 2);
}

export function stateCirclePath0217(cx: number, cy: number, r: number): string {
  return `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx} ${cy + r} A${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
}

export function stateMarkerPathPrimitives0217(
  ownerId: string, symbolId: string, style: RenderStyle028,
  width: number, height: number, fill: string, stroke: string, paper: string,
): readonly StencilPathPrimitive028[] {
  const base = { ownerId, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const lowfi = style === 'lowfi';
  if (isStateCircleSymbol0217(symbolId)) {
    const cx = width / 2;
    const cy = height / 2;
    const r = stateCircleRadius0217(width, height);
    if (symbolId === 'uml-state-initial') {
      return [{ ...base, id: `${ownerId}:outline`, role: 'outline',
        d: stateCirclePath0217(cx, cy, r), fill, stroke, strokeWidth: lowfi ? 2 : 1.5 }];
    }
    if (symbolId === 'uml-state-history') {
      const h = Number((r * 0.48).toFixed(2));
      const w = Number((r * 0.36).toFixed(2));
      return [
        { ...base, id: `${ownerId}:outline`, role: 'outline',
          d: stateCirclePath0217(cx, cy, r), fill: paper, stroke, strokeWidth: lowfi ? 2 : 1.5 },
        { ...base, id: `${ownerId}:inner-outline`, role: 'inner-outline',
          d: `M${cx - w} ${cy - h} V${cy + h} M${cx + w} ${cy - h} V${cy + h} M${cx - w} ${cy} H${cx + w}`,
          fill: 'none', stroke, strokeWidth: lowfi ? 1.8 : 1.5 },
      ];
    }
    if (symbolId === 'uml-state-deep-history') {
      const h = Number((r * 0.44).toFixed(2));
      const left = Number((cx - r * 0.56).toFixed(2));
      const right = Number((cx - r * 0.04).toFixed(2));
      const sx = Number((cx + r * 0.36).toFixed(2));
      const sr = Number((r * 0.22).toFixed(2));
      const sd = Number((sr * 0.86).toFixed(2));
      const star = `M${sx} ${cy - sr} V${cy + sr} M${sx - sd} ${cy - sd * 0.58} L${sx + sd} ${cy + sd * 0.58} M${sx - sd} ${cy + sd * 0.58} L${sx + sd} ${cy - sd * 0.58}`;
      return [
        { ...base, id: `${ownerId}:outline`, role: 'outline',
          d: stateCirclePath0217(cx, cy, r), fill: paper, stroke, strokeWidth: lowfi ? 2 : 1.5 },
        { ...base, id: `${ownerId}:inner-outline`, role: 'inner-outline',
          d: `M${left} ${cy - h} V${cy + h} M${right} ${cy - h} V${cy + h} M${left} ${cy} H${right} ${star}`,
          fill: 'none', stroke, strokeWidth: lowfi ? 1.7 : 1.4 },
      ];
    }
    if (symbolId === 'uml-state-entry-point') {
      return [{ ...base, id: `${ownerId}:outline`, role: 'outline',
        d: stateCirclePath0217(cx, cy, r), fill: paper, stroke, strokeWidth: lowfi ? 2 : 1.5 }];
    }
    if (symbolId === 'uml-state-exit-point') {
      const d = Number((r * 0.707).toFixed(2));
      return [
        { ...base, id: `${ownerId}:outline`, role: 'outline',
          d: stateCirclePath0217(cx, cy, r), fill: paper, stroke, strokeWidth: lowfi ? 2 : 1.5 },
        { ...base, id: `${ownerId}:inner-outline`, role: 'inner-outline',
          d: `M${cx - d} ${cy - d} L${cx + d} ${cy + d} M${cx + d} ${cy - d} L${cx - d} ${cy + d}`,
          fill: 'none', stroke, strokeWidth: lowfi ? 1.8 : 1.5 },
      ];
    }
    if (symbolId === 'uml-state-terminate') {
      const d = Number((r * 0.85).toFixed(2));
      return [{ ...base, id: `${ownerId}:outline`, role: 'outline',
        d: `M${cx - d} ${cy - d} L${cx + d} ${cy + d} M${cx + d} ${cy - d} L${cx - d} ${cy + d}`,
        fill: 'none', stroke, strokeWidth: lowfi ? 2.4 : 2.2 }];
    }
    const ri = Number(Math.max(2, r * 0.6).toFixed(2));
    return [
      { ...base, id: `${ownerId}:outline`, role: 'outline',
        d: stateCirclePath0217(cx, cy, r), fill: paper, stroke, strokeWidth: lowfi ? 2.2 : 1.8 },
      { ...base, id: `${ownerId}:inner-outline`, role: 'inner-outline',
        d: stateCirclePath0217(cx, cy, ri), fill: stroke, stroke: 'none', strokeWidth: 0 },
    ];
  }
  const rad = Math.min(4, width / 2, height / 2);
  return [{ ...base, id: `${ownerId}:outline`, role: 'outline',
    d: roundedRectanglePath028(width, height, rad), fill, stroke, strokeWidth: lowfi ? 2 : 1.5 }];
}
