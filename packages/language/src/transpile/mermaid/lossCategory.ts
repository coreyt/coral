import type {
  TranspileDiagnostic,
  TranspileLossCategory,
  TranspileLossSummary,
} from './types.js';

const CATEGORY_MAP_ENTRIES: Readonly<Record<string, TranspileLossCategory>> = {
  // ---- Stage 4A / 4B Coral verification & refusal codes ----
  'coral.edge-style.visual-unavailable': 'cosmetic',
  'coral.transpile.self-check.failed': 'semantic',
  'coral.transpile.strict.refused': 'semantic',
  'coral.uml-state.character-bounds.exceeded': 'layout',
  'coral.uml-state.visual-unavailable': 'semantic',

  // ---- Input, diagram, preamble, ID, text & shared style codes ----
  'mermaid.accessibility.dropped': 'cosmetic',
  'mermaid.diagram.unrecognized': 'semantic',
  'mermaid.diagram.unsupported': 'semantic',
  'mermaid.directive.init.dropped': 'cosmetic',
  'mermaid.frontmatter.config.dropped': 'cosmetic',
  'mermaid.frontmatter.title.dropped': 'cosmetic',
  'mermaid.id.normalized': 'cosmetic',
  'mermaid.input.empty': 'semantic',
  'mermaid.input.nesting-exceeded': 'semantic',
  'mermaid.input.nesting.exceeded': 'semantic',
  'mermaid.input.too-large': 'semantic',
  'mermaid.style.color.unsupported': 'cosmetic',
  'mermaid.style.property.dropped': 'cosmetic',
  'mermaid.text.invalid-scalar': 'semantic',
  'mermaid.text.markdown.degraded': 'cosmetic',
  'mermaid.text.tab.normalized': 'cosmetic',

  // ---- Architecture / C4 codes ----
  'mermaid.c4.layout.dropped': 'layout',
  'mermaid.c4.statement.unsupported': 'semantic',
  'mermaid.c4.style.dropped': 'cosmetic',
  'mermaid.architecture.layout-hint.dropped': 'layout',

  // ---- Flowchart codes ----
  'mermaid.flowchart.block.unclosed': 'semantic',
  'mermaid.flowchart.click.dropped': 'semantic',
  'mermaid.flowchart.edge-animation-speed.degraded': 'cosmetic',
  'mermaid.flowchart.edge-animation.degraded': 'cosmetic',
  'mermaid.flowchart.edge-color.degraded': 'cosmetic',
  'mermaid.flowchart.edge-length.clamped': 'layout',
  'mermaid.flowchart.edge-weight.degraded': 'cosmetic',
  'mermaid.flowchart.edge.invisible.dropped': 'semantic',
  'mermaid.flowchart.marker.cross.degraded': 'semantic',
  'mermaid.flowchart.shape.degraded': 'cosmetic',
  'mermaid.flowchart.shape.normalized': 'cosmetic',
  'mermaid.flowchart.statement.unparsed': 'semantic',
  'mermaid.flowchart.subgraph-direction.dropped': 'layout',
  'mermaid.flowchart.subgraph.reparented': 'semantic',

  // ---- Sequence codes ----
  'mermaid.sequence.activation.empty.dropped': 'semantic',
  'mermaid.sequence.activation.non-nested.dropped': 'semantic',
  'mermaid.sequence.activation.unclosed': 'semantic',
  'mermaid.sequence.alt-single-branch.normalized': 'semantic',
  'mermaid.sequence.arrow.bidirectional.degraded': 'semantic',
  'mermaid.sequence.arrow.cross.degraded': 'semantic',
  'mermaid.sequence.arrow.degraded': 'semantic',
  'mermaid.sequence.arrow.normalized': 'cosmetic',
  'mermaid.sequence.autonumber.dropped': 'cosmetic',
  'mermaid.sequence.block.unclosed': 'semantic',
  'mermaid.sequence.box-color.dropped': 'cosmetic',
  'mermaid.sequence.create-arrow.normalized': 'cosmetic',
  'mermaid.sequence.create.root-only.dropped': 'semantic',
  'mermaid.sequence.critical-option.degraded': 'semantic',
  'mermaid.sequence.destroy.unsupported.dropped': 'semantic',
  'mermaid.sequence.else-guard.defaulted': 'semantic',
  'mermaid.sequence.fragment.empty-operand.dropped': 'semantic',
  'mermaid.sequence.guard.defaulted': 'semantic',
  'mermaid.sequence.metadata.dropped': 'cosmetic',
  'mermaid.sequence.note-side.degraded': 'layout',
  'mermaid.sequence.par-single-branch.degraded': 'semantic',
  'mermaid.sequence.participant-type.degraded': 'semantic',
  'mermaid.sequence.rect-color.dropped': 'cosmetic',
  'mermaid.sequence.statement.unparsed': 'semantic',
  'mermaid.sequence.text-wrap.dropped': 'cosmetic',

  // ---- Class codes ----
  'mermaid.class.block.unclosed': 'semantic',
  'mermaid.class.enum-literals.dropped': 'semantic',
  'mermaid.class.generic.degraded': 'semantic',
  'mermaid.class.link.dropped': 'semantic',
  'mermaid.class.lollipop.degraded': 'semantic',
  'mermaid.class.member-modifier.dropped': 'semantic',
  'mermaid.class.member-type.sanitized': 'semantic',
  'mermaid.class.member.duplicate.dropped': 'semantic',
  'mermaid.class.modifier.abstract.dropped': 'semantic',
  'mermaid.class.note.dropped': 'semantic',
  'mermaid.class.statement.unparsed': 'semantic',
  'mermaid.class.stereotype.degraded': 'semantic',
  'mermaid.class.type.defaulted': 'semantic',
  'mermaid.class.visibility.defaulted': 'semantic',

  // ---- ER codes ----
  'mermaid.er.block.unclosed': 'semantic',
  'mermaid.er.column-comment.dropped': 'semantic',
  'mermaid.er.column-type.sanitized': 'semantic',
  'mermaid.er.column.duplicate.dropped': 'semantic',
  'mermaid.er.statement.unparsed': 'semantic',
  'mermaid.er.subgraph.unclosed': 'semantic',

  // ---- State codes ----
  'mermaid.state.block.unclosed': 'semantic',
  'mermaid.state.composite.flattened': 'semantic',
  'mermaid.state.concurrency.dropped': 'semantic',
  'mermaid.state.description.as-label': 'cosmetic',
  'mermaid.state.description.degraded': 'semantic',
  'mermaid.state.direction.dropped': 'layout',
  'mermaid.state.note.dropped': 'semantic',
  'mermaid.state.pseudostate.degraded': 'semantic',
  'mermaid.state.statement.unparsed': 'semantic',
  'mermaid.state.style.dropped': 'cosmetic',
};

/**
 * Authoritative mapping from every Mermaid transpiler and Stage 4B verifier diagnostic
 * code to its semantic, layout, or cosmetic loss category.
 */
export const MERMAID_LOSS_CATEGORY_BY_CODE: Readonly<Record<string, TranspileLossCategory>> =
  Object.freeze(Object.assign(Object.create(null) as Record<string, TranspileLossCategory>, CATEGORY_MAP_ENTRIES));

/**
 * Classify a transpiler or verifier diagnostic code into `'semantic'`, `'layout'`, or `'cosmetic'`.
 * Unknown codes default conservatively to `'semantic'`.
 */
export function classifyTranspileLossCategory(code: string): TranspileLossCategory {
  if (Object.prototype.hasOwnProperty.call(MERMAID_LOSS_CATEGORY_BY_CODE, code)) {
    return MERMAID_LOSS_CATEGORY_BY_CODE[code]!;
  }
  return 'semantic';
}

/**
 * Recompute severity, category, and per-code counts for a list of transpiler diagnostics.
 * `lossy` remains true iff at least one diagnostic has severity `'error'` or `'warning'`.
 */
export function recomputeTranspileLossSummary(
  diags: readonly TranspileDiagnostic[],
): TranspileLossSummary {
  let errorCount = 0;
  let warningCount = 0;
  let infoCount = 0;
  let semanticCount = 0;
  let layoutCount = 0;
  let cosmeticCount = 0;
  const byCode: Record<string, number> = Object.create(null);

  for (const d of diags) {
    if (d.severity === 'error') errorCount++;
    else if (d.severity === 'warning') warningCount++;
    else infoCount++;

    const category = d.lossCategory ?? classifyTranspileLossCategory(d.code);
    if (category === 'semantic') semanticCount++;
    else if (category === 'layout') layoutCount++;
    else cosmeticCount++;

    byCode[d.code] = (byCode[d.code] ?? 0) + 1;
  }

  return Object.freeze({
    lossy: errorCount > 0 || warningCount > 0,
    errorCount,
    warningCount,
    infoCount,
    semanticCount,
    layoutCount,
    cosmeticCount,
    byCode: Object.freeze(byCode),
  });
}
