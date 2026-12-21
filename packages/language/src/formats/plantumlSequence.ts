/**
 * Clean-room PlantUML Sequence Diagram importer (IMP-06).
 *
 * Lowers PlantUML sequence diagrams into canonical GraphIR 3 `Interaction`
 * using Coral's shared `sequence.ts` contract (`uml-sequence` profile).
 */

import type {
  GraphEdge,
  GraphIR,
  GraphNode,
  InteractionActivation,
  InteractionFragment,
  InteractionNote,
  ParseOptions,
  ParseResult,
} from '../types.js';
import { finishParse, parseDiagnostic, type ParseDiagnostic } from '../diagnostics.js';
import {
  UML_SEQUENCE_NOTATION,
  UML_SEQUENCE_PROFILE,
  deriveSequenceCore,
  finalizeSequenceInteraction,
  guardId,
  operandId,
  type SequenceMessageToken,
} from '../sequence.js';

const PARTICIPANT_KEYWORDS = new Set([
  'participant',
  'actor',
  'boundary',
  'control',
  'entity',
  'database',
  'collections',
  'queue',
]);

/**
 * Detect whether a PlantUML source document is a sequence diagram.
 */
export function isPlantUmlSequenceSource(source: string): boolean {
  if (/!include[^\n]*C4_Sequence/i.test(source)) return true;
  const lines = source.split('\n');
  let hasGroup = false;
  let hasEnd = false;
  let hasSeqArrowWithLabel = false;
  let hasNonSeqConstruct = false;
  for (const raw of lines) {
    const t = raw.trim();
    if (!t || t.startsWith("'")) continue;
    if (/^(?:participant|autonumber|activate|deactivate|alt|opt|loop|par|critical)\b/i.test(t)) {
      return true;
    }
    if (/^break\s+\S/i.test(t) && !hasNonSeqConstruct) {
      return true;
    }
    if (/^ref\s+over\b/i.test(t)) return true;
    if (/^(?:class|abstract\s+class|interface|enum|annotation|state|entity|component|package|node|folder|frame|rectangle|cloud|usecase|start|stop)\b/i.test(t)) {
      hasNonSeqConstruct = true;
    }
    if (/^(?:\[[^\]]+\]|\([^)]+\)|:[^:]+:|Person|System|Container|Component|Rel\w*)\b/i.test(t)) {
      hasNonSeqConstruct = true;
    }
    if (/^\[\*\]\s*-->|(<\|--|\*--|o--|\.\.\|>)|\|\|--o\{|\}o--\|\||\|\|--\|\|/.test(t)) {
      hasNonSeqConstruct = true;
    }
    if (/^group\s+/i.test(t)) hasGroup = true;
    if (/^end$/i.test(t)) hasEnd = true;
    if (/^(?:"[^"]+"|\w+)\s*(?:<<?-|<-|->>?|-->|\.\.>)\s*(?:"[^"]+"|\w+)\s*:/i.test(t)) {
      hasSeqArrowWithLabel = true;
    }
  }
  if (hasGroup && hasEnd && hasSeqArrowWithLabel) return true;
  return hasSeqArrowWithLabel && !hasNonSeqConstruct;
}

function unquoteName(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }
  return trimmed;
}

function classifyArrow(arrow: string): { token: SequenceMessageToken; reversed: boolean } {
  const reversed = arrow.startsWith('<');
  const isDashed = arrow.includes('--') || arrow.includes('..');
  const isAsync = arrow.includes('>>') || arrow.includes('<<') || arrow.includes('\\') || arrow.includes('/');
  if (isDashed) return { token: 'return', reversed };
  if (isAsync) return { token: 'async', reversed };
  return { token: 'sync', reversed };
}

export function parsePlantUmlSequence(
  source: string,
  options: ParseOptions = {},
): ParseResult {
  const diagnostics: ParseDiagnostic[] = [];
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const byName = new Map<string, GraphNode>();

  type PendingActivation = Omit<InteractionActivation, 'id'>;
  const activations: PendingActivation[] = [];
  const openActivations = new Map<string, PendingActivation[]>();
  const fragments: InteractionFragment[] = [];
  const notes: Omit<InteractionNote, 'id'>[] = [];
  const lostFoundMessages: Array<{ kind: 'lost' | 'found'; participant: string; label?: string; afterMessageCount: number }> = [];
  const fragmentStack: Array<{ fragment?: InteractionFragment; nested: boolean }> = [];

  let graphName: string | undefined;
  let inBlockComment = false;
  let skipBraceDepth = 0;
  let inMultilineNote: { targets: string[]; lines: string[] } | null = null;
  let inLegend = false;
  let lastSenderStack: string[] = [];

  const report = (
    severity: 'error' | 'warning' | 'info',
    code: string,
    message: string,
    line: number,
    src?: string,
  ) => {
    diagnostics.push(
      parseDiagnostic({
        severity,
        code,
        message,
        position: { line, column: 0, offset: 0 },
        source: src,
      }),
    );
  };

  const ensureParticipant = (
    rawIdOrLabel: string,
    explicitType?: 'actor' | 'participant',
    explicitLabel?: string,
    role?: string,
  ): GraphNode => {
    const key = unquoteName(rawIdOrLabel);
    const existing = byName.get(key);
    if (existing) {
      if (explicitLabel) existing.label = explicitLabel;
      if (explicitType) existing.type = explicitType;
      return existing;
    }
    const id = key;
    const node: GraphNode = {
      id,
      type: explicitType ?? 'participant',
      label: explicitLabel ?? key,
      ...(role && role !== 'participant' && role !== 'actor'
        ? { properties: { plantumlRole: role } }
        : {}),
    };
    byName.set(id, node);
    if (explicitLabel && explicitLabel !== id) byName.set(explicitLabel, node);
    nodes.push(node);
    return node;
  };

  const startActivation = (participantId: string, messageId: string) => {
    const rec: PendingActivation = {
      participantId,
      startMessageId: messageId,
      endMessageId: messageId,
    };
    activations.push(rec);
    const stack = openActivations.get(participantId) ?? [];
    stack.push(rec);
    openActivations.set(participantId, stack);
  };

  const endActivation = (participantId: string, messageId: string): boolean => {
    const rec = openActivations.get(participantId)?.pop();
    if (!rec) return false;
    rec.endMessageId = messageId;
    return true;
  };

  const appendMessage = (
    sourceId: string,
    targetId: string,
    token: SequenceMessageToken,
    label: string,
  ): GraphEdge => {
    const edge: GraphEdge = {
      id: `msg_${edges.length + 1}`,
      source: sourceId,
      target: targetId,
      type: token,
      ...(label ? { label } : {}),
    };
    edges.push(edge);
    // Attach to the outermost active GraphIR 3 fragment operand
    for (let k = fragmentStack.length - 1; k >= 0; k--) {
      const frag = fragmentStack[k].fragment;
      if (frag) {
        frag.operands[frag.operands.length - 1].messageIds.push(edge.id);
        break;
      }
    }
    return edge;
  };

  const lines = source.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    let trimmed = lines[i].trim();
    if (!trimmed) continue;

    if (inBlockComment) {
      if (trimmed.includes("'/") || trimmed.includes('*/')) inBlockComment = false;
      continue;
    }
    if (trimmed.startsWith("/'") || trimmed.startsWith('/*')) {
      if (!(trimmed.includes("'/") && trimmed.indexOf("'/") > 1) && !(trimmed.includes('*/') && trimmed.indexOf('*/') > 1)) {
        inBlockComment = true;
      }
      continue;
    }
    if (trimmed.startsWith("'")) continue;

    if (inLegend) {
      if (/^end\s*legend\b/i.test(trimmed)) inLegend = false;
      continue;
    }

    if (inMultilineNote) {
      if (/^end\s*note\b/i.test(trimmed)) {
        const text = inMultilineNote.lines.join('\n').trim();
        if (text && inMultilineNote.targets.length > 0) {
          notes.push({ text, participantIds: [...new Set(inMultilineNote.targets)] });
        }
        inMultilineNote = null;
      } else {
        inMultilineNote.lines.push(trimmed.replace(/\\n/g, '\n'));
      }
      continue;
    }

    if (skipBraceDepth > 0) {
      for (const ch of trimmed) {
        if (ch === '{') skipBraceDepth++;
        else if (ch === '}') skipBraceDepth--;
      }
      continue;
    }

    if (/^@enduml\b/i.test(trimmed)) continue;
    if (/^@startuml\b/i.test(trimmed)) {
      const named = trimmed.match(/^@startuml\s+(.+)$/i);
      if (named) graphName = named[1].trim();
      continue;
    }

    const titleMatch = trimmed.match(/^title\s+(.+)$/i);
    if (titleMatch) {
      graphName = titleMatch[1].trim();
      continue;
    }

    // Directives & styling cleanly skipped with info diagnostics
    if (/^!(?:include|includesub|includeurl|theme|define|definelong|if|else|endif|unquoted|option)\b|^![A-Za-z_$][\w$]*\s*\??=/i.test(trimmed)) {
      report(
        'info',
        /^!include/i.test(trimmed) ? 'plantuml.include.dropped' : 'plantuml.preprocessor.dropped',
        `Directive not evaluated: ${trimmed}`,
        lineNumber,
        trimmed,
      );
      continue;
    }
    if (/^skinparam\b/i.test(trimmed)) {
      report('info', 'plantuml.skinparam.dropped', `skinparam has no Coral equivalent: ${trimmed}`, lineNumber, trimmed);
      if (trimmed.endsWith('{') && !trimmed.includes('}')) skipBraceDepth = 1;
      continue;
    }
    if (/^legend\b/i.test(trimmed)) {
      report('info', 'plantuml.legend.dropped', `legend is not represented: ${trimmed}`, lineNumber, trimmed);
      inLegend = true;
      continue;
    }
    if (/^(?:autonumber|hide|show|scale|newpage|header|footer|caption|left\s+header|right\s+header|center\s+header|\|\|\||==.*==|\.\.\.)/i.test(trimmed)) {
      report('info', 'plantuml.sequence.directive.dropped', `Sequence directive not represented: ${trimmed}`, lineNumber, trimmed);
      continue;
    }
    if (/^box\b/i.test(trimmed) || /^end\s+box\b/i.test(trimmed)) {
      report('info', 'plantuml.sequence.box.dropped', `Participant box grouping not represented: ${trimmed}`, lineNumber, trimmed);
      continue;
    }
    if (/^(?:Boundary|System_Boundary|Container_Boundary|Enterprise_Boundary|SHOW_LEGEND|LAYOUT_)\w*\s*\(/i.test(trimmed) || trimmed === '}' || trimmed === '{') {
      continue;
    }

    // Notes (single-line and multi-line)
    const noteMatch = trimmed.match(
      /^(?:h?r?note)\s+(?:(?:left|right)\s+of|over|across)\s*([^:]*)(?::\s*(.*))?$/i,
    );
    if (noteMatch) {
      const rawTargetStr = (noteMatch[1] ?? '').replace(/#[A-Za-z0-9]+/g, '').trim();
      const targets = rawTargetStr
        ? rawTargetStr
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .map((t) => ensureParticipant(t).id)
        : nodes.length > 0
          ? [nodes[nodes.length - 1].id]
          : [];
      if (noteMatch[2] !== undefined) {
        const noteText = noteMatch[2].trim().replace(/\\n/g, '\n');
        if (noteText && targets.length > 0) {
          notes.push({ text: noteText, participantIds: [...new Set(targets)] });
        }
      } else {
        inMultilineNote = { targets, lines: [] };
      }
      continue;
    }

    // Participant declarations (also handles `create participant X`)
    const createPrefix = /^create\s+/i.test(trimmed);
    const cleanedDecl = createPrefix ? trimmed.replace(/^create\s+/i, '') : trimmed;
    const partMatch = cleanedDecl.match(
      /^(participant|actor|boundary|control|entity|database|collections|queue)\s+(?:"([^"]+)"|([^\s#]+))(?:\s+as\s+(?:"([^"]+)"|([^\s#]+)))?(.*)$/i,
    );
    if (partMatch && PARTICIPANT_KEYWORDS.has(partMatch[1].toLowerCase())) {
      const role = partMatch[1].toLowerCase();
      const firstQuoted = partMatch[2];
      const firstBare = partMatch[3];
      const secondQuoted = partMatch[4];
      const secondBare = partMatch[5];
      const reversedOrder = firstBare !== undefined && secondQuoted !== undefined;
      const label = reversedOrder ? secondQuoted : (firstQuoted ?? firstBare);
      const alias = reversedOrder ? firstBare : (secondBare ?? secondQuoted ?? firstBare ?? firstQuoted);
      ensureParticipant(alias, role === 'actor' ? 'actor' : 'participant', label, role);
      continue;
    }

    // C4_Sequence element macros (Person, System, Container, Component)
    const c4Elem = trimmed.match(
      /^(Person|Person_Ext|System|System_Ext|SystemDb|Container|Container_Ext|ContainerDb|ContainerQueue|Component|Component_Ext|ComponentDb)\s*\(\s*([^,)]+)\s*,\s*"([^"]+)"/i,
    );
    if (c4Elem) {
      const role = c4Elem[1].toLowerCase();
      ensureParticipant(
        c4Elem[2].trim(),
        role.startsWith('person') ? 'actor' : 'participant',
        c4Elem[3].replace(/\\n/g, '\n'),
        role,
      );
      continue;
    }

    // C4_Sequence Rel macros
    const c4Rel = trimmed.match(
      /^(?:Rel|Rel_\w+|BiRel|BiRel_\w+)\s*\(\s*([^,)]+)\s*,\s*([^,)]+)\s*,\s*"([^"]*)"/i,
    );
    if (c4Rel) {
      const from = ensureParticipant(c4Rel[1].trim());
      const to = ensureParticipant(c4Rel[2].trim());
      appendMessage(from.id, to.id, 'sync', c4Rel[3].replace(/\\n/g, '\n'));
      continue;
    }

    // Activations / destroy
    const actMatch = trimmed.match(/^(activate|deactivate|destroy)\s+(?:"([^"]+)"|([^\s#]+))/i);
    if (actMatch) {
      const kind = actMatch[1].toLowerCase();
      const p = ensureParticipant(actMatch[2] ?? actMatch[3]);
      const last = edges[edges.length - 1];
      if (last) {
        if (kind === 'activate') startActivation(p.id, last.id);
        else endActivation(p.id, last.id);
      }
      continue;
    }

    // Return shorthand (`return result`)
    const retMatch = trimmed.match(/^return(?:\s+(.*))?$/i);
    if (retMatch) {
      const last = edges[edges.length - 1];
      const target = lastSenderStack.pop() ?? last?.source;
      const source = last?.target;
      if (source && target) {
        const edge = appendMessage(source, target, 'return', (retMatch[1] ?? '').trim());
        endActivation(source, edge.id);
      }
      continue;
    }

    // Combined fragments (alt, opt, loop, par, break, critical, group)
    const fragHead = trimmed.match(/^(alt|opt|loop|par|break|critical|group)(?:\s+(.*))?$/i);
    if (fragHead) {
      const rawKind = fragHead[1].toLowerCase();
      const guardText = (fragHead[2] ?? '').trim();
      if (fragmentStack.length > 0) {
        report(
          'info',
          'plantuml.sequence.nested-fragment.flattened',
          `Nested sequence fragment "${rawKind}" flattened into enclosing fragment`,
          lineNumber,
          trimmed,
        );
        fragmentStack.push({ nested: true });
        continue;
      }
      const mappedKind = (rawKind === 'group' ? 'opt' : rawKind) as InteractionFragment['kind'];
      const id = `fragment-${fragments.length + 1}`;
      const fragment: InteractionFragment = {
        id,
        kind: mappedKind,
        operands: [
          {
            id: operandId(id, 0),
            ...(guardText ? { guard: { id: guardId(id, 0), text: guardText } } : {}),
            messageIds: [],
          },
        ],
      };
      fragments.push(fragment);
      fragmentStack.push({ fragment, nested: false });
      continue;
    }

    const elseMatch = trimmed.match(/^else(?:\s+(.*))?$/i);
    if (elseMatch) {
      const top = fragmentStack[fragmentStack.length - 1];
      if (top?.fragment) {
        const guardText = (elseMatch[1] ?? '').trim();
        const ops = top.fragment.operands;
        ops.push({
          id: operandId(top.fragment.id, ops.length),
          ...(guardText ? { guard: { id: guardId(top.fragment.id, ops.length), text: guardText } } : {}),
          messageIds: [],
        });
      }
      continue;
    }

    if (/^end$/i.test(trimmed)) {
      fragmentStack.pop();
      continue;
    }

    // Lost/found boundary messages (`[-> Bob : ...` or `Alice ->] : ...`)
    const foundMatch = trimmed.match(/^\[[-.]+>>?\s*("[^"]+"|[^\s:+!-]+)(?:\s*:\s*(.*))?$/);
    if (foundMatch) {
      const target = ensureParticipant(foundMatch[1]);
      const label = foundMatch[2]?.trim() || undefined;
      lostFoundMessages.push({
        kind: 'found',
        participant: target.id,
        ...(label ? { label } : {}),
        afterMessageCount: edges.length,
      });
      report(
        'info',
        'plantuml.sequence.lost-found.degraded',
        `Found sequence message captured in metadata (GraphIR 4 0.2.5 target): ${trimmed}`,
        lineNumber,
        trimmed,
      );
      continue;
    }
    const lostMatch = trimmed.match(/^("[^"]+"|[^\s:<-]+)\s*[-.]+>>?\](?:\s*:\s*(.*))?$/);
    if (lostMatch) {
      const source = ensureParticipant(lostMatch[1]);
      const label = lostMatch[2]?.trim() || undefined;
      lostFoundMessages.push({
        kind: 'lost',
        participant: source.id,
        ...(label ? { label } : {}),
        afterMessageCount: edges.length,
      });
      report(
        'info',
        'plantuml.sequence.lost-found.degraded',
        `Lost sequence message captured in metadata (GraphIR 4 0.2.5 target): ${trimmed}`,
        lineNumber,
        trimmed,
      );
      continue;
    }
    if (/^\[<?-+>?|\s+<?-+>?\]/.test(trimmed)) {
      report(
        'info',
        'plantuml.sequence.lost-found.degraded',
        `Boundary lost/found sequence message degraded in GraphIR 3: ${trimmed}`,
        lineNumber,
        trimmed,
      );
      continue;
    }

    // Standard sequence message: `A -> B [++|--] : label`
    const msgMatch = trimmed.match(
      /^("[^"]+"|[^\s:<-]+)\s*(<<?(?:-\[#[^\]]+\]-?|--?|\.\.?)|(?:-\[#[^\]]+\]-?|--?|\.\.?)(?:>>?|>x|x|\\|\/)?)\s*("[^"]+"|[^\s:+!-]+)\s*(\+\+|--|\*\*|!!)?(?:\s*#[A-Za-z0-9]+)?(?:\s*:\s*(.*))?$/,
    );
    if (msgMatch && /[-.]/.test(msgMatch[2]) && (msgMatch[2].includes('>') || msgMatch[2].includes('<') || msgMatch[2].includes('\\') || msgMatch[2].includes('/'))) {
      const { token, reversed } = classifyArrow(msgMatch[2]);
      const left = ensureParticipant(msgMatch[1]);
      const right = ensureParticipant(msgMatch[3]);
      const src = reversed ? right : left;
      const dst = reversed ? left : right;
      const label = (msgMatch[5] ?? '').trim().replace(/\\n/g, '\n');

      const edge = appendMessage(src.id, dst.id, token, label);
      if (token === 'sync') lastSenderStack.push(src.id);

      const mod = msgMatch[4];
      if (mod === '++') startActivation(dst.id, edge.id);
      else if (mod === '--') endActivation(src.id, edge.id);
      continue;
    }

    report('info', 'plantuml.line.unparsed', `Line not recognised: ${trimmed}`, lineNumber, trimmed);
  }

  // Close any activations left open at EOF onto the final message so GraphIR stays valid
  const finalMsgId = edges[edges.length - 1]?.id;
  if (finalMsgId) {
    for (const [, stack] of openActivations) {
      for (const act of stack) {
        act.endMessageId = finalMsgId;
      }
    }
  }

  // Keep only non-empty fragments with valid operand counts for GraphIR 3
  const validFragments = fragments.filter((f) => {
    const hasAnyMsg = f.operands.some((op) => op.messageIds.length > 0);
    if (!hasAnyMsg) return false;
    if (f.kind === 'alt' && f.operands.length < 2) {
      f.kind = 'opt';
    }
    return true;
  });

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'plantuml-sequence',
    ...(options.graphName ?? graphName ? { name: options.graphName ?? graphName } : {}),
    nodes,
    edges,
    metadata: {
      notation: UML_SEQUENCE_NOTATION,
      ...(lostFoundMessages.length > 0 ? { custom: { lostFoundMessages } } : {}),
    },
    profile: UML_SEQUENCE_PROFILE,
    interaction: finalizeSequenceInteraction({
      ...deriveSequenceCore(nodes, edges),
      activations,
      fragments: validFragments,
      notes,
    }),
  };

  return finishParse(diagnostics, graph);
}
