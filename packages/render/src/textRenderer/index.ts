import type { GraphIR } from '@graph-ir/core';
import { editionAdmits0214 } from '@coral-viz/language';
import type { LayoutDirection } from '../layout/types.js';
import { documentCatalog029 } from '../documentCatalog029.js';
import { effectiveGraphNotationId028 } from '../graphNotation028.js';
import { deriveCatalogEdition0221 } from '../notations/index.js';
import { notationEdge, notationNode, textNotations } from './notations.js';
import { sequenceScene } from './sequenceText.js';
import { parseInstalledDocument028, type InstalledDocument028 } from '../installedDocument028.js';
import { settings } from './format.js';
import { makeScene } from './textScene.js';
import { compactLayout } from './cellLayout.js';
import { paginate } from './paginate.js';
import { verifyTextOutput } from './verifyTextOutput.js';
import { TextRenderError, type RenderTextOptions, type RenderTextResult, type TextDiagnostic } from './types.js';

export { TextRenderError } from './types.js';
export type { ContinuationLink, MonoTrueCapability, RenderTextOptions, RenderTextResult, TextCharset,
  TextCommentStyle, TextDensity, TextDiagnostic, TextPagePreset, TextProfile } from './types.js';

function resolveGraphDirection(graph: GraphIR, doc?: InstalledDocument028, direction?: LayoutDirection): LayoutDirection | undefined {
  return direction
    ?? doc?.syntax.layoutOptions028?.direction
    ?? (graph as { layoutOptions028?: { direction?: LayoutDirection } }).layoutOptions028?.direction
    ?? graph.layoutOptions?.direction;
}

function hasHardNodeGeometry(nodes: GraphIR['nodes']): boolean {
  for (const node of nodes) {
    if (node.dimensions || node.pinned || node.labelPlacement) return true;
    if (node.children?.length && hasHardNodeGeometry(node.children)) return true;
  }
  return false;
}

function hasNonDirectionLayout(options: GraphIR['layoutOptions'] | undefined): boolean {
  if (!options) return false;
  return Boolean(
    options.algorithm ||
    options.edgeRouting ||
    (options.spacing && Object.keys(options.spacing).length > 0),
  );
}

function collectAuthoredPositions(
  nodes: GraphIR['nodes'],
  positions = new Map<string, { x: number; y: number }>(),
): Map<string, { x: number; y: number }> {
  for (const node of nodes) {
    if (node.position && Number.isFinite(node.position.x) && Number.isFinite(node.position.y)) {
      positions.set(node.id, { x: node.position.x, y: node.position.y });
    }
    if (node.children?.length) collectAuthoredPositions(node.children, positions);
  }
  return positions;
}

async function render(graph: GraphIR, options: RenderTextOptions, diagnostics: TextDiagnostic[],
  doc?: InstalledDocument028, direction?: LayoutDirection, skipCompactLayout = false): Promise<RenderTextResult> {
  const cfg = settings(options, diagnostics);
  const notation = effectiveGraphNotationId028(graph) ?? '';
  if (!textNotations.includes(notation))
    throw new TextRenderError('text.notation.unsupported', `No text adapter for ${notation || 'unspecified notation'}.`);
  const effectiveDirection = resolveGraphDirection(graph, doc, direction);
  const rawEdition = (graph.metadata as { custom?: { coralEdition?: unknown } } | undefined)?.custom?.coralEdition;
  const derivedEdition = deriveCatalogEdition0221({
    coralEdition: typeof rawEdition === 'string' ? rawEdition : doc?.header.header?.effectiveCoralVersion,
    catalogIdentity: (graph as { catalog?: { id: string; version: string } }).catalog,
  });
  const catalog = derivedEdition !== undefined && editionAdmits0214(derivedEdition)
    ? documentCatalog029(notation, [], derivedEdition) : undefined;
  const scene = notation === 'uml-sequence' ? sequenceScene(graph, cfg, doc) :
    makeScene(graph, cfg, diagnostics, (node, label) => notationNode(notation, node, label, cfg, catalog), notationEdge, effectiveDirection);
  const authoredPositions = notation === 'uml-sequence' ? undefined : collectAuthoredPositions(graph.nodes);
  const { rows, links } = paginate(
    skipCompactLayout ? scene : await compactLayout(scene, cfg, effectiveDirection, authoredPositions),
    cfg,
  );
  if (options.strict && diagnostics.length) throw new TextRenderError(diagnostics[0].code, diagnostics[0].message, diagnostics[0].path);
  return { ...verifyTextOutput(rows, links, cfg), profile: cfg.profile, charset: cfg.charset, pageCount: rows.length,
    continuationLinks: links, diagnostics };
}

export async function renderTextGraph(graph: GraphIR, options: RenderTextOptions = {}): Promise<RenderTextResult> {
  const lo028 = (graph as { layoutOptions028?: GraphIR['layoutOptions'] }).layoutOptions028;
  const skipCompactLayout = hasHardNodeGeometry(graph.nodes)
    || hasNonDirectionLayout(graph.layoutOptions)
    || hasNonDirectionLayout(lo028)
    || Boolean(graph.constraints?.length)
    || graph.edges.some(e => Boolean(e.routeIntent || e.labelPlacement || (e as { waypoints?: readonly unknown[] }).waypoints?.length));
  return render(graph, options, [], undefined, resolveGraphDirection(graph, undefined, options.direction), skipCompactLayout);
}

export async function renderText(source: string, options: RenderTextOptions = {}): Promise<RenderTextResult> {
  const document = parseInstalledDocument028(source);
  const issues = [...document.header.diagnostics, ...document.syntax.diagnostics];
  const error = issues.find(d => !('severity' in d) || d.severity === 'error');
  if (error || !document.header.header) throw new TextRenderError(error?.code ?? 'text.source.invalid', error?.message ?? 'Invalid source header.');
  const diagnostics: TextDiagnostic[] = issues.map(d => ({ code: d.code, message: d.message, severity: 'warning' }));
  if (document.definitions?.length) diagnostics.push({ code: 'text.artwork.ignored', severity: 'info', message: 'Custom symbols use labelled boxes.' });
  let skipCompactLayout = hasHardNodeGeometry(document.syntax.graph.nodes);
  for (const s of document.syntax.statements) {
    if ((s.kind === 'node' || s.kind === 'edge') && s.style) diagnostics.push({ code: 'text.style.ignored', severity: 'info',
      message: 'Omitted authored visual style.', path: s.qualifiedId });
    if (s.kind === 'layout') {
      const hasNonDirectionOption = hasNonDirectionLayout(s.options as GraphIR['layoutOptions']);
      if (hasNonDirectionOption) {
        skipCompactLayout = true;
        diagnostics.push({ code: 'text.geometry.ignored', severity: 'info', message: 'Omitted authored pixel layout.' });
      }
    } else if (s.kind === 'route' || s.kind === 'constraint' || s.kind === 'arrangement') {
      skipCompactLayout = true;
      diagnostics.push({ code: 'text.geometry.ignored', severity: 'info', message: 'Omitted authored pixel layout.' });
    }
  }
  const direction = options.direction
    ?? document.syntax.layoutOptions028?.direction
    ?? document.syntax.graph.layoutOptions?.direction;
  return render(document.syntax.graph, options, diagnostics, document, direction, skipCompactLayout);
}
