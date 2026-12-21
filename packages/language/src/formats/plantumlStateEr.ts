/**
 * Clean-room PlantUML State & Entity-Relationship (IE + Chen) importer (IMP-08).
 *
 * Lowers:
 * - PlantUML `state` diagrams (`[*]`, `state`, composite states, pseudostates,
 *   history `[H]`/`[H*]`, internal descriptions/behaviors, transitions) into
 *   GraphIR 3 (`metadata.notation = 'uml-state'`).
 * - PlantUML ER diagrams — both Information Engineering / Crow's Foot (`entity`,
 *   `||--o{`, `}o..||`, etc.) and Chen (`@startchen`, `entity`, `relationship`,
 *   composite attributes, `-N-`/`-1-`/`=1=` participation links, subclass/union
 *   groups) — into GraphIR 3 (`metadata.notation = 'erd'`) with canonical
 *   GraphIR 3 `sourceEnd`/`targetEnd` Crow's Foot markers.
 */

import type {
  EndpointMarker,
  GraphEdge,
  GraphIR,
  GraphNode,
  LayoutOptions,
  ParseOptions,
  ParseResult,
  RelationshipEnd,
} from '../types.js';
import { finishParse, parseDiagnostic, type ParseDiagnostic } from '../diagnostics.js';
import { IdAllocator, allocateEdgeId } from '../ids.js';

const NON_UML_START = /^@start(mindmap|gantt|json|salt|wbs|yaml|ditaa|math)\b/i;

/** Crow's Foot endpoint token -> GraphIR 3 EndpointMarker kind. */
const CROWS_FOOT_LEFT: Readonly<Record<string, EndpointMarker['kind']>> = {
  '||': 'one',
  '|': 'one',
  '|o': 'zero-or-one',
  'o|': 'zero-or-one',
  '}|': 'one-or-many',
  '|{': 'one-or-many',
  '}o': 'zero-or-many',
  'o{': 'zero-or-many',
  '}': 'crow-foot',
  '{': 'crow-foot',
};

const CROWS_FOOT_RIGHT: Readonly<Record<string, EndpointMarker['kind']>> = {
  '||': 'one',
  '|': 'one',
  'o|': 'zero-or-one',
  '|o': 'zero-or-one',
  '|{': 'one-or-many',
  '}|': 'one-or-many',
  'o{': 'zero-or-many',
  '}o': 'zero-or-many',
  '{': 'crow-foot',
  '}': 'crow-foot',
};

const CROWS_FOOT_LINK_RE =
  /(?:\|\||\|o|o\||\}\||\|\{|\}o|o\{)[-.]+(?:\[[^\]]+\][-.]+)?(?:\|\||\|o|o\||\}\||\|\{|\}o|o\{)/;

function stripCommentsAndStyleBlocks(source: string): string[] {
  const out: string[] = [];
  let inBlockComment = false;
  let inStyle = false;
  for (const raw of source.split('\n')) {
    const t = raw.trim();
    if (inBlockComment) {
      if (t.includes("'/") || t.includes('*/')) inBlockComment = false;
      continue;
    }
    if (inStyle) {
      if (/<\/style>/i.test(t)) inStyle = false;
      continue;
    }
    if (t.startsWith("/'") || t.startsWith('/*')) {
      if (!(t.includes("'/") && t.indexOf("'/") > 1) && !(t.includes('*/') && t.indexOf('*/') > 1)) {
        inBlockComment = true;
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

export function isPlantUmlErSource(source: string): boolean {
  if (/^\s*@startchen\b/im.test(source)) return true;
  const lines = stripCommentsAndStyleBlocks(source);
  for (const line of lines) {
    if (NON_UML_START.test(line)) return false;
    if (CROWS_FOOT_LINK_RE.test(line)) return true;
    if (/^entity\s+(?:"[^"]+"|[^\s{]+)(?:\s+as\s+(?:"[^"]+"|[^\s{]+))?.*\{\s*$/i.test(line)) {
      return true;
    }
  }
  return false;
}

export function isPlantUmlStateSource(source: string): boolean {
  if (/^\s*@startchen\b/im.test(source)) return false;
  const lines = stripCommentsAndStyleBlocks(source);
  for (const line of lines) {
    if (NON_UML_START.test(line)) return false;
    if (/^\[\*\]\s*[-.]+(?:\[[^\]]+\][-.]*)?(?:up|down|left|right|u|d|l|r)?[-.]*>/i.test(line)) {
      return true;
    }
    if (/[-.]+>\s*\[\*\]/.test(line)) return true;
    if (/^state\s+(?:"[^"]+"|[^\s{]+)/i.test(line)) return true;
  }
  return false;
}

// ============================================================================
// PlantUML State Diagram Parser (`uml-state`)
// ============================================================================

function unquote(s: string): string {
  const t = s.trim();
  return t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1) : t;
}

function normalizeLabelText(raw: string): string {
  return raw.replace(/\\n/g, '\n').trim();
}

function stripInlineStyleTokens(s: string): string {
  return s
    .replace(/\[\[[^\]]+\]\]/g, '')
    .replace(/\s+##?(?:\[[^\]]+\])?[^\s{]*/g, '')
    .trim();
}

function parseTypedStateBehavior(text: string): { kind: 'entry' | 'do' | 'exit'; text: string } | undefined {
  const m = text.trim().match(/^(entry|do|exit)\s*[:/]\s*(.+)$/i);
  if (!m) return undefined;
  const body = m[2].trim();
  if (!body) return undefined;
  return { kind: m[1].toLowerCase() as 'entry' | 'do' | 'exit', text: body };
}

function appendStateBehavior(node: GraphNode, rawText: string) {
  const text = normalizeLabelText(rawText);
  const prev = Array.isArray(node.properties?.behaviors) ? (node.properties.behaviors as string[]) : [];
  const typed = parseTypedStateBehavior(text);
  const prevTyped = Array.isArray(node.properties?.stateBehaviors0221)
    ? (node.properties.stateBehaviors0221 as Array<{ kind: 'entry' | 'do' | 'exit'; text: string }>)
    : [];
  node.properties = {
    ...(node.properties ?? {}),
    behaviors: [...prev, text],
    ...(typed ? { stateBehaviors0221: [...prevTyped, typed] } : {}),
  };
  node.description = node.description ? `${node.description}\n${text}` : text;
}

function mapStateStereotype(stereo: string | undefined): {
  type: string;
  pseudostate?: string;
} {
  if (!stereo) return { type: 'state' };
  const s = stereo.toLowerCase();
  if (s === 'start') return { type: 'initial', pseudostate: 'initial' };
  if (s === 'end') return { type: 'final', pseudostate: 'final' };
  if (s === 'terminate') return { type: 'terminate', pseudostate: 'terminate' };
  if (s === 'choice') return { type: 'choice', pseudostate: 'choice' };
  if (s === 'fork') return { type: 'fork', pseudostate: 'fork' };
  if (s === 'join') return { type: 'join', pseudostate: 'join' };
  if (s === 'entrypoint') return { type: 'entryPoint', pseudostate: 'entryPoint' };
  if (s === 'exitpoint') return { type: 'exitPoint', pseudostate: 'exitPoint' };
  if (s === 'history') return { type: 'history', pseudostate: 'history' };
  if (s === 'deephistory') return { type: 'deepHistory', pseudostate: 'deepHistory' };
  if (
    s === 'inputpin' ||
    s === 'outputpin' ||
    s === 'expansioninput' ||
    s === 'expansionoutput'
  ) {
    return { type: 'state', pseudostate: stereo };
  }
  return { type: 'state' };
}

export function parsePlantUmlState(
  source: string,
  options: ParseOptions = {},
): ParseResult {
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const byName = new Map<string, GraphNode>();
  const layoutOptions: LayoutOptions = {};

  let graphName: string | undefined;
  const compositeStack: GraphNode[] = [];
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

  const currentComposite = (): GraphNode | undefined =>
    compositeStack.length > 0 ? compositeStack[compositeStack.length - 1] : undefined;

  const attachNode = (node: GraphNode) => {
    const parent = currentComposite();
    if (parent) {
      node.parent = parent.id;
      (parent.children ??= []).push(node);
    } else {
      nodes.push(node);
    }
  };

  const ensureState = (
    rawName: string,
    opts?: { alias?: string; type?: string; pseudostate?: string; stereotype?: string; composite?: boolean },
  ): GraphNode => {
    const key = opts?.alias ?? rawName;
    const existing = byName.get(key) ?? byName.get(rawName);
    if (existing) {
      if (opts?.composite && existing.type !== 'composite') {
        existing.type = 'composite';
        existing.children ??= [];
      }
      if (opts?.type && opts.type !== 'state' && existing.type === 'state') {
        existing.type = opts.type;
      }
      if (opts?.alias && rawName !== opts.alias) {
        existing.label = normalizeLabelText(rawName);
      }
      if (opts?.pseudostate) {
        existing.properties = { ...(existing.properties ?? {}), pseudostate: opts.pseudostate };
      }
      if (opts?.stereotype) {
        existing.properties = { ...(existing.properties ?? {}), stereotype: opts.stereotype };
      }
      return existing;
    }

    const id = nodeIds.reserve(key) ? key : nodeIds.allocateFromLabel(key);
    const type = opts?.composite ? 'composite' : (opts?.type ?? 'state');
    const node: GraphNode = {
      id,
      type,
      label: normalizeLabelText(rawName),
      ...(opts?.composite ? { children: [] } : {}),
    };
    const props: Record<string, unknown> = {};
    if (opts?.pseudostate) props.pseudostate = opts.pseudostate;
    if (opts?.stereotype) props.stereotype = opts.stereotype;
    if (Object.keys(props).length > 0) node.properties = props;

    byName.set(key, node);
    byName.set(rawName, node);
    byName.set(id, node);
    attachNode(node);
    return node;
  };

  const ensureEndpoint = (token: string, role: 'source' | 'target'): GraphNode => {
    const t = token.trim();
    const parent = currentComposite();
    const scopeKey = parent ? `${parent.id}::` : 'root::';

    if (t === '[*]') {
      const specialKey = role === 'source' ? `${scopeKey}__initial__` : `${scopeKey}__final__`;
      const existing = byName.get(specialKey);
      if (existing) return existing;
      const base = role === 'source'
        ? (parent ? `${parent.id}_start` : 'start')
        : (parent ? `${parent.id}_end` : 'end');
      const id = nodeIds.reserve(base) ? base : nodeIds.allocateFromLabel(base);
      const node: GraphNode = {
        id,
        type: role === 'source' ? 'initial' : 'final',
        label: role === 'source' ? 'Initial' : 'Final',
      };
      byName.set(specialKey, node);
      byName.set(id, node);
      attachNode(node);
      return node;
    }

    if (t === '[H]' || t === '[H*]' || /^[\w.$]+\[H\*?\]$/.test(t)) {
      const deep = t.endsWith('[H*]');
      const qualified = t.includes('[') && !t.startsWith('[');
      const ownerPrefix = qualified ? t.slice(0, t.indexOf('[')) : '';
      const specialKey = `${ownerPrefix || scopeKey}__history_${deep ? 'deep' : 'shallow'}__`;
      const existing = byName.get(specialKey);
      if (existing) return existing;
      const base = ownerPrefix
        ? `${ownerPrefix}_${deep ? 'deep_history' : 'history'}`
        : parent
          ? `${parent.id}_${deep ? 'deep_history' : 'history'}`
          : (deep ? 'deep_history' : 'history');
      const id = nodeIds.reserve(base) ? base : nodeIds.allocateFromLabel(base);
      const node: GraphNode = {
        id,
        type: deep ? 'deepHistory' : 'history',
        label: deep ? 'H*' : 'H',
        properties: {
          pseudostate: deep ? 'deep-history' : 'history',
          ...(ownerPrefix ? { targetState: ownerPrefix } : {}),
        },
      };
      byName.set(specialKey, node);
      byName.set(id, node);
      attachNode(node);
      return node;
    }

    return ensureState(unquote(t));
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
      report('info', 'plantuml.state.directive.dropped', 'Style block is not represented in GraphIR', lineNumber, trimmed);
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

    if (trimmed === '}') {
      if (compositeStack.length > 0) compositeStack.pop();
      else report('error', 'plantuml.brace.unparsed', 'Unmatched closing brace', lineNumber, trimmed);
      continue;
    }

    // Orthogonal concurrent region separator inside composite state
    if ((trimmed === '--' || trimmed === '||') && compositeStack.length > 0) {
      report(
        'info',
        'plantuml.state.region.degraded',
        'Concurrent region separator is not preserved; inner states remain inside the composite',
        lineNumber,
        trimmed,
      );
      continue;
    }

    if (/^left\s+to\s+right\s+direction\b/i.test(trimmed)) {
      layoutOptions.direction = 'RIGHT';
      continue;
    }
    if (/^top\s+to\s+bottom\s+direction\b/i.test(trimmed)) {
      layoutOptions.direction = 'DOWN';
      continue;
    }
    const titleMatch = trimmed.match(/^(?:title|mainframe)\s+(.+)$/i);
    if (titleMatch) {
      graphName = titleMatch[1].trim();
      continue;
    }

    if (/^(?:skinparam|!include|!theme|!define|!if|!else|!endif|!|hide|show|scale|legend|end\s*legend|together|header|footer|caption)\b/i.test(trimmed)) {
      report('info', 'plantuml.state.directive.dropped', `Directive not represented: ${trimmed}`, lineNumber, trimmed);
      if (trimmed.endsWith('{') && !trimmed.includes('}')) skipBraceDepth = 1;
      continue;
    }

    if (/^note\b/i.test(trimmed)) {
      report('info', 'plantuml.note.dropped', `notes are not represented: ${trimmed}`, lineNumber, trimmed);
      if (!/:/.test(trimmed)) inMultilineNote = true;
      continue;
    }

    // State declaration: `state "Label" as id [<<stereo>>] [#style] [{]` or `state id [<<stereo>>] [#style] [{]`
    if (/^state\b/i.test(trimmed)) {
      const inlineEmptyBlock = /\}\s*$/.test(trimmed) && trimmed.includes('{');
      const opensBrace = !inlineEmptyBlock && trimmed.endsWith('{');
      let body = inlineEmptyBlock
        ? trimmed.slice(0, trimmed.indexOf('{')).trim()
        : (opensBrace ? trimmed.slice(0, -1).trim() : trimmed);

      // Extract optional description `state Foo : desc`
      let inlineDesc: string | undefined;
      if (!opensBrace && !inlineEmptyBlock) {
        const colonIdx = body.indexOf(':');
        // Make sure ':' is not inside quotes or #style
        if (colonIdx > 0) {
          const beforeColon = body.slice(0, colonIdx);
          const quoteCount = (beforeColon.match(/"/g) ?? []).length;
          if (quoteCount % 2 === 0 && !/#\S*$/.test(beforeColon)) {
            inlineDesc = body.slice(colonIdx + 1).trim();
            body = beforeColon.trim();
          }
        }
      }

      const stereoMatch = body.match(/<<([^>]+)>>/);
      const stereo = stereoMatch?.[1]?.trim();
      body = stripInlineStyleTokens(body.replace(/<<[^>]+>>/g, '').trim());

      const m = body.match(
        /^state\s+(?:"([^"]+)"\s+as\s+([^\s{]+)|"([^"]+)"|([^\s{]+)(?:\s+as\s+(?:"([^"]+)"|([^\s{]+)))?)$/i,
      );
      if (m) {
        const label = m[1] ?? m[3] ?? m[5] ?? m[4];
        const alias = m[2] ?? m[6] ?? (m[1] ? undefined : m[4]);
        const mapped = mapStateStereotype(stereo);
        const isComposite = opensBrace || inlineEmptyBlock;
        const node = ensureState(label, {
          alias,
          type: mapped.type,
          pseudostate: mapped.pseudostate,
          stereotype: stereo,
          composite: isComposite,
        });
        if (inlineDesc) {
          appendStateBehavior(node, inlineDesc);
        }
        if (opensBrace) compositeStack.push(node);
        continue;
      }
    }

    // Transition: `A --> B [: label]`, `A -left[#red,dashed]-> B`, `A -[hidden]-> B`, `A <-- B`
    const transMatch = trimmed.match(
      /^(\[\*\]|(?:[\w.$]+)?\[H\*?\]|"[^"]+"|[\w.$]+)\s*(<?[-.]+(?:\[[^\]]+\]|up|down|left|right|u|d|l|r|[-.])+>?|<?[-.]+>?)\s*(\[\*\]|(?:[\w.$]+)?\[H\*?\]|"[^"]+"|[\w.$]+)(?:\s*:\s*(.*))?$/i,
    );
    if (transMatch && (transMatch[2].includes('>') || transMatch[2].includes('<'))) {
      const rawLeft = transMatch[1];
      const rawArrow = transMatch[2];
      const rawRight = transMatch[3];
      const label = transMatch[4]?.trim();

      const reversed = rawArrow.startsWith('<') && !rawArrow.endsWith('>');
      const srcToken = reversed ? rawRight : rawLeft;
      const dstToken = reversed ? rawLeft : rawRight;

      const srcNode = ensureEndpoint(srcToken, 'source');
      const dstNode = ensureEndpoint(dstToken, 'target');

      const bracketMeta = rawArrow.match(/\[([^\]]+)\]/)?.[1]?.toLowerCase() ?? '';
      const isHidden = bracketMeta.includes('hidden');
      const isDotted = bracketMeta.includes('dotted');
      const isDashed = bracketMeta.includes('dashed') || rawArrow.includes('..');

      if (isHidden) {
        report('info', 'plantuml.state.hidden-edge.degraded', `Hidden layout transition preserved as dotted edge: ${trimmed}`, lineNumber, trimmed);
      }

      const edge: GraphEdge = {
        id: allocateEdgeId(srcNode.id, dstNode.id, edgeIds),
        source: srcNode.id,
        target: dstNode.id,
        type: 'transition',
        ...(label ? { label: normalizeLabelText(label) } : {}),
        ...(isHidden || isDotted
          ? { style: { lineStyle: 'dotted' } }
          : isDashed
            ? { style: { lineStyle: 'dashed' } }
            : {}),
      };
      edges.push(edge);
      continue;
    }

    // State internal description / behavior: `StateName : entry / init()`
    const descMatch = trimmed.match(/^("[^"]+"|[\w.$]+)\s*:\s*(.+)$/);
    if (descMatch) {
      const stateName = unquote(descMatch[1]);
      const node = ensureState(stateName);
      appendStateBehavior(node, descMatch[2]);
      continue;
    }

    report('warning', 'plantuml.state.line.unparsed', `Unrecognized state diagram statement: ${trimmed}`, lineNumber, trimmed);
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'plantuml-state',
    ...(graphName ?? options.graphName ? { name: graphName ?? options.graphName } : {}),
    nodes,
    edges,
    ...(Object.keys(layoutOptions).length > 0 ? { layoutOptions } : {}),
    metadata: {
      notation: 'uml-state',
      custom: { sourceDialect: 'plantuml-state' },
    },
  };

  return finishParse(diagnostics, graph);
}

// ============================================================================
// PlantUML ER Diagram Parser (`erd` — IE Crow's Foot + Chen `@startchen`)
// ============================================================================

interface ErAttribute {
  name: string;
  type?: string;
  primaryKey?: boolean;
  foreignKey?: boolean;
  mandatory?: boolean;
  stereotypes?: string[];
  subAttributes?: string[];
}

function parseErAttributeLine(rawLine: string, inPkSection: boolean): ErAttribute | undefined {
  // Strip PlantUML bold/color markup while preserving identifier/type text
  let line = rawLine
    .replace(/<\/?color(?::[^>]*)?>/gi, '')
    .replace(/<\/?b>/gi, '')
    .replace(/\*\*/g, '')
    .trim();
  if (!line || /^[-=_.~]{2,}$/.test(line)) return undefined;

  let mandatory = false;
  if (/^[*+#~-]\s*/.test(line)) {
    mandatory = line.startsWith('*') || line.startsWith('+');
    line = line.replace(/^[*+#~-]\s*/, '').trim();
  }

  const stereotypes: string[] = [];
  line = line.replace(/<<([^>]+)>>/g, (_, s: string) => {
    for (const part of s.split(',')) {
      const clean = part.trim();
      if (clean) stereotypes.push(clean);
    }
    return '';
  }).trim();

  // Strip trailing inline style tokens or comments
  line = stripInlineStyleTokens(line);

  // Chen aliased attribute: `"customer number" as Number`
  const chenAlias = line.match(/^"([^"]+)"\s+as\s+([^\s{]+)$/i);
  if (chenAlias) {
    line = `${chenAlias[1]}`;
  }

  let name = line;
  let type: string | undefined;
  const colonIdx = line.indexOf(':');
  if (colonIdx > 0) {
    name = unquote(line.slice(0, colonIdx).trim());
    type = line.slice(colonIdx + 1).trim() || undefined;
  } else {
    name = unquote(line);
  }
  if (!name) return undefined;

  const stereoLower = stereotypes.map((s) => s.toLowerCase());
  const primaryKey =
    inPkSection ||
    stereoLower.some((s) => s === 'pk' || s === 'key' || s.includes('pk') || s === 'generated');
  const foreignKey = stereoLower.some((s) => s === 'fk' || s.includes('fk'));

  return {
    name,
    ...(type ? { type } : {}),
    ...(primaryKey ? { primaryKey: true } : {}),
    ...(foreignKey ? { foreignKey: true } : {}),
    ...(mandatory ? { mandatory: true } : {}),
    ...(stereotypes.length > 0 ? { stereotypes } : {}),
  };
}

function chenCardinalityToMarker(token: string): EndpointMarker['kind'] | undefined {
  const t = token.trim().toLowerCase().replace(/^\(|\)$/g, '').replace(/\s+/g, '');
  if (t === '1' || t === '1..1' || t === '1,1') return 'one';
  if (t === '0..1' || t === '0,1') return 'zero-or-one';
  if (t === '1..n' || t === '1..m' || t === '1..*' || t === '1,n' || t === '1,m' || t === '1,*' || t === 'n' || t === 'm' || t === 'n,m') return 'one-or-many';
  if (t === '0..n' || t === '0..m' || t === '0..*' || t === '0,n' || t === '0,m' || t === '0,*') return 'zero-or-many';
  return undefined;
}

export function parsePlantUmlEr(
  source: string,
  options: ParseOptions = {},
): ParseResult {
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const byName = new Map<string, GraphNode>();
  const layoutOptions: LayoutOptions = {};

  const isChen = /^\s*@startchen\b/im.test(source);
  let graphName: string | undefined;
  const packageStack: GraphNode[] = [];
  let activeEntity: GraphNode | undefined;
  let entityInPkSection = false;
  let activeCompositeAttr: ErAttribute | undefined;

  let inBlockComment = false;
  let inStyleBlock = false;
  let inMultilineNote = false;
  let inPreprocessorBlock = false;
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

  const currentPackage = (): GraphNode | undefined =>
    packageStack.length > 0 ? packageStack[packageStack.length - 1] : undefined;

  const ensureEntity = (
    rawName: string,
    opts?: { alias?: string; nodeType?: 'entity' | 'relationship'; stereotype?: string },
  ): GraphNode => {
    const key = opts?.alias ?? rawName;
    const existing = byName.get(key) ?? byName.get(rawName);
    if (existing) {
      if (opts?.nodeType && existing.type !== opts.nodeType) existing.type = opts.nodeType;
      if (opts?.alias && rawName !== opts.alias) existing.label = normalizeLabelText(rawName);
      if (opts?.stereotype) {
        const sLower = opts.stereotype.toLowerCase();
        existing.properties = {
          ...(existing.properties ?? {}),
          stereotype: opts.stereotype,
          ...(sLower === 'weak' ? { weak: true } : {}),
          ...(sLower === 'identifying' ? { identifying: true } : {}),
        };
      }
      return existing;
    }

    const id = nodeIds.reserve(key) ? key : nodeIds.allocateFromLabel(key);
    const nodeType = opts?.nodeType ?? 'entity';
    const props: Record<string, unknown> = {};
    if (opts?.stereotype) {
      props.stereotype = opts.stereotype;
      const sLower = opts.stereotype.toLowerCase();
      if (sLower === 'weak') props.weak = true;
      if (sLower === 'identifying') props.identifying = true;
    }

    const node: GraphNode = {
      id,
      type: nodeType,
      label: normalizeLabelText(rawName),
      ...(Object.keys(props).length > 0 ? { properties: props } : {}),
    };

    byName.set(key, node);
    byName.set(rawName, node);
    byName.set(id, node);

    const pkg = currentPackage();
    if (pkg) {
      node.parent = pkg.id;
      (pkg.children ??= []).push(node);
    } else {
      nodes.push(node);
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
      report('info', 'plantuml.er.directive.dropped', 'Style block is not represented in GraphIR', lineNumber, trimmed);
      if (!/<\/style>/i.test(trimmed)) inStyleBlock = true;
      continue;
    }

    if (inPreprocessorBlock) {
      if (/^!(?:endfunction|endprocedure)\b/i.test(trimmed)) inPreprocessorBlock = false;
      continue;
    }
    if (/^!(?:function|procedure)\b/i.test(trimmed)) {
      report('info', 'plantuml.preprocessor.dropped', `Preprocessor block not evaluated: ${trimmed}`, lineNumber, trimmed);
      inPreprocessorBlock = true;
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

    if (/^@(?:enduml|endchen)\b/i.test(trimmed)) continue;
    if (/^@(?:startuml|startchen)\b/i.test(trimmed)) {
      const named = trimmed.match(/^@(?:startuml|startchen)\s+(.+)$/i);
      if (named) graphName = named[1].trim();
      continue;
    }

    // Inside entity/relationship body
    if (activeEntity) {
      if (trimmed === '}') {
        if (activeCompositeAttr) {
          activeCompositeAttr = undefined;
        } else {
          activeEntity = undefined;
          entityInPkSection = false;
        }
        continue;
      }
      if (/^[-=_.~]{2,}$/.test(trimmed)) {
        // `--` separator transitions from PK section to non-PK columns
        entityInPkSection = false;
        continue;
      }
      // Composite attribute block in Chen ER: `Name {`
      if (trimmed.endsWith('{') && !activeCompositeAttr) {
        const attr = parseErAttributeLine(trimmed.slice(0, -1).trim(), entityInPkSection);
        if (attr) {
          attr.subAttributes = [];
          const list = Array.isArray(activeEntity.properties?.attributes)
            ? (activeEntity.properties.attributes as ErAttribute[])
            : [];
          activeEntity.properties = { ...(activeEntity.properties ?? {}), attributes: [...list, attr] };
          activeCompositeAttr = attr;
        }
        continue;
      }
      if (activeCompositeAttr) {
        const sub = parseErAttributeLine(trimmed, false);
        if (sub) {
          (activeCompositeAttr.subAttributes ??= []).push(sub.name);
        }
        continue;
      }
      const attr = parseErAttributeLine(trimmed, entityInPkSection);
      if (attr) {
        const list = Array.isArray(activeEntity.properties?.attributes)
          ? (activeEntity.properties.attributes as ErAttribute[])
          : [];
        activeEntity.properties = { ...(activeEntity.properties ?? {}), attributes: [...list, attr] };
      }
      continue;
    }

    if (trimmed === '}') {
      if (packageStack.length > 0) packageStack.pop();
      else report('error', 'plantuml.brace.unparsed', 'Unmatched closing brace', lineNumber, trimmed);
      continue;
    }

    if (/^left\s+to\s+right\s+direction\b/i.test(trimmed)) {
      layoutOptions.direction = 'RIGHT';
      continue;
    }
    if (/^top\s+to\s+bottom\s+direction\b/i.test(trimmed)) {
      layoutOptions.direction = 'DOWN';
      continue;
    }
    const titleMatch = trimmed.match(/^(?:title|mainframe)\s+(.+)$/i);
    if (titleMatch) {
      graphName = titleMatch[1].trim();
      continue;
    }

    if (/^(?:skinparam|!include|!theme|!define|!if|!else|!endif|!|hide|show|scale|legend|end\s*legend|together|header|footer|caption)\b/i.test(trimmed)) {
      report('info', 'plantuml.er.directive.dropped', `Directive not represented: ${trimmed}`, lineNumber, trimmed);
      if (trimmed.endsWith('{') && !trimmed.includes('}')) skipBraceDepth = 1;
      continue;
    }

    if (/^note\b/i.test(trimmed)) {
      report('info', 'plantuml.note.dropped', `notes are not represented: ${trimmed}`, lineNumber, trimmed);
      if (!/:/.test(trimmed)) inMultilineNote = true;
      continue;
    }

    // Package / namespace grouping
    const pkgMatch = trimmed.match(/^(?:package|namespace|rectangle|frame)\s+(?:"([^"]+)"|([^\s{]+))(?:\s+as\s+(\w+))?.*\{\s*$/i);
    if (pkgMatch) {
      const label = pkgMatch[1] ?? pkgMatch[2];
      const alias = pkgMatch[3];
      const id = alias && nodeIds.reserve(alias) ? alias : nodeIds.allocateFromLabel(label);
      const pkg: GraphNode = { id, type: 'group', label, children: [] };
      const outer = currentPackage();
      if (outer) {
        pkg.parent = outer.id;
        (outer.children ??= []).push(pkg);
      } else {
        nodes.push(pkg);
      }
      packageStack.push(pkg);
      continue;
    }

    // Entity or Chen relationship declaration
    if (/^(?:entity|relationship)\b/i.test(trimmed)) {
      const inlineEmpty = /\}\s*$/.test(trimmed) && trimmed.includes('{');
      const opensBrace = !inlineEmpty && trimmed.endsWith('{');
      let body = inlineEmpty
        ? trimmed.slice(0, trimmed.indexOf('{')).trim()
        : (opensBrace ? trimmed.slice(0, -1).trim() : trimmed);
      const stereo = body.match(/<<([^>]+)>>/)?.[1]?.trim();
      body = stripInlineStyleTokens(body.replace(/<<[^>]+>>/g, '').trim());

      const m = body.match(
        /^(entity|relationship)\s+(?:"(.+)"\s+as\s+(?:"([^"]+)"|([^\s{]+))|"(.+)"|([^\s{]+)(?:\s+as\s+(?:"([^"]+)"|([^\s{]+)))?)$/i,
      );
      if (m) {
        const kw = m[1].toLowerCase() as 'entity' | 'relationship';
        const rawLabel = m[2] ?? m[5] ?? m[7] ?? m[6];
        // Clean simple preprocessor call wrappers like `$setBold("Users")` inside label
        const label = rawLabel.replace(/\$[A-Za-z_]\w*\(\s*"([^"]*)"\s*\)/g, '$1');
        const alias = m[3] ?? m[4] ?? m[8] ?? (m[2] ? undefined : m[6]);
        const node = ensureEntity(label, { alias, nodeType: kw, stereotype: stereo });
        if (opensBrace) {
          activeEntity = node;
          entityInPkSection = false;
        }
        continue;
      }
    }

    // Chen subclass / union category: `PARENT ->- o { CHILD1, CHILD2 }`, `PERSON ->- U { A, B }`, or direct `A ->- B` / `B -<- A`
    if (isChen) {
      const subtypeMatch = trimmed.match(
        /^("[^"]+"|[\w.$]+)\s*(?:->-|=>=|-<-)\s*([dDoOuU])\s*\{\s*([^}]+)\s*\}$/,
      );
      if (subtypeMatch) {
        const parentNode = ensureEntity(unquote(subtypeMatch[1]));
        const op = subtypeMatch[2].toUpperCase();
        const opLabel = op === 'D' ? 'disjoint' : op === 'O' ? 'overlapping' : 'union';
        for (const memberRaw of subtypeMatch[3].split(',')) {
          const member = unquote(memberRaw.trim());
          if (!member) continue;
          const childNode = ensureEntity(member);
          edges.push({
            id: allocateEdgeId(parentNode.id, childNode.id, edgeIds),
            source: parentNode.id,
            target: childNode.id,
            type: 'relationship',
            label: opLabel,
          });
        }
        continue;
      }

      const directSubtype = trimmed.match(/^("[^"]+"|[\w.$]+)\s*(->-|-<-|=>=|=<=)\s*("[^"]+"|[\w.$]+)(?:\s*:\s*(.*))?$/);
      if (directSubtype) {
        const reversed = directSubtype[2].includes('<');
        const src = ensureEntity(unquote(reversed ? directSubtype[3] : directSubtype[1]));
        const dst = ensureEntity(unquote(reversed ? directSubtype[1] : directSubtype[3]));
        edges.push({
          id: allocateEdgeId(src.id, dst.id, edgeIds),
          source: src.id,
          target: dst.id,
          type: 'relationship',
          ...(directSubtype[4]?.trim() ? { label: directSubtype[4].trim() } : {}),
        });
        continue;
      }

      // Chen participation/cardinality link: `A -N- B`, `A =1= B`, `A -0..N- B`, `A -(1,N)- B`
      const chenRelMatch = trimmed.match(
        /^("[^"]+"|[\w.$]+)\s*([-=]+)\s*(\([0-9nNmM.*,\s]+\)|[0-9nNmM.*]+)?\s*([-=]+)\s*("[^"]+"|[\w.$]+)(?:\s*:\s*(.*))?$/,
      );
      if (chenRelMatch) {
        const left = ensureEntity(unquote(chenRelMatch[1]));
        const totalParticipation = chenRelMatch[2].includes('=') || chenRelMatch[4].includes('=');
        const cardToken = chenRelMatch[3]?.trim();
        const right = ensureEntity(unquote(chenRelMatch[5]));
        const label = chenRelMatch[6]?.trim() ?? cardToken;
        const markerKind = cardToken ? chenCardinalityToMarker(cardToken) : undefined;
        edges.push({
          id: allocateEdgeId(left.id, right.id, edgeIds),
          source: left.id,
          target: right.id,
          type: totalParticipation ? 'identifying' : 'relationship',
          ...(label ? { label } : {}),
          ...(markerKind ? { targetEnd: { marker: { kind: markerKind, fill: 'unspecified' } } } : {}),
        });
        continue;
      }
    }

    // Crow's Foot / IE relationship: `A ||--o{ B : label`, `A }|..|| B`, or column-qualified `users::id ||-o{ orders::user_id`
    const cfMatch = trimmed.match(
      /^("[^"]+"|[\w.$]+(?:::[\w$]+)?)\s*(?:"([^"]*)"\s*)?(\|\||\|o|o\||\}\||\|\{|\}o|o\{|\}|\||\{)?([-.\s]*[-.]+(?:\[[^\]]+\][-.]*)?(?:up|down|left|right|u|d|l|r)?[-.]*)(\|\||\|o|o\||\}\||\|\{|\}o|o\{|\{|\||\}|>)?\s*(?:"([^"]*)"\s*)?("[^"]+"|[\w.$]+(?:::[\w$]+)?)(?:\s*:\s*(.*))?$/i,
    );
    if (cfMatch && (cfMatch[3] || cfMatch[5])) {
      const rawLeft = unquote(cfMatch[1]);
      const [leftName, leftCol] = rawLeft.includes('::') ? rawLeft.split('::', 2) : [rawLeft, undefined];
      const leftCardText = cfMatch[2]?.trim() || leftCol;
      const leftTok = cfMatch[3] ?? '';
      const lineTok = cfMatch[4];
      const rightTok = cfMatch[5] ?? '';
      const rawRight = unquote(cfMatch[7]);
      const [rightName, rightCol] = rawRight.includes('::') ? rawRight.split('::', 2) : [rawRight, undefined];
      const rightCardText = cfMatch[6]?.trim() || rightCol;
      const label = cfMatch[8]?.trim();

      const leftNode = ensureEntity(leftName);
      const rightNode = ensureEntity(rightName);
      const dashed = lineTok.includes('.');

      const leftMarker = CROWS_FOOT_LEFT[leftTok];
      const rightMarker = rightTok === '>' ? 'arrow' : CROWS_FOOT_RIGHT[rightTok];

      const sourceEnd: RelationshipEnd | undefined =
        leftMarker || leftCardText
          ? {
              ...(leftMarker ? { marker: { kind: leftMarker, fill: 'unspecified' } } : {}),
              ...(leftCardText ? { role: leftCardText } : {}),
            }
          : undefined;
      const targetEnd: RelationshipEnd | undefined =
        rightMarker || rightCardText
          ? {
              ...(rightMarker
                ? { marker: { kind: rightMarker, fill: rightMarker === 'arrow' ? 'open' : 'unspecified' } }
                : {}),
              ...(rightCardText ? { role: rightCardText } : {}),
            }
          : undefined;

      edges.push({
        id: allocateEdgeId(leftNode.id, rightNode.id, edgeIds),
        source: leftNode.id,
        target: rightNode.id,
        type: dashed ? 'nonIdentifying' : 'identifying',
        ...(label ? { label: normalizeLabelText(label) } : {}),
        ...(dashed ? { style: { lineStyle: 'dashed' } } : {}),
        ...(sourceEnd ? { sourceEnd } : {}),
        ...(targetEnd ? { targetEnd } : {}),
      });
      continue;
    }

    report('warning', 'plantuml.er.line.unparsed', `Unrecognized ER diagram statement: ${trimmed}`, lineNumber, trimmed);
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? (isChen ? 'plantuml-chen' : 'plantuml-er'),
    ...(graphName ?? options.graphName ? { name: graphName ?? options.graphName } : {}),
    nodes,
    edges,
    ...(Object.keys(layoutOptions).length > 0 ? { layoutOptions } : {}),
    metadata: {
      notation: 'erd',
      custom: { sourceDialect: isChen ? 'plantuml-chen' : 'plantuml-er' },
    },
  };

  return finishParse(diagnostics, graph);
}
