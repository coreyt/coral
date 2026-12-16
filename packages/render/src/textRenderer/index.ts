import type { GraphIR } from '@graph-ir/core';
import type { LayoutDirection } from '../layout/types.js';
import { effectiveGraphNotationId028 } from '../graphNotation028.js';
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

async function render(graph: GraphIR, options: RenderTextOptions, diagnostics: TextDiagnostic[],
  doc?: InstalledDocument028, direction?: LayoutDirection): Promise<RenderTextResult> {
  const cfg = settings(options, diagnostics);
  const notation = effectiveGraphNotationId028(graph) ?? '';
  if (!textNotations.includes(notation))
    throw new TextRenderError('text.notation.unsupported', `No text adapter for ${notation || 'unspecified notation'}.`);
  const effectiveDirection = resolveGraphDirection(graph, doc, direction);
  const scene = notation === 'uml-sequence' ? sequenceScene(graph, cfg, doc) :
    makeScene(graph, cfg, diagnostics, (node, label) => notationNode(notation, node, label, cfg), notationEdge, effectiveDirection);
  const { rows, links } = paginate(
    diagnostics.some(d => d.code === 'text.geometry.ignored') ? scene : await compactLayout(scene, cfg, effectiveDirection),
    cfg,
  );
  if (options.strict && diagnostics.length) throw new TextRenderError(diagnostics[0].code, diagnostics[0].message, diagnostics[0].path);
  return { ...verifyTextOutput(rows, links, cfg), profile: cfg.profile, charset: cfg.charset, pageCount: rows.length,
    continuationLinks: links, diagnostics };
}

export async function renderTextGraph(graph: GraphIR, options: RenderTextOptions = {}): Promise<RenderTextResult> {
  return render(graph, options, [], undefined, resolveGraphDirection(graph));
}

export async function renderText(source: string, options: RenderTextOptions = {}): Promise<RenderTextResult> {
  const document = parseInstalledDocument028(source);
  const issues = [...document.header.diagnostics, ...document.syntax.diagnostics];
  const error = issues.find(d => !('severity' in d) || d.severity === 'error');
  if (error || !document.header.header) throw new TextRenderError(error?.code ?? 'text.source.invalid', error?.message ?? 'Invalid source header.');
  const diagnostics: TextDiagnostic[] = issues.map(d => ({ code: d.code, message: d.message, severity: 'warning' }));
  if (document.definitions?.length) diagnostics.push({ code: 'text.artwork.ignored', severity: 'info', message: 'Custom symbols use labelled boxes.' });
  for (const s of document.syntax.statements) {
    if ((s.kind === 'node' || s.kind === 'edge') && s.style) diagnostics.push({ code: 'text.style.ignored', severity: 'info',
      message: 'Omitted authored visual style.', path: s.qualifiedId });
    if (s.kind === 'layout') {
      const hasNonDirectionOption = Boolean(
        s.options.algorithm ||
        s.options.edgeRouting ||
        (s.options.spacing && Object.keys(s.options.spacing).length > 0),
      );
      if (hasNonDirectionOption) {
        diagnostics.push({ code: 'text.geometry.ignored', severity: 'info', message: 'Omitted authored pixel layout.' });
      }
    } else if (s.kind === 'route' || s.kind === 'constraint' || s.kind === 'arrangement') {
      diagnostics.push({ code: 'text.geometry.ignored', severity: 'info', message: 'Omitted authored pixel layout.' });
    }
  }
  const direction = document.syntax.layoutOptions028?.direction ?? document.syntax.graph.layoutOptions?.direction;
  return render(document.syntax.graph, options, diagnostics, document, direction);
}
