import { quoteCoralString } from './lexer.js';
import type {
  CoralEdgeIr,
  CoralNodeIr,
  CoralSequenceItemIr,
  CoralSourceIr,
} from './types.js';

const CONCISE_NODE_KEYWORDS_0224 = new Set([
  'layout', 'constraint', 'arrange', 'route', 'port', 'region', 'note',
  'alt', 'opt', 'loop', 'par', 'break', 'critical', 'activation',
  'participants', 'attributes', 'operations', 'columns', 'literals', 'behaviors',
]);

function isDashedOperator(op: string): boolean {
  return op.includes('.') && !op.startsWith('<');
}

function formatNode(node: CoralNodeIr, indent: string, is0224: boolean): string[] {
  if (node.isOrthogonalRegion) {
    const open = node.label !== undefined
      ? `${indent}${node.id} = region ${quoteCoralString(node.label)} {`
      : `${indent}${node.id} = region {`;
    const lines: string[] = [open];
    for (const child of node.children ?? []) {
      lines.push(...formatNode(child, `${indent}  `, is0224));
    }
    lines.push(`${indent}}`);
    return lines;
  }

  const fields: string[] = [...(node.classifierModifiers ?? [])];
  if (node.symbol) fields.push(`symbol: ${quoteCoralString(node.symbol)}`);
  if (node.variant) fields.push(`variant: ${quoteCoralString(node.variant)}`);
  if (node.technology) fields.push(`technology: ${quoteCoralString(node.technology)}`);
  if (node.provider) fields.push(`provider: ${quoteCoralString(node.provider)}`);
  if (node.description) fields.push(`description: ${quoteCoralString(node.description)}`);
  if (node.style) fields.push(`style: ${quoteCoralString(node.style)}`);

  let head = is0224 && node.id === node.kind && !CONCISE_NODE_KEYWORDS_0224.has(node.id)
    ? `${indent}${node.id}`
    : `${indent}${node.id} ${node.kind}`;
  if (fields.length > 0) head += ` [${fields.join(', ')}]`;
  if (node.label !== undefined) {
    head += ` as ${quoteCoralString(node.label)}`;
  } else if (node.explicitEmptyLabel) {
    head += ' as ""';
  }

  const hasChildren = node.children !== undefined;
  const hasAttrs = (node.attributes?.length ?? 0) > 0;
  const hasOps = (node.operations?.length ?? 0) > 0;
  const hasLiterals = (node.literals?.length ?? 0) > 0;
  const hasBehaviors = (node.behaviors?.length ?? 0) > 0;
  const hasCols = (node.columns?.length ?? 0) > 0;

  if (!hasChildren && !hasAttrs && !hasOps && !hasLiterals && !hasBehaviors && !hasCols) {
    return [head];
  }

  const lines: string[] = [`${head} {`];
  const innerIndent = `${indent}  `;

  if (hasBehaviors) {
    lines.push(`${innerIndent}behaviors {`);
    for (const b of node.behaviors!) {
      lines.push(`${innerIndent}  ${b.kind} ${quoteCoralString(b.text)}`);
    }
    lines.push(`${innerIndent}}`);
  }

  if (hasChildren) {
    for (const child of node.children!) {
      lines.push(...formatNode(child, innerIndent, is0224));
    }
  }

  if (hasAttrs) {
    lines.push(`${innerIndent}attributes {`);
    for (const a of node.attributes!) {
      const typePart = a.type !== undefined ? `: ${a.type}` : '';
      const modPart = a.modifiers && a.modifiers.length > 0 ? ` [${a.modifiers.join(', ')}]` : '';
      lines.push(`${innerIndent}  ${a.visibility} ${a.name}${typePart}${modPart}`);
    }
    lines.push(`${innerIndent}}`);
  }

  if (hasOps) {
    lines.push(`${innerIndent}operations {`);
    for (const op of node.operations!) {
      const params = op.parameters
        .map((p) => (p.type !== undefined ? `${p.name}: ${p.type}` : p.name))
        .join(', ');
      const ret = op.returnType ? `: ${op.returnType}` : '';
      const modPart = op.modifiers && op.modifiers.length > 0 ? ` [${op.modifiers.join(', ')}]` : '';
      lines.push(`${innerIndent}  ${op.visibility} ${op.name}(${params})${ret}${modPart}`);
    }
    lines.push(`${innerIndent}}`);
  }

  if (hasLiterals) {
    lines.push(`${innerIndent}literals {`);
    for (const lit of node.literals!) {
      const valPart = lit.value !== undefined ? ` = ${quoteCoralString(lit.value)}` : '';
      lines.push(`${innerIndent}  ${lit.name}${valPart}`);
    }
    lines.push(`${innerIndent}}`);
  }

  if (hasCols) {
    lines.push(`${innerIndent}columns {`);
    for (const col of node.columns!) {
      const flagStr = col.flags.length > 0 ? ` [${col.flags.join(', ')}]` : '';
      const commentStr = col.comment !== undefined ? ` as ${quoteCoralString(col.comment)}` : '';
      lines.push(`${innerIndent}  ${col.name} ${col.type}${flagStr}${commentStr}`);
    }
    lines.push(`${innerIndent}}`);
  }

  lines.push(`${indent}}`);
  return lines;
}

function formatEdge(edge: CoralEdgeIr): string {
  const fields: string[] = [];
  if (edge.relation) fields.push(edge.relation);
  if (edge.firstEnd) fields.push(`firstEnd: ${edge.firstEnd}`);
  if (edge.secondEnd) fields.push(`secondEnd: ${edge.secondEnd}`);
  if (edge.firstLabel !== undefined) fields.push(`firstLabel: ${quoteCoralString(edge.firstLabel)}`);
  if (edge.secondLabel !== undefined) fields.push(`secondLabel: ${quoteCoralString(edge.secondLabel)}`);
  if (edge.technology !== undefined) fields.push(`technology: ${quoteCoralString(edge.technology)}`);
  if (edge.description !== undefined) fields.push(`description: ${quoteCoralString(edge.description)}`);

  // Guard: never emit dashed inside [style: ...] when operator itself is dashed
  if (edge.style) {
    const terms = edge.style.split(';').map((t) => t.trim()).filter(Boolean);
    const safeTerms = isDashedOperator(edge.operator)
      ? terms.filter((t) => t !== 'dashed')
      : terms;
    if (safeTerms.length > 0) {
      fields.push(`style: ${quoteCoralString(safeTerms.join('; '))}`);
    }
  }

  let line = edge.id
    ? `${edge.id} = ${edge.source} ${edge.operator} ${edge.target}`
    : `${edge.source} ${edge.operator} ${edge.target}`;
  if (fields.length > 0) line += ` [${fields.join(', ')}]`;
  if (edge.label !== undefined) line += ` as ${quoteCoralString(edge.label)}`;
  return line;
}

function collectNoteTargets(items: readonly CoralSequenceItemIr[], out: Set<string>): void {
  for (const item of items) {
    if (item.kind === 'note') {
      for (const target of item.targets) out.add(target);
    } else if (item.kind === 'activation' || item.kind === 'region') {
      collectNoteTargets(item.items, out);
    } else if (item.kind === 'fragment') {
      for (const op of item.operands) collectNoteTargets(op.items, out);
    }
  }
}

function formatSequenceItem(item: CoralSequenceItemIr, indent: string, is0224: boolean, notedIds: ReadonlySet<string>): string[] {
  switch (item.kind) {
    case 'message': {
      const omitId = is0224 && !notedIds.has(item.id);
      let line = omitId
        ? `${indent}${item.source} ${item.operator} ${item.target}`
        : `${indent}${item.id} = ${item.source} ${item.operator} ${item.target}`;
      if (item.relation) line += ` [${item.relation}]`;
      if (item.label !== undefined) line += ` as ${quoteCoralString(item.label)}`;
      return [line];
    }
    case 'note':
      return [`${indent}note ${quoteCoralString(item.text)} on ${item.targets.join(', ')}`];
    case 'activation': {
      const lines = [`${indent}activation ${item.participant} {`];
      for (const child of item.items) lines.push(...formatSequenceItem(child, `${indent}  `, is0224, notedIds));
      lines.push(`${indent}}`);
      return lines;
    }
    case 'region': {
      const open = item.label !== undefined
        ? `${indent}region ${quoteCoralString(item.label)} {`
        : `${indent}region {`;
      const lines = [open];
      for (const child of item.items) lines.push(...formatSequenceItem(child, `${indent}  `, is0224, notedIds));
      lines.push(`${indent}}`);
      return lines;
    }
    case 'fragment': {
      const lines: string[] = [];
      item.operands.forEach((op, idx) => {
        if (idx === 0) {
          const guardPart = op.guard !== undefined ? ` ${quoteCoralString(op.guard)}` : '';
          lines.push(`${indent}${item.fragmentKind}${guardPart} {`);
        } else {
          const sep = item.fragmentKind === 'par' ? 'and' : 'else';
          const guardPart = op.guard !== undefined ? ` ${quoteCoralString(op.guard)}` : '';
          lines.push(`${indent}} ${sep}${guardPart} {`);
        }
        for (const child of op.items) lines.push(...formatSequenceItem(child, `${indent}  `, is0224, notedIds));
      });
      lines.push(`${indent}}`);
      return lines;
    }
  }
}

/**
 * Emit canonical Coral saved-source text from CoralSourceIr.
 * Guarantees 2-space indent, LF newlines, and idempotency under `formatDocument028`.
 */
export function emitCoralSource(ir: CoralSourceIr): string {
  const is0224 = ir.edition === '0.2.24';
  const sections: string[][] = [];

  // Section 1: Header + optional layout
  const headerLines: string[] = [`@diagram ${ir.notation}`];
  if (ir.edition !== '0.2.8') {
    headerLines.push(`@coralVersion ${quoteCoralString(ir.edition)}`);
  }
  if (ir.direction) {
    headerLines.push(`layout [direction: ${ir.direction}]`);
  }
  sections.push(headerLines);

  // Optional preserved comments (defensively strip line breaks & controls)
  if (ir.comments && ir.comments.length > 0) {
    sections.push(ir.comments.map((c) => `// ${c.replace(/[\r\n\u2028\u2029]+/g, ' ')}`));
  }

  if (ir.sequence) {
    if (ir.sequence.participants.length > 0) {
      sections.push(
        ir.sequence.participants.map((p) =>
          p.label !== undefined
            ? `${p.id} ${p.kind} as ${quoteCoralString(p.label)}`
            : `${p.id} ${p.kind}`,
        ),
      );
    }
    if (ir.sequence.groups.length > 0) {
      sections.push(
        ir.sequence.groups.map((g) => {
          const labelPart = g.label !== undefined ? ` [label: ${quoteCoralString(g.label)}]` : '';
          return `${g.id} = participants ${g.members.join(', ')}${labelPart}`;
        }),
      );
    }
    if (ir.sequence.items.length > 0) {
      const notedIds = new Set<string>();
      if (is0224) collectNoteTargets(ir.sequence.items, notedIds);
      const timelineLines: string[] = [];
      for (const item of ir.sequence.items) {
        timelineLines.push(...formatSequenceItem(item, '', is0224, notedIds));
      }
      sections.push(timelineLines);
    }
  } else {
    if (ir.nodes && ir.nodes.length > 0) {
      const nodeLines: string[] = [];
      for (const node of ir.nodes) {
        nodeLines.push(...formatNode(node, '', is0224));
      }
      sections.push(nodeLines);
    }
    if (ir.edges && ir.edges.length > 0) {
      sections.push(ir.edges.map(formatEdge));
    }
  }

  return sections.map((sec) => sec.join('\n')).join('\n\n');
}
