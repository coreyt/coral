/**
 * PlantUML importer (R-020, extended clean-room in IMP-05).
 *
 * Covers:
 * - Component, deployment, and use-case declarations + nested containers + arrows
 * - C4-PlantUML architecture macros (`Person`, `System`, `Container`, `Component`,
 *   `*_Db`, `*_Queue`, `*_Ext`, `*_Boundary`, `Deployment_Node`, `Rel*`, `BiRel*`,
 *   `RelIndex*`, layout/styling directives) lowered into Coral `architecture` GraphIR 3
 *
 * Everything outside that subset is reported rather than silently dropped, and
 * diagram kinds this importer cannot yet represent (sequence, class, activity,
 * state, ER) are refused by name instead of producing a confidently empty graph.
 */

import type {
  GraphIR,
  GraphNode,
  GraphEdge,
  LayoutOptions,
  ParseOptions,
  ParseResult,
} from '../types.js';
import { finishParse, parseDiagnostic, type ParseDiagnostic } from '../diagnostics.js';
import { IdAllocator, allocateEdgeId } from '../ids.js';
import { isPlantUmlSequenceSource, parsePlantUmlSequence } from './plantumlSequence.js';
import { isPlantUmlClassSource, parsePlantUmlClass } from './plantumlClass.js';
import {
  isPlantUmlErSource,
  isPlantUmlStateSource,
  parsePlantUmlEr,
  parsePlantUmlState,
} from './plantumlStateEr.js';

export type PlantUmlParseOptions = ParseOptions;

/** Element keywords that declare a node, mapped to a Coral node type. */
const ELEMENT_TYPES: Readonly<Record<string, string>> = {
  component: 'service',
  node: 'service',
  rectangle: 'service',
  agent: 'service',
  artifact: 'module',
  file: 'module',
  folder: 'group',
  frame: 'group',
  package: 'group',
  card: 'module',
  cloud: 'external_api',
  database: 'database',
  storage: 'database',
  queue: 'queue',
  stack: 'module',
  collections: 'module',
  actor: 'actor',
  person: 'actor',
  interface: 'external_api',
  boundary: 'external_api',
  control: 'service',
  entity: 'module',
};

/** Constructs recognised and deliberately not represented. */
const DROPPED_DIRECTIVES: ReadonlyArray<[RegExp, string, string]> = [
  [/^skinparam\b/i, 'plantuml.skinparam.dropped', 'skinparam has no Coral equivalent'],
  [/^!(include|includesub|includeurl|theme)\b/i, 'plantuml.include.dropped', 'include directives are not followed'],
  [/^!(?:define|definelong|function|procedure|if|else|endif|assume|unquoted|option)\b|^![A-Za-z_$][\w$]*\s*\??=/i, 'plantuml.preprocessor.dropped', 'preprocessor directives are not evaluated'],
  [/^note\b/i, 'plantuml.note.dropped', 'notes are not represented'],
  [/^end\s*note\b/i, 'plantuml.note.dropped', 'notes are not represented'],
  [/^legend\b/i, 'plantuml.legend.dropped', 'legends are not represented'],
  [/^end\s*legend\b/i, 'plantuml.legend.dropped', 'legends are not represented'],
  [/^(hide|show)\b/i, 'plantuml.hide-show.dropped', 'hide/show has no Coral equivalent'],
  [/^scale\b/i, 'plantuml.scale.dropped', 'scale has no Coral equivalent'],
  [/^together\b/i, 'plantuml.together.dropped', 'together grouping is not represented'],
  [/^(?:(?:left|right|center)\s+)?(header|footer|caption)\b/i, 'plantuml.decoration.dropped', 'headers, footers and captions are not represented'],
];

/** Marker constructs for diagram kinds this importer cannot yet represent. */
const UNSUPPORTED_MARKERS: ReadonlyArray<[RegExp, string, string]> = [
  [/^@start(mindmap|gantt|json|salt|wbs|yaml|ditaa|math)\b/i, 'plantuml.diagram.unsupported', 'not a UML diagram'],
  [/^(start|stop|:.*;)\s*$/i, 'plantuml.activity.unsupported', 'activity diagrams are not supported until Coral has a native uml-activity notation'],
  [/^(?:usecase\b|\((?!\))[^)]+\)(?:\s+as\s+\w+)?(?:\s*$|\s*[-.<>]))/i, 'plantuml.usecase.unsupported', 'use-case diagrams are not supported until Coral has a native uml-use-case notation'],
];

interface C4ElementSpec {
  type: string;
  c4Kind: string;
  external: boolean;
  hasTech: boolean;
}

const C4_ELEMENT_MACROS: Readonly<Record<string, C4ElementSpec>> = {
  person: { type: 'actor', c4Kind: 'person', external: false, hasTech: false },
  person_ext: { type: 'actor', c4Kind: 'person_ext', external: true, hasTech: false },
  system: { type: 'service', c4Kind: 'system', external: false, hasTech: false },
  system_ext: { type: 'external_api', c4Kind: 'system_ext', external: true, hasTech: false },
  systemdb: { type: 'database', c4Kind: 'system_db', external: false, hasTech: false },
  systemdb_ext: { type: 'database', c4Kind: 'system_db_ext', external: true, hasTech: false },
  systemqueue: { type: 'queue', c4Kind: 'system_queue', external: false, hasTech: false },
  systemqueue_ext: { type: 'queue', c4Kind: 'system_queue_ext', external: true, hasTech: false },
  container: { type: 'service', c4Kind: 'container', external: false, hasTech: true },
  container_ext: { type: 'external_api', c4Kind: 'container_ext', external: true, hasTech: true },
  containerdb: { type: 'database', c4Kind: 'container_db', external: false, hasTech: true },
  containerdb_ext: { type: 'database', c4Kind: 'container_db_ext', external: true, hasTech: true },
  containerqueue: { type: 'queue', c4Kind: 'container_queue', external: false, hasTech: true },
  containerqueue_ext: { type: 'queue', c4Kind: 'container_queue_ext', external: true, hasTech: true },
  component: { type: 'module', c4Kind: 'component', external: false, hasTech: true },
  component_ext: { type: 'external_api', c4Kind: 'component_ext', external: true, hasTech: true },
  componentdb: { type: 'database', c4Kind: 'component_db', external: false, hasTech: true },
  componentdb_ext: { type: 'database', c4Kind: 'component_db_ext', external: true, hasTech: true },
  componentqueue: { type: 'queue', c4Kind: 'component_queue', external: false, hasTech: true },
  componentqueue_ext: { type: 'queue', c4Kind: 'component_queue_ext', external: true, hasTech: true },
};

const C4_BOUNDARY_MACROS: Readonly<Record<string, { c4Kind: string; hasType: boolean }>> = {
  enterprise_boundary: { c4Kind: 'enterprise_boundary', hasType: false },
  system_boundary: { c4Kind: 'system_boundary', hasType: false },
  container_boundary: { c4Kind: 'container_boundary', hasType: false },
  boundary: { c4Kind: 'boundary', hasType: true },
  deployment_node: { c4Kind: 'deployment_node', hasType: true },
  deployment_node_l: { c4Kind: 'deployment_node', hasType: true },
  deployment_node_r: { c4Kind: 'deployment_node', hasType: true },
  node: { c4Kind: 'deployment_node', hasType: true },
  node_l: { c4Kind: 'deployment_node', hasType: true },
  node_r: { c4Kind: 'deployment_node', hasType: true },
};

const C4_LAYOUT_DIRECTION_MACROS: Readonly<Record<string, LayoutOptions['direction']>> = {
  layout_top_down: 'DOWN',
  layout_left_right: 'RIGHT',
  layout_landscape: 'RIGHT',
};

const C4_LAYOUT_HINT_MACROS = new Set([
  'lay_d',
  'lay_down',
  'lay_u',
  'lay_up',
  'lay_l',
  'lay_left',
  'lay_r',
  'lay_right',
  'lay_distance',
]);

const C4_STYLING_MACROS = new Set([
  'layout_with_legend',
  'show_legend',
  'show_floating_legend',
  'hide_stereotype',
  'show_person_outline',
  'show_person_sprite',
  'show_element_descriptions',
  'show_index',
  'layout_as_sketch',
  'setdefaultlegendentries',
  'setpropertyheader',
  'withoutpropertyheader',
  'addelementtag',
  'addreltag',
  'addpersontag',
  'addexternalpersontag',
  'addsystemtag',
  'addexternalsystemtag',
  'addcontainertag',
  'addexternalcontainertag',
  'addcomponenttag',
  'addexternalcomponenttag',
  'addboundarytag',
  'addnodetag',
  'updateelementstyle',
  'updateboundarystyle',
  'updatesystemboundarystyle',
  'updatecontainerboundarystyle',
  'updaterelstyle',
  'updatelegendtitle',
]);

interface Ctx {
  diagnostics: ParseDiagnostic[];
  nodeIds: IdAllocator;
  edgeIds: IdAllocator;
  /** Declared id or label to node, so arrows and Rel() resolve to declarations. */
  byName: Map<string, GraphNode>;
  nodes: GraphNode[];
  edges: GraphEdge[];
  layoutOptions: LayoutOptions;
  usedC4Macros: boolean;
  c4IndexCounter: number;
  pendingC4Properties: Record<string, string>;
}

function report(
  ctx: Ctx,
  severity: 'error' | 'warning' | 'info',
  code: string,
  message: string,
  line: number,
  source?: string
): void {
  ctx.diagnostics.push(
    parseDiagnostic({ severity, code, message, position: { line, column: 0, offset: 0 }, source })
  );
}

/** Strip a `<<stereotype>>` wherever it appears and report it. */
function stripStereotype(text: string, ctx: Ctx, line: number): string {
  const match = text.match(/<<\s*([^>]+?)\s*>>/);
  if (!match) return text;
  report(ctx, 'info', 'plantuml.stereotype.dropped', `Stereotype <<${match[1]}>> is not represented`, line, text);
  return text.replace(/\s*<<\s*[^>]+?\s*>>\s*/, ' ').trim();
}

/** Strip a trailing `#colour` and report it. */
function stripColour(text: string, ctx: Ctx, line: number): string {
  const match = text.match(/^(.*?)\s+#[A-Za-z0-9]+\s*$/);
  if (!match) return text;
  report(ctx, 'info', 'plantuml.colour.dropped', 'Element colour is not represented', line, text);
  return match[1].trim();
}

function addNode(ctx: Ctx, type: string, label: string, alias: string | undefined, parent?: GraphNode): GraphNode {
  const existing = alias ? ctx.byName.get(alias) : ctx.byName.get(label);
  if (existing) return existing;

  const id = alias && alias !== '' ? (ctx.nodeIds.reserve(alias) ? alias : ctx.nodeIds.allocateFromLabel(label))
                                   : ctx.nodeIds.allocateFromLabel(label);
  const node: GraphNode = { id, type, label };

  ctx.byName.set(label, node);
  if (alias) ctx.byName.set(alias, node);

  if (parent) {
    node.parent = parent.id;
    (parent.children ??= []).push(node);
  } else {
    ctx.nodes.push(node);
  }
  return node;
}

/** Resolve an arrow or Rel() endpoint, declaring it if the diagram never did. */
function resolveEndpoint(ctx: Ctx, raw: string): GraphNode {
  const bracketed = raw.match(/^\[(.+)\]$/);
  const colonised = raw.match(/^:(.+):$/);
  const quoted = raw.match(/^"(.+)"$/);
  const name = (bracketed?.[1] ?? colonised?.[1] ?? quoted?.[1] ?? raw).trim();

  const found = ctx.byName.get(name);
  if (found) return found;

  const type = colonised ? 'actor' : 'service';
  return addNode(ctx, type, name, undefined);
}

/** Count net open parentheses outside quoted strings. */
function parenBalance(text: string): number {
  let depth = 0;
  let inQuote = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inQuote = false;
      continue;
    }
    if (ch === '"') inQuote = true;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
  }
  return depth;
}

function unquoteC4Value(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed
      .slice(1, -1)
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }
  return trimmed;
}

interface ParsedMacroCall {
  name: string;
  positional: string[];
  named: Record<string, string>;
  opensBrace: boolean;
}

/**
 * Parse a C4-PlantUML macro invocation `MacroName(arg1, "arg2", $key="val") [{]`.
 */
function parseMacroCall(statement: string): ParsedMacroCall | null {
  const header = statement.match(/^([A-Za-z][A-Za-z0-9_]*)\s*\(/);
  if (!header) return null;

  const name = header[1];
  const openIdx = statement.indexOf('(');
  let depth = 0;
  let inQuote = false;
  let escaped = false;
  let closeIdx = -1;

  for (let i = openIdx; i < statement.length; i++) {
    const ch = statement[i];
    if (inQuote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inQuote = false;
      continue;
    }
    if (ch === '"') inQuote = true;
    else if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        closeIdx = i;
        break;
      }
    }
  }

  if (closeIdx === -1) return null;

  const tail = statement.slice(closeIdx + 1).trim();
  if (tail !== '' && tail !== '{') return null;

  const rawArgs = statement.slice(openIdx + 1, closeIdx);
  const parts: string[] = [];
  let cur = '';
  depth = 0;
  inQuote = false;
  escaped = false;

  for (let i = 0; i < rawArgs.length; i++) {
    const ch = rawArgs[i];
    if (inQuote) {
      cur += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inQuote = false;
      continue;
    }
    if (ch === '"') {
      inQuote = true;
      cur += ch;
    } else if (ch === '(') {
      depth++;
      cur += ch;
    } else if (ch === ')') {
      depth--;
      cur += ch;
    } else if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim().length > 0 || parts.length > 0) {
    parts.push(cur.trim());
  }

  const positional: string[] = [];
  const named: Record<string, string> = {};

  for (const part of parts) {
    if (!part) {
      positional.push('');
      continue;
    }
    const namedMatch = part.match(/^\$([A-Za-z][A-Za-z0-9_]*)\s*=\s*([\s\S]+)$/);
    if (namedMatch) {
      named[namedMatch[1].toLowerCase()] = unquoteC4Value(namedMatch[2]);
    } else {
      positional.push(unquoteC4Value(part));
    }
  }

  return { name, positional, named, opensBrace: tail === '{' };
}

function pickArg(
  call: ParsedMacroCall,
  namedKeys: readonly string[],
  posIndex: number
): string | undefined {
  for (const key of namedKeys) {
    if (key in call.named && call.named[key] !== '') {
      return call.named[key];
    }
  }
  const posVal = call.positional[posIndex];
  return posVal !== undefined && posVal !== '' ? posVal : undefined;
}

function attachPendingC4Properties(ctx: Ctx, node: GraphNode): void {
  if (Object.keys(ctx.pendingC4Properties).length === 0) return;
  node.properties = {
    ...(node.properties ?? {}),
    c4Properties: { ...ctx.pendingC4Properties },
  };
  ctx.pendingC4Properties = {};
}

interface ParsedRelMacroKind {
  isRel: boolean;
  indexed: boolean;
  bidirectional: boolean;
  reversed: boolean;
  directionHint?: string;
}

function classifyC4RelMacro(nameLower: string): ParsedRelMacroKind | null {
  if (nameLower === 'rel' || nameLower === 'rel_' || nameLower === 'rel_neighbor') {
    return { isRel: true, indexed: false, bidirectional: false, reversed: false };
  }
  if (nameLower === 'rel_back' || nameLower === 'rel_back_neighbor') {
    return { isRel: true, indexed: false, bidirectional: false, reversed: true };
  }
  const relDir = nameLower.match(/^rel_(d|down|u|up|l|left|r|right)$/);
  if (relDir) {
    return { isRel: true, indexed: false, bidirectional: false, reversed: false, directionHint: relDir[1] };
  }
  if (nameLower === 'birel' || nameLower === 'birel_neighbor') {
    return { isRel: true, indexed: false, bidirectional: true, reversed: false };
  }
  const biRelDir = nameLower.match(/^birel_(d|down|u|up|l|left|r|right)$/);
  if (biRelDir) {
    return { isRel: true, indexed: false, bidirectional: true, reversed: false, directionHint: biRelDir[1] };
  }
  if (nameLower === 'relindex' || nameLower === 'relindex_neighbor') {
    return { isRel: true, indexed: true, bidirectional: false, reversed: false };
  }
  if (nameLower === 'relindex_back' || nameLower === 'relindex_back_neighbor') {
    return { isRel: true, indexed: true, bidirectional: false, reversed: true };
  }
  const relIdxDir = nameLower.match(/^relindex_(d|down|u|up|l|left|r|right)$/);
  if (relIdxDir) {
    return { isRel: true, indexed: true, bidirectional: false, reversed: false, directionHint: relIdxDir[1] };
  }
  return null;
}

function handleC4Macro(
  ctx: Ctx,
  call: ParsedMacroCall,
  lineNumber: number,
  rawStatement: string,
  parent: GraphNode | undefined,
  stack: GraphNode[],
  nextLineOpensBrace: boolean,
  hasBoundaryEnd: boolean
): { handled: boolean; consumedNextBraceLine: boolean } {
  const nameLower = call.name.toLowerCase();

  // Boundary_End() closes the innermost open boundary
  if (nameLower === 'boundary_end') {
    ctx.usedC4Macros = true;
    if (stack.length > 0) stack.pop();
    else report(ctx, 'error', 'plantuml.brace.unparsed', 'Unmatched Boundary_End()', lineNumber, rawStatement);
    return { handled: true, consumedNextBraceLine: false };
  }

  // Dynamic index helpers
  if (nameLower === 'setindex') {
    ctx.usedC4Macros = true;
    const rawVal = pickArg(call, ['new_index', 'index'], 0);
    const parsed = rawVal ? Number(rawVal) : NaN;
    if (!Number.isNaN(parsed)) ctx.c4IndexCounter = parsed;
    return { handled: true, consumedNextBraceLine: false };
  }
  if (nameLower === 'increment') {
    ctx.usedC4Macros = true;
    const rawOffset = pickArg(call, ['offset'], 0);
    const step = rawOffset ? Number(rawOffset) : 1;
    ctx.c4IndexCounter += Number.isNaN(step) ? 1 : step;
    return { handled: true, consumedNextBraceLine: false };
  }

  // Element property attachment
  if (nameLower === 'addproperty') {
    ctx.usedC4Macros = true;
    const key = pickArg(call, ['col1', 'key'], 0);
    const val = pickArg(call, ['col2', 'value'], 1) ?? '';
    if (key) ctx.pendingC4Properties[key] = val;
    return { handled: true, consumedNextBraceLine: false };
  }

  // Layout direction macros
  if (nameLower in C4_LAYOUT_DIRECTION_MACROS) {
    ctx.usedC4Macros = true;
    ctx.layoutOptions.direction = C4_LAYOUT_DIRECTION_MACROS[nameLower];
    return { handled: true, consumedNextBraceLine: false };
  }

  // Layout hint macros (Lay_R, Lay_D, etc.)
  if (C4_LAYOUT_HINT_MACROS.has(nameLower)) {
    ctx.usedC4Macros = true;
    report(
      ctx,
      'info',
      'plantuml.c4.layout-hint.dropped',
      `C4 layout hint macro ${call.name}() is not represented`,
      lineNumber,
      rawStatement
    );
    return { handled: true, consumedNextBraceLine: false };
  }

  // Presentation / styling / legend macros
  if (C4_STYLING_MACROS.has(nameLower)) {
    ctx.usedC4Macros = true;
    report(
      ctx,
      'info',
      'plantuml.c4.styling.dropped',
      `C4 presentation/styling macro ${call.name}() is not represented`,
      lineNumber,
      rawStatement
    );
    return { handled: true, consumedNextBraceLine: false };
  }

  // C4 element declarations (Person, System, Container, Component, Db, Queue, *_Ext)
  const elemSpec = C4_ELEMENT_MACROS[nameLower];
  if (elemSpec) {
    ctx.usedC4Macros = true;
    const alias = pickArg(call, ['alias'], 0);
    const label = pickArg(call, ['label'], 1) ?? alias ?? call.name;
    const techn = elemSpec.hasTech ? pickArg(call, ['techn', 'technology'], 2) : undefined;
    const descr = elemSpec.hasTech
      ? pickArg(call, ['descr', 'description'], 3)
      : pickArg(call, ['descr', 'description'], 2);
    const tags = pickArg(call, ['tags'], elemSpec.hasTech ? 5 : 4);
    const link = pickArg(call, ['link'], elemSpec.hasTech ? 6 : 5);

    const node = addNode(ctx, elemSpec.type, label, alias, parent);
    if (descr) node.description = descr;

    const props: Record<string, unknown> = {
      ...(node.properties ?? {}),
      c4Kind: elemSpec.c4Kind,
      external: elemSpec.external,
    };
    if (techn) props.technology = techn;
    if (tags) props.tags = tags;
    if (link) props.link = link;
    node.properties = props;
    attachPendingC4Properties(ctx, node);

    return { handled: true, consumedNextBraceLine: false };
  }

  // C4 boundaries and deployment nodes
  const boundarySpec = C4_BOUNDARY_MACROS[nameLower];
  if (boundarySpec) {
    ctx.usedC4Macros = true;
    const alias = pickArg(call, ['alias'], 0);
    const label = pickArg(call, ['label'], 1) ?? alias ?? call.name;
    const bType = boundarySpec.hasType ? pickArg(call, ['type', 'techn'], 2) : undefined;
    const descr = boundarySpec.hasType
      ? pickArg(call, ['descr', 'description'], 3)
      : pickArg(call, ['descr', 'description'], 2);
    const tags = pickArg(call, ['tags'], boundarySpec.hasType ? 5 : 3);

    const opensContainer =
      call.opensBrace ||
      nextLineOpensBrace ||
      (hasBoundaryEnd && boundarySpec.c4Kind.includes('boundary'));

    const node = addNode(ctx, opensContainer ? 'group' : 'service', label, alias, parent);
    if (opensContainer) {
      node.children ??= [];
    }
    if (descr) node.description = descr;

    const props: Record<string, unknown> = {
      ...(node.properties ?? {}),
      c4Kind: boundarySpec.c4Kind,
    };
    if (bType) props.technology = bType;
    if (tags) props.tags = tags;
    node.properties = props;
    attachPendingC4Properties(ctx, node);

    if (opensContainer) {
      stack.push(node);
    }
    return { handled: true, consumedNextBraceLine: !call.opensBrace && nextLineOpensBrace };
  }

  // C4 relationships (Rel*, BiRel*, RelIndex*)
  const relSpec = classifyC4RelMacro(nameLower);
  if (relSpec) {
    ctx.usedC4Macros = true;
    let indexStr: string | undefined;
    let fromRaw: string | undefined;
    let toRaw: string | undefined;
    let label: string | undefined;
    let techn: string | undefined;
    let descr: string | undefined;

    if (relSpec.indexed) {
      const hasNamedEndpoints = 'from' in call.named || 'to' in call.named;
      if (hasNamedEndpoints) {
        indexStr = pickArg(call, ['index'], 0) ?? String(ctx.c4IndexCounter);
        fromRaw = pickArg(call, ['from'], 1);
        toRaw = pickArg(call, ['to'], 2);
        label = pickArg(call, ['label'], 3);
        techn = pickArg(call, ['techn', 'technology'], 4);
        descr = pickArg(call, ['descr', 'description'], 5);
      } else {
        indexStr = pickArg(call, ['index'], 0);
        fromRaw = pickArg(call, ['from'], 1);
        toRaw = pickArg(call, ['to'], 2);
        label = pickArg(call, ['label'], 3);
        techn = pickArg(call, ['techn', 'technology'], 4);
        descr = pickArg(call, ['descr', 'description'], 5);
      }
      if (!indexStr || /^(?:Index|LastIndex)\s*\(\s*\)$/i.test(indexStr)) {
        indexStr = String(ctx.c4IndexCounter);
      }
    } else {
      fromRaw = pickArg(call, ['from'], 0);
      toRaw = pickArg(call, ['to'], 1);
      label = pickArg(call, ['label'], 2);
      techn = pickArg(call, ['techn', 'technology'], 3);
      descr = pickArg(call, ['descr', 'description'], 4);
    }

    if (!fromRaw || !toRaw) {
      report(ctx, 'info', 'plantuml.line.unparsed', `C4 relationship missing endpoints: ${rawStatement}`, lineNumber, rawStatement);
      return { handled: true, consumedNextBraceLine: false };
    }

    const from = resolveEndpoint(ctx, relSpec.reversed ? toRaw : fromRaw);
    const to = resolveEndpoint(ctx, relSpec.reversed ? fromRaw : toRaw);

    const edge: GraphEdge = {
      id: allocateEdgeId(from.id, to.id, ctx.edgeIds),
      source: from.id,
      target: to.id,
    };

    if (label) {
      edge.label = indexStr && !label.startsWith(`${indexStr}.`) ? `${indexStr}. ${label}` : label;
    } else if (indexStr) {
      edge.label = indexStr;
    }
    if (descr) edge.description = descr;

    if (relSpec.bidirectional) {
      edge.sourceEnd = { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } };
      edge.targetEnd = { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } };
    }

    const edgeProps: Record<string, unknown> = {};
    if (techn) edgeProps.technology = techn;
    if (indexStr) edgeProps.c4Index = indexStr;
    if (Object.keys(edgeProps).length > 0) edge.properties = edgeProps;

    if (relSpec.directionHint) {
      report(
        ctx,
        'info',
        'plantuml.direction.degraded',
        `C4 relationship direction hint "${relSpec.directionHint}" is not represented`,
        lineNumber,
        rawStatement
      );
    }

    ctx.edges.push(edge);
    return { handled: true, consumedNextBraceLine: false };
  }

  return { handled: false, consumedNextBraceLine: false };
}

/**
 * Parse PlantUML source (including C4-PlantUML architecture macros) into Graph-IR 3.
 */
export function parsePlantUml(source: string, options: PlantUmlParseOptions = {}): ParseResult {
  if (isPlantUmlSequenceSource(source)) {
    return parsePlantUmlSequence(source, options);
  }
  if (isPlantUmlErSource(source)) {
    return parsePlantUmlEr(source, options);
  }
  if (isPlantUmlStateSource(source)) {
    return parsePlantUmlState(source, options);
  }
  if (isPlantUmlClassSource(source)) {
    return parsePlantUmlClass(source, options);
  }

  const ctx: Ctx = {
    diagnostics: [],
    nodeIds: new IdAllocator(),
    edgeIds: new IdAllocator(),
    byName: new Map(),
    nodes: [],
    edges: [],
    layoutOptions: {},
    usedC4Macros: false,
    c4IndexCounter: 1,
    pendingC4Properties: {},
  };

  const lines = source.split('\n');
  const hasBoundaryEnd = /\bBoundary_End\s*\(\s*\)/i.test(source);
  const stack: GraphNode[] = [];
  let graphName: string | undefined;
  let inMultilineNote = false;
  let inBlockComment = false;
  let skipBraceDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const raw = lines[i];
    let trimmed = raw.trim();

    if (!trimmed) continue;

    // Multi-line PlantUML block comment /' ... '/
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

    // Join multi-line C4 macro invocations when parentheses span lines
    if (
      /^[A-Za-z][A-Za-z0-9_]*\s*\(/.test(trimmed) &&
      !/\)\s*\{?\s*$/.test(trimmed) &&
      parenBalance(trimmed) > 0
    ) {
      let combined = trimmed;
      while (i + 1 < lines.length && parenBalance(combined) > 0) {
        i++;
        const nextPart = lines[i].trim();
        if (!nextPart || nextPart.startsWith("'")) continue;
        combined += ' ' + nextPart;
      }
      trimmed = combined;
    }

    // Check if the next non-empty, non-comment line is a standalone '{'
    const findNextBraceLine = (): number => {
      for (let j = i + 1; j < lines.length; j++) {
        const nt = lines[j].trim();
        if (!nt || nt.startsWith("'")) continue;
        return nt === '{' ? j : -1;
      }
      return -1;
    };

    // Try C4-PlantUML macro dispatch BEFORE generic PlantUML parsing
    const macroCall = parseMacroCall(trimmed);
    if (macroCall) {
      const nextBraceIdx = !macroCall.opensBrace ? findNextBraceLine() : -1;
      const parent = stack.length > 0 ? stack[stack.length - 1] : undefined;
      const c4Result = handleC4Macro(
        ctx,
        macroCall,
        lineNumber,
        trimmed,
        parent,
        stack,
        nextBraceIdx !== -1,
        hasBoundaryEnd
      );
      if (c4Result.handled) {
        if (c4Result.consumedNextBraceLine && nextBraceIdx !== -1) {
          i = nextBraceIdx;
        }
        continue;
      }
    }

    // Diagram kinds this importer cannot yet represent are refused by name.
    let unsupported = false;
    for (const [pattern, code, message] of UNSUPPORTED_MARKERS) {
      if (pattern.test(trimmed)) {
        report(ctx, 'error', code, `${message}: ${trimmed}`, lineNumber, trimmed);
        unsupported = true;
        break;
      }
    }
    if (unsupported) continue;

    if (/^@enduml\b/i.test(trimmed)) continue;
    if (/^@startuml\b/i.test(trimmed)) {
      const named = trimmed.match(/^@startuml\s+(.+)$/i);
      if (named) graphName = named[1].trim();
      continue;
    }

    if (/^left\s+to\s+right\s+direction\b/i.test(trimmed)) {
      ctx.layoutOptions.direction = 'RIGHT';
      continue;
    }
    if (/^top\s+to\s+bottom\s+direction\b/i.test(trimmed)) {
      ctx.layoutOptions.direction = 'DOWN';
      continue;
    }

    // Hidden layout-only positioning links (e.g. `a -[hidden]right-> b`)
    if (/^\S+\s+<?-\[hidden\][-.a-z]*>?\s+\S+/i.test(trimmed)) {
      report(ctx, 'info', 'plantuml.c4.layout-hint.dropped', `Hidden layout link is not represented: ${trimmed}`, lineNumber, trimmed);
      continue;
    }

    const title = trimmed.match(/^title\s+(.+)$/i);
    if (title) {
      graphName = title[1].trim();
      continue;
    }

    let dropped = false;
    for (const [pattern, code, message] of DROPPED_DIRECTIVES) {
      if (pattern.test(trimmed)) {
        report(ctx, 'info', code, `${message}: ${trimmed}`, lineNumber, trimmed);
        if (/^note\b/i.test(trimmed) && !/:/.test(trimmed)) inMultilineNote = true;
        if (trimmed.endsWith('{') && !trimmed.includes('}')) skipBraceDepth = 1;
        dropped = true;
        break;
      }
    }
    if (dropped) continue;

    // Closing a container body.
    if (trimmed === '}') {
      if (stack.length > 0) stack.pop();
      else report(ctx, 'error', 'plantuml.brace.unparsed', 'Unmatched closing brace', lineNumber, trimmed);
      continue;
    }

    const parent = stack.length > 0 ? stack[stack.length - 1] : undefined;

    // Arrow, in any of PlantUML's spellings.
    const arrow = trimmed.match(
      /^(\[[^\]]+\]|:[^:]+:|"[^"]+"|\w+)\s*(<?[-.]+(?:\w+)?[-.]*>?)\s*(\[[^\]]+\]|:[^:]+:|"[^"]+"|\w+)\s*(?::\s*(.+))?$/
    );
    if (arrow && /[-.]/.test(arrow[2]) && arrow[2].length >= 2) {
      const connector = arrow[2];
      const reversed = connector.startsWith('<');
      const from = resolveEndpoint(ctx, reversed ? arrow[3] : arrow[1]);
      const to = resolveEndpoint(ctx, reversed ? arrow[1] : arrow[3]);

      const edge: GraphEdge = {
        id: allocateEdgeId(from.id, to.id, ctx.edgeIds),
        source: from.id,
        target: to.id,
      };
      if (arrow[4]) edge.label = arrow[4].trim();
      if (/\./.test(connector)) edge.style = { lineStyle: 'dotted' };

      const direction = connector.match(/[-.](up|down|left|right|u|d|l|r)[-.]/i);
      if (direction) {
        report(ctx, 'info', 'plantuml.direction.degraded',
          `Arrow direction hint "${direction[1]}" is not represented`, lineNumber, trimmed);
      }
      if (!/>/.test(connector) && !/^</.test(connector)) {
        report(ctx, 'info', 'plantuml.association.degraded',
          'Undirected association is imported as a directed edge', lineNumber, trimmed);
      }

      ctx.edges.push(edge);
      continue;
    }

    // Element declaration, with or without a body.
    const opensBody = trimmed.endsWith('{');
    const body = opensBody ? trimmed.slice(0, -1).trim() : trimmed;
    const cleaned = stripColour(stripStereotype(body, ctx, lineNumber), ctx, lineNumber);

    const declaration = cleaned.match(
      /^(\w+)\s+(?:"([^"]+)"|(\w+))(?:\s+as\s+(?:"([^"]+)"|(\w+)))?$/
    );
    if (declaration && ELEMENT_TYPES[declaration[1].toLowerCase()]) {
      const type = ELEMENT_TYPES[declaration[1].toLowerCase()];
      const firstQuoted = declaration[2];
      const firstBare = declaration[3];
      const secondQuoted = declaration[4];
      const secondBare = declaration[5];
      const reversedLabelOrder = firstBare !== undefined && secondQuoted !== undefined;
      const label = reversedLabelOrder ? secondQuoted : (firstQuoted ?? firstBare);
      const alias = reversedLabelOrder ? firstBare : (secondBare ?? secondQuoted);
      const node = addNode(ctx, type, label, alias, parent);
      if (opensBody) stack.push(node);
      continue;
    }

    // Shorthands: [Component], () "Iface", and :Actor:.
    const shorthand = cleaned.match(
      /^(?:\[([^\]]+)\]|\(\)\s*"([^"]+)"|:([^:]+):)(?:\s+as\s+(\w+))?$/
    );
    if (shorthand) {
      const label = (shorthand[1] ?? shorthand[2] ?? shorthand[3]).trim();
      const type = shorthand[3] ? 'actor' : shorthand[2] ? 'external_api' : 'service';
      const node = addNode(ctx, type, label, shorthand[4], parent);
      if (opensBody) stack.push(node);
      continue;
    }

    // A bare `container {` with no label.
    if (opensBody && ELEMENT_TYPES[body.toLowerCase()]) {
      const node = addNode(ctx, ELEMENT_TYPES[body.toLowerCase()], body, undefined, parent);
      stack.push(node);
      continue;
    }

    report(ctx, 'info', 'plantuml.line.unparsed', `Line not recognised: ${trimmed}`, lineNumber, trimmed);
  }

  for (let i = 0; i < stack.length; i++) {
    report(ctx, 'error', 'plantuml.brace.unparsed', 'Unclosed brace', lines.length);
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'plantuml-graph',
    nodes: ctx.nodes,
    edges: ctx.edges,
  };
  const name = options.graphName ?? graphName;
  if (name) graph.name = name;
  if (Object.keys(ctx.layoutOptions).length > 0) {
    graph.layoutOptions = ctx.layoutOptions;
  }
  if (ctx.usedC4Macros) {
    graph.metadata = {
      notation: 'architecture',
      custom: { sourceDialect: 'c4-plantuml' },
    };
  }

  return finishParse(ctx.diagnostics, graph);
}
