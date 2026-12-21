/**
 * Lazy spatial layout boundary (`elkjs` + `libavoided-js` + spatial layout solver).
 * Sequence diagrams skip this module completely in split ESM builds.
 */
import type { GraphIR } from '@graph-ir/core';
import type { SvgLayoutGraph, SvgLayoutOptions } from '@coral-viz/render/svg-layout';

export async function layoutSpatialGraphForSvg(
  graph: GraphIR,
  options: SvgLayoutOptions,
): Promise<SvgLayoutGraph> {
  const { layoutGraphForSvg } = await import('@coral-viz/render/svg-layout');
  return layoutGraphForSvg(graph, options);
}
