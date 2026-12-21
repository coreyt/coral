/**
 * Clean-room PlantUML Activity Diagram (beta syntax) importer (IMP-09).
 *
 * Lowers PlantUML activity diagrams (`start`, `stop`, `end`, `kill`, `detach`,
 * single/multi-line `:action;` steps, `if`/`elseif`/`else`/`endif`,
 * `switch`/`case`/`endswitch`, `while`/`endwhile`, `repeat`/`repeat while`/
 * `backward`/`break`, `fork`/`split`, `partition`/`group`, `|Swimlane|`,
 * connectors `(A)`, arrow labels/styles, and `label`/`goto`) into GraphIR 3
 * (`metadata.notation = 'flowchart'`).
 */

import type {
  GraphEdge,
  GraphIR,
  GraphNode,
  LayoutOptions,
  ParseOptions,
  ParseResult,
} from '../types.js';
import { finishParse, parseDiagnostic, type ParseDiagnostic } from '../diagnostics.js';
import { IdAllocator, allocateEdgeId } from '../ids.js';

const NON_UML_START = /^@start(mindmap|gantt|json|salt|wbs|yaml|ditaa|math|chen)\b/i;

function stripCommentsAndStyle(source: string): string[] {
  const out: string[] = [];
  let inBlock = false;
  let inStyle = false;
  for (const raw of source.split('\n')) {
    const t = raw.trim();
    if (inBlock) {
      if (t.includes("'/") || t.includes('*/')) inBlock = false;
      continue;
    }
    if (inStyle) {
      if (/<\/style>/i.test(t)) inStyle = false;
      continue;
    }
    if (t.startsWith("/'") || t.startsWith('/*')) {
      if (!(t.includes("'/") && t.indexOf("'/") > 1) && !(t.includes('*/') && t.indexOf('*/') > 1)) {
        inBlock = true;
      }
      continue;
    }
    if (/^<style\b/i.test(t)) {
      if (!/<\/style>/i.test(t)) inStyle = true;
      continue;
    }
    if (!t || t.startsWith("'")) continue;
    out.push(t);
  }
  return out;
}

export function isPlantUmlActivitySource(source: string): boolean {
  const lines = stripCommentsAndStyle(source);
  let sawActionStart = false;
  for (const t of lines) {
    if (NON_UML_START.test(t)) return false;
    if (/^(?:start|stop)\s*$/i.test(t)) return true;
    // Activity action `:text;` or SDL terminator, excluding use-case actor `:User:`
    if (/^:[^:].*[;|<>\/\]}]\s*(?:<<[^>]+>>)?\s*$/.test(t) && !/^:[^:\n]+:(?:\s+as\s+\w+)?$/.test(t)) {
      return true;
    }
    if (t.startsWith(':')) {
      sawActionStart = true;
    } else if (sawActionStart && /;\s*(?:<<[^>]+>>)?\s*$/.test(t)) {
      return true;
    }
    if (/^(?:if|elseif|switch|while)\s*\(/i.test(t)) return true;
    if (/^(?:repeat|fork|split|endif|endswitch|endwhile|endfork|endsplit)\b/i.test(t)) return true;
  }
  return false;
}

function cleanCreoleText(raw: string): string {
  return raw
    .replace(/\[\[[^\s\]]+\s+([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/<\/?(?:b|i|u|s|font(?::[^>]*)?|color(?::[^>]*)?|size(?::[^>]*)?)>/gi, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\/\/([^/]+)\/\//g, '$1')
    .replace(/""([^"]+)""/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\\n/g, '\n')
    .trim();
}

function unquote(s: string): string {
  const t = s.trim();
  return t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1) : t;
}

interface FlowTail {
  nodeId: string;
  label?: string;
  lineStyle?: 'dashed' | 'dotted';
}

interface PendingArrow {
  label?: string;
  lineStyle?: 'dashed' | 'dotted';
}

type ControlFrame =
  | {
      kind: 'if';
      decisionId: string;
      completedTails: FlowTail[];
      hasElse: boolean;
      elseLabel?: string;
    }
  | {
      kind: 'switch';
      decisionId: string;
      completedTails: FlowTail[];
      startedCase: boolean;
    }
  | {
      kind: 'while';
      decisionId: string;
      noLabel?: string;
      breakTails: FlowTail[];
    }
  | {
      kind: 'repeat';
      entryNodeId?: string;
      backwardLabel?: string;
      breakTails: FlowTail[];
    }
  | {
      kind: 'fork' | 'split';
      forkNodeId: string;
      completedTails: FlowTail[];
    };

function parseArrowStyle(bracket: string | undefined): 'dashed' | 'dotted' | undefined {
  if (!bracket) return undefined;
  const b = bracket.toLowerCase();
  if (b.includes('dotted')) return 'dotted';
  if (b.includes('dashed')) return 'dashed';
  return undefined;
}

function actionNodeType(terminator: string, stereo: string | undefined): string {
  const s = stereo?.toLowerCase() ?? '';
  if (s === 'input' || s === 'output' || terminator === '/' || terminator === '<' || terminator === '>') {
    return 'io';
  }
  if (s === 'procedure' || terminator === '|') {
    return 'subroutine';
  }
  return 'process';
}

export function parsePlantUmlActivity(
  source: string,
  options: ParseOptions = {},
): ParseResult {
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const layoutOptions: LayoutOptions = { direction: 'DOWN' };

  let graphName: string | undefined;
  let tails: FlowTail[] = [];
  let pendingArrow: PendingArrow | undefined;
  const frames: ControlFrame[] = [];
  const partitionStack: GraphNode[] = [];
  const swimlanes = new Map<string, GraphNode>();
  let activeSwimlane: GraphNode | undefined;

  const labelTargets = new Map<string, string>();
  let pendingLabels: string[] = [];
  const pendingGotos: Array<{ fromTails: FlowTail[]; targetLabel: string; line: number }> = [];

  let inBlockComment = false;
  let inStyleBlock = false;
  let inMultilineNote = false;
  let skipBraceDepth = 0;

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

  const currentContainer = (): GraphNode | undefined =>
    partitionStack.length > 0 ? partitionStack[partitionStack.length - 1] : activeSwimlane;

  const attachNode = (node: GraphNode) => {
    const container = currentContainer();
    if (container) {
      node.parent = container.id;
      (container.children ??= []).push(node);
    } else {
      nodes.push(node);
    }
  };

  const addFlowEdge = (from: FlowTail, targetId: string, overrideLabel?: string) => {
    const label = overrideLabel ?? from.label ?? pendingArrow?.label;
    const lineStyle = from.lineStyle ?? pendingArrow?.lineStyle;
    edges.push({
      id: allocateEdgeId(from.nodeId, targetId, edgeIds),
      source: from.nodeId,
      target: targetId,
      type: 'flow',
      ...(label ? { label } : {}),
      ...(lineStyle ? { style: { lineStyle } } : {}),
    });
  };

  const emitNode = (
    type: string,
    label: string,
    opts?: { baseId?: string; properties?: Record<string, unknown>; connectFromTails?: boolean; setAsTail?: boolean },
  ): GraphNode => {
    const id = nodeIds.allocateFromLabel(opts?.baseId ?? (label || type));
    const node: GraphNode = {
      id,
      type,
      label,
      ...(opts?.properties ? { properties: opts.properties } : {}),
    };
    attachNode(node);

    // Bind any pending `label foo` anchors to this node
    if (pendingLabels.length > 0) {
      for (const lbl of pendingLabels) labelTargets.set(lbl, node.id);
      pendingLabels = [];
    }

    // Bind nearest repeat frame's entryNodeId if not yet set
    for (let k = frames.length - 1; k >= 0; k--) {
      const f = frames[k];
      if (f.kind === 'repeat' && !f.entryNodeId) {
        f.entryNodeId = node.id;
        break;
      }
    }

    if (opts?.connectFromTails !== false) {
      for (const t of tails) {
        addFlowEdge(t, node.id);
      }
      pendingArrow = undefined;
    }

    if (opts?.setAsTail !== false) {
      tails = [{ nodeId: node.id }];
    }
    return node;
  };

  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const trimmed = lines[i].trim();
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

    if (inStyleBlock) {
      if (/<\/style>/i.test(trimmed)) inStyleBlock = false;
      continue;
    }
    if (/^<style\b/i.test(trimmed)) {
      report('info', 'plantuml.activity.directive.dropped', 'Style block is not represented in GraphIR', lineNumber, trimmed);
      if (!/<\/style>/i.test(trimmed)) inStyleBlock = true;
      continue;
    }

    if (inMultilineNote) {
      if (/^end\s*note\b/i.test(trimmed)) inMultilineNote = false;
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

    if (/^title\s+(.+)$/i.test(trimmed)) {
      const m = trimmed.match(/^title\s+(.+)$/i)!;
      graphName = cleanCreoleText(m[1]);
      continue;
    }

    if (/^(?:skinparam|!include|!theme|!define|!if|!else|!endif|!|hide|show|scale|legend|end\s*legend|header|footer|caption|pragma)\b/i.test(trimmed)) {
      report('info', 'plantuml.activity.directive.dropped', `Directive not represented: ${trimmed}`, lineNumber, trimmed);
      if (trimmed.endsWith('{') && !trimmed.includes('}')) skipBraceDepth = 1;
      continue;
    }

    if (/^(?:floating\s+)?note\b/i.test(trimmed)) {
      report('info', 'plantuml.note.dropped', `notes are not represented: ${trimmed}`, lineNumber, trimmed);
      if (!/:/.test(trimmed)) inMultilineNote = true;
      continue;
    }

    // Closing partition/group brace
    if (trimmed === '}') {
      if (partitionStack.length > 0) partitionStack.pop();
      else report('error', 'plantuml.brace.unparsed', 'Unmatched closing brace', lineNumber, trimmed);
      continue;
    }

    // Swimlane: `|Lane|` or `|#color|Lane|`
    const swimMatch = trimmed.match(/^\|(?:#[^|]+\|)?([^|]+)\|$/);
    if (swimMatch) {
      const laneName = cleanCreoleText(swimMatch[1]);
      let lane = swimlanes.get(laneName);
      if (!lane) {
        const id = nodeIds.allocateFromLabel(laneName);
        lane = {
          id,
          type: 'group',
          label: laneName,
          children: [],
          properties: { swimlane: true },
        };
        swimlanes.set(laneName, lane);
        nodes.push(lane);
      }
      activeSwimlane = lane;
      continue;
    }

    // Partition / package / group / rectangle container
    const partMatch = trimmed.match(
      /^(?:partition|package|group|rectangle|card)\s+(?:#\S+\s+)?(?:"([^"]+)"|([^\s{]+))(?:\s*\{\s*)?$/i,
    );
    if (partMatch && trimmed.endsWith('{')) {
      const label = cleanCreoleText(partMatch[1] ?? partMatch[2]);
      const id = nodeIds.allocateFromLabel(label);
      const groupNode: GraphNode = { id, type: 'group', label, children: [] };
      attachNode(groupNode);
      partitionStack.push(groupNode);
      continue;
    }

    // Arrow annotation: `-> label;` or `-[#blue,dashed]-> label;` (single or multi-line)
    const arrowMatch = trimmed.match(/^-(?:\[([^\]]+)\]-)?>(?:\s*(.*))?$/);
    if (arrowMatch) {
      const lineStyle = parseArrowStyle(arrowMatch[1]);
      let rest = arrowMatch[2]?.trim() ?? '';
      if (rest && !rest.endsWith(';')) {
        while (i + 1 < lines.length && !rest.endsWith(';')) {
          const next = lines[i + 1].trim();
          // Stop if next line looks like a new statement instead of arrow text continuation
          if (/^(?:start|stop|end|kill|detach|:|if\b|else|endif|switch|case|endswitch|while|endwhile|repeat|fork|split|\||\}|@enduml)/i.test(next)) {
            break;
          }
          i++;
          rest += '\n' + next;
        }
      }
      const label = rest ? cleanCreoleText(rest.replace(/;+$/, '')) : undefined;
      pendingArrow = {
        ...(label ? { label } : {}),
        ...(lineStyle ? { lineStyle } : {}),
      };
      continue;
    }

    // Terminals: start / stop / end / kill / detach
    if (/^start\s*$/i.test(trimmed)) {
      emitNode('terminal', 'Start', { baseId: 'start' });
      continue;
    }
    if (/^(stop|end|kill)\s*$/i.test(trimmed)) {
      const kw = trimmed.toLowerCase();
      const label = kw === 'stop' ? 'Stop' : kw === 'end' ? 'End' : 'Kill';
      emitNode('terminal', label, { baseId: kw, setAsTail: false });
      tails = [];
      continue;
    }
    if (/^detach\s*$/i.test(trimmed)) {
      tails = [];
      pendingArrow = undefined;
      continue;
    }

    // Connector circle `(A)` or `#color:(A)`
    const connMatch = trimmed.match(/^(?:#\S+:)?\(([^)]+)\)\s*$/);
    if (connMatch) {
      const text = cleanCreoleText(connMatch[1]);
      emitNode('process', text, { baseId: `conn_${text}`, properties: { activityKind: 'connector' } });
      continue;
    }

    // `label name` / `goto name`
    const labelStmt = trimmed.match(/^label\s+([^\s;]+)$/i);
    if (labelStmt) {
      pendingLabels.push(labelStmt[1]);
      continue;
    }
    const gotoStmt = trimmed.match(/^goto\s+([^\s;]+)$/i);
    if (gotoStmt) {
      pendingGotos.push({ fromTails: tails, targetLabel: gotoStmt[1], line: lineNumber });
      tails = [];
      pendingArrow = undefined;
      continue;
    }

    // `break` inside repeat/while loop
    if (/^break\s*$/i.test(trimmed)) {
      let loopFrame: Extract<ControlFrame, { kind: 'while' | 'repeat' }> | undefined;
      for (let k = frames.length - 1; k >= 0; k--) {
        const f = frames[k];
        if (f.kind === 'while' || f.kind === 'repeat') {
          loopFrame = f;
          break;
        }
      }
      if (loopFrame) {
        loopFrame.breakTails.push(...tails);
      }
      tails = [];
      continue;
    }

    // `if (cond) [is|equals (val)] then [(yes)]`
    const ifMatch = trimmed.match(
      /^if\s*\(([^)]*)\)(?:\s*(?:is|equals)\s*\(([^)]*)\))?\s*then(?:\s*\(([^)]*)\))?\s*$/i,
    );
    if (ifMatch) {
      const cond = cleanCreoleText(ifMatch[1]);
      const branchLabel = cleanCreoleText(ifMatch[3] ?? ifMatch[2] ?? 'yes');
      const decision = emitNode('decision', cond || 'Condition', { baseId: 'if', setAsTail: false });
      frames.push({
        kind: 'if',
        decisionId: decision.id,
        completedTails: [],
        hasElse: false,
      });
      tails = [{ nodeId: decision.id, label: branchLabel }];
      continue;
    }

    // `elseif (cond) [is|equals (val)] then [(yes)]`
    const elseifMatch = trimmed.match(
      /^(?:\(([^)]*)\)\s*)?elseif\s*\(([^)]*)\)(?:\s*(?:is|equals)\s*\(([^)]*)\))?\s*then(?:\s*\(([^)]*)\))?\s*$/i,
    );
    if (elseifMatch) {
      const top = frames[frames.length - 1];
      if (top?.kind === 'if') {
        top.completedTails.push(...tails);
        const noLabel = cleanCreoleText(elseifMatch[1] ?? top.elseLabel ?? 'no');
        tails = [{ nodeId: top.decisionId, label: noLabel }];
        const cond = cleanCreoleText(elseifMatch[2]);
        const yesLabel = cleanCreoleText(elseifMatch[4] ?? elseifMatch[3] ?? 'yes');
        const nextDec = emitNode('decision', cond || 'Condition', { baseId: 'elseif', setAsTail: false });
        top.decisionId = nextDec.id;
        tails = [{ nodeId: nextDec.id, label: yesLabel }];
        continue;
      }
    }

    // `else [(no)]`
    const elseMatch = trimmed.match(/^else(?:\s*\(([^)]*)\))?\s*$/i);
    if (elseMatch) {
      const top = frames[frames.length - 1];
      if (top?.kind === 'if') {
        top.completedTails.push(...tails);
        top.hasElse = true;
        const noLabel = cleanCreoleText(elseMatch[1] ?? 'no');
        tails = [{ nodeId: top.decisionId, label: noLabel }];
        continue;
      }
    }

    // `endif`
    if (/^endif\s*$/i.test(trimmed)) {
      const top = frames.pop();
      if (top?.kind === 'if') {
        top.completedTails.push(...tails);
        if (!top.hasElse) {
          top.completedTails.push({ nodeId: top.decisionId, label: 'no' });
        }
        tails = top.completedTails;
      }
      continue;
    }

    // `switch (expr)` / `case (val)` / `endswitch`
    const switchMatch = trimmed.match(/^switch\s*\(([^)]*)\)\s*$/i);
    if (switchMatch) {
      const cond = cleanCreoleText(switchMatch[1]);
      const dec = emitNode('decision', cond || 'Switch', { baseId: 'switch', setAsTail: false });
      frames.push({ kind: 'switch', decisionId: dec.id, completedTails: [], startedCase: false });
      tails = [];
      continue;
    }
    const caseMatch = trimmed.match(/^case\s*\(([^)]*)\)\s*$/i);
    if (caseMatch) {
      const top = frames[frames.length - 1];
      if (top?.kind === 'switch') {
        if (top.startedCase) top.completedTails.push(...tails);
        top.startedCase = true;
        tails = [{ nodeId: top.decisionId, label: cleanCreoleText(caseMatch[1]) }];
        continue;
      }
    }
    if (/^endswitch\s*$/i.test(trimmed)) {
      const top = frames.pop();
      if (top?.kind === 'switch') {
        if (top.startedCase) top.completedTails.push(...tails);
        tails = top.completedTails;
      }
      continue;
    }

    // `while (cond) [is (yes)]` / `endwhile [(no)]`
    const whileMatch = trimmed.match(/^while\s*\(([^)]*)\)(?:\s*is\s*\(([^)]*)\))?\s*$/i);
    if (whileMatch) {
      const cond = cleanCreoleText(whileMatch[1]);
      const yesLabel = cleanCreoleText(whileMatch[2] ?? 'yes');
      const dec = emitNode('decision', cond || 'While', { baseId: 'while', setAsTail: false });
      frames.push({ kind: 'while', decisionId: dec.id, breakTails: [] });
      tails = [{ nodeId: dec.id, label: yesLabel }];
      continue;
    }
    const endwhileMatch = trimmed.match(/^endwhile(?:\s*\(([^)]*)\))?\s*$/i);
    if (endwhileMatch) {
      const top = frames.pop();
      if (top?.kind === 'while') {
        for (const t of tails) addFlowEdge(t, top.decisionId);
        pendingArrow = undefined;
        const noLabel = cleanCreoleText(endwhileMatch[1] ?? top.noLabel ?? 'no');
        tails = [{ nodeId: top.decisionId, label: noLabel }, ...top.breakTails];
      }
      continue;
    }

    // `repeat [:init;]`
    const repeatMatch = trimmed.match(/^repeat(?:\s+:([^;]+);)?\s*$/i);
    if (repeatMatch && !/^repeat\s+while\b/i.test(trimmed)) {
      let entryNodeId: string | undefined;
      if (repeatMatch[1]) {
        const initNode = emitNode('process', cleanCreoleText(repeatMatch[1]));
        entryNodeId = initNode.id;
      }
      frames.push({ kind: 'repeat', entryNodeId, breakTails: [] });
      continue;
    }

    // `backward :step;` inside repeat/while
    const backwardMatch = trimmed.match(/^backward\s+:(.+?)[;|<>\/\]}]\s*(?:<<[^>]+>>)?\s*$/i);
    if (backwardMatch) {
      const top = frames[frames.length - 1];
      if (top?.kind === 'repeat') {
        top.backwardLabel = cleanCreoleText(backwardMatch[1]);
        continue;
      }
    }

    // `repeat while (cond) [is (yes)] [not (no)]`
    const repeatWhileMatch = trimmed.match(
      /^repeat\s+while\s*\(([^)]*)\)(?:\s*is\s*\(([^)]*)\))?(?:\s*not\s*\(([^)]*)\))?(?:\s*->\s*([^;]+);?)?\s*$/i,
    );
    if (repeatWhileMatch) {
      const top = frames.pop();
      const cond = cleanCreoleText(repeatWhileMatch[1]);
      const yesLabel = cleanCreoleText(repeatWhileMatch[2] ?? 'yes');
      const noLabel = cleanCreoleText(repeatWhileMatch[3] ?? repeatWhileMatch[4] ?? 'no');
      const dec = emitNode('decision', cond || 'Repeat?', { baseId: 'repeat_while', setAsTail: false });
      if (top?.kind === 'repeat' && top.entryNodeId) {
        if (top.backwardLabel) {
          const backNode = emitNode('process', top.backwardLabel, {
            connectFromTails: false,
            setAsTail: false,
          });
          addFlowEdge({ nodeId: dec.id, label: yesLabel }, backNode.id);
          addFlowEdge({ nodeId: backNode.id }, top.entryNodeId);
        } else {
          addFlowEdge({ nodeId: dec.id, label: yesLabel }, top.entryNodeId);
        }
        tails = [{ nodeId: dec.id, label: noLabel }, ...top.breakTails];
      } else {
        tails = [{ nodeId: dec.id, label: noLabel }];
      }
      continue;
    }

    // `fork` / `split` / `fork again` / `split again` / `end fork` / `end merge` / `end split`
    if (/^(fork|split)\s*$/i.test(trimmed)) {
      const kind = trimmed.toLowerCase() as 'fork' | 'split';
      const forkNode = emitNode('process', kind === 'fork' ? 'Fork' : 'Split', {
        baseId: kind,
        properties: { activityKind: kind },
        setAsTail: false,
      });
      frames.push({ kind, forkNodeId: forkNode.id, completedTails: [] });
      tails = [{ nodeId: forkNode.id }];
      continue;
    }
    if (/^(fork|split)\s+again\s*$/i.test(trimmed)) {
      const top = frames[frames.length - 1];
      if (top && (top.kind === 'fork' || top.kind === 'split')) {
        top.completedTails.push(...tails);
        tails = [{ nodeId: top.forkNodeId }];
        continue;
      }
    }
    if (/^(?:end\s*(?:fork|merge|split)|endfork|endsplit)\b/i.test(trimmed)) {
      const top = frames.pop();
      if (top && (top.kind === 'fork' || top.kind === 'split')) {
        top.completedTails.push(...tails);
        if (top.completedTails.length > 1) {
          const joinKind = /merge/i.test(trimmed) ? 'merge' : 'join';
          const joinNode = emitNode('process', joinKind === 'merge' ? 'Merge' : 'Join', {
            baseId: joinKind,
            properties: { activityKind: joinKind },
            connectFromTails: false,
            setAsTail: false,
          });
          for (const t of top.completedTails) addFlowEdge(t, joinNode.id);
          tails = [{ nodeId: joinNode.id }];
        } else {
          tails = top.completedTails;
        }
      }
      continue;
    }

    // Activity action: `[#color]:Text;` (single or multi-line, optional `<<stereo>>`)
    if (/^(?:#\S+)?:/.test(trimmed)) {
      let combined = trimmed.replace(/^#\S+:/, ':');
      // Accumulate multi-line action until an action terminator `;`, `|`, `<`, `>`, `/`, `]`, `}`
      while (
        !/[;|<>\/\]}]\s*(?:<<[^>]+>>)?\s*$/.test(combined) &&
        i + 1 < lines.length
      ) {
        const nextLine = lines[i + 1].trim();
        if (/^@enduml\b/i.test(nextLine)) break;
        i++;
        combined += '\n' + nextLine;
      }
      const actMatch = combined.match(/^:([\s\S]*?)([;|<>\/\]}])\s*(?:<<([^>]+)>>)?\s*$/);
      if (actMatch) {
        const label = cleanCreoleText(actMatch[1]);
        const term = actMatch[2];
        const stereo = actMatch[3]?.trim();
        const nodeType = actionNodeType(term, stereo);
        emitNode(nodeType, label || 'Action', {
          ...(stereo && !stereo.startsWith('#') ? { properties: { stereotype: stereo } } : {}),
        });
        continue;
      }
    }

    report('warning', 'plantuml.activity.line.unparsed', `Unrecognized activity statement: ${trimmed}`, lineNumber, trimmed);
  }

  // Resolve `goto` edges
  for (const g of pendingGotos) {
    const targetId = labelTargets.get(g.targetLabel);
    if (targetId) {
      for (const t of g.fromTails) addFlowEdge(t, targetId);
    } else {
      report('warning', 'plantuml.activity.goto.unresolved', `Unresolved goto label "${g.targetLabel}"`, g.line);
    }
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'plantuml-activity',
    ...(graphName ?? options.graphName ? { name: graphName ?? options.graphName } : {}),
    nodes,
    edges,
    layoutOptions,
    metadata: {
      notation: 'flowchart',
      custom: { sourceDialect: 'plantuml-activity' },
    },
  };

  return finishParse(diagnostics, graph);
}
