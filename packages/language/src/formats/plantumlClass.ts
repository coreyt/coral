/**
 * Clean-room PlantUML Class Diagram importer (IMP-07).
 *
 * Lowers PlantUML class diagrams (`class`, `abstract class`, `interface`, `enum`,
 * `annotation`, packages/namespaces, members, and UML relationships with
 * multiplicities) into canonical GraphIR 3 `Classifier` + `RelationshipEnd`.
 */

import type {
  ClassifierAttribute,
  ClassifierKind,
  ClassifierLiteral,
  ClassifierOperation,
  GraphEdge,
  GraphIR,
  GraphNode,
  LayoutOptions,
  Multiplicity,
  ParseOptions,
  ParseResult,
  RelationshipEnd,
} from '../types.js';
import { finishParse, parseDiagnostic, type ParseDiagnostic } from '../diagnostics.js';
import { IdAllocator, allocateEdgeId } from '../ids.js';
import { UML_CLASS_NOTATION, UML_CLASS_PROFILE, classifierFor, umlSymbolForKind } from '../uml.js';

const VISIBILITY_MAP = {
  '+': 'public',
  '-': 'private',
  '#': 'protected',
  '~': 'package',
} as const;

export function isPlantUmlClassSource(source: string): boolean {
  const lines = source.split('\n');
  for (const raw of lines) {
    const t = raw.trim();
    if (!t || t.startsWith("'")) continue;
    if (/^(?:abstract\s+class|abstract|class|interface|enum|annotation|struct|protocol)\s+(?:"[^"]+"|[^\s{<]+)/i.test(t)) {
      return true;
    }
    if (/(?:<\|--|--\|>|<\|\.\.|\.\.\|>|\s\*--|--\*\s|\so--|--o\s)/.test(t)) {
      return true;
    }
  }
  return false;
}

function parseMultiplicityToken(raw: string | undefined): Multiplicity | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (trimmed === '*') return { lower: 0, upper: '*' };
  const m = trimmed.match(/^(\d+)(?:\.\.(\d+|\*))?$/);
  if (!m) return undefined;
  const lower = Number(m[1]);
  if (m[2] === '*') return { lower, upper: '*' };
  const upper = m[2] !== undefined ? Number(m[2]) : lower;
  if (lower > upper) return undefined;
  return { lower, upper };
}

function addClassifierMember(
  node: GraphNode,
  kind: 'attributes' | 'operations' | 'literals',
  item: Omit<ClassifierAttribute, 'id'> | Omit<ClassifierOperation, 'id'> | Omit<ClassifierLiteral, 'id'>,
): void {
  const classifier = node.classifier;
  if (!classifier) return;
  let comp = classifier.compartments.find((c) => c.kind === kind) as
    | { id: string; kind: typeof kind; items: Array<Record<string, unknown>> }
    | undefined;
  if (!comp) {
    comp = { id: kind, kind, items: [] };
    classifier.compartments.push(comp as never);
  }
  comp.items.push({ ...item, id: `${item.kind}-${comp.items.length + 1}` });
}

function parseMemberLine(node: GraphNode, rawLine: string): void {
  let line = rawLine.trim();
  if (!line) return;
  // Compartment dividers: --, ==, .., __, -- methods --
  if (/^(?:--|==|\.\.|__)/.test(line)) return;

  const classifier = node.classifier;
  if (!classifier) return;

  // Modifiers `{static}`, `{abstract}`, `{field}`, `{method}`
  const modifiers: Array<'static' | 'abstract'> = [];
  let forceField = false;
  let forceMethod = false;
  line = line.replace(/\{(static|abstract|field|method)\}/gi, (_m, mod: string) => {
    const low = mod.toLowerCase();
    if (low === 'static') modifiers.push('static');
    else if (low === 'abstract') modifiers.push('abstract');
    else if (low === 'field') forceField = true;
    else if (low === 'method') forceMethod = true;
    return '';
  }).trim();

  // Leading visibility marker
  let vis: 'public' | 'private' | 'protected' | 'package' | undefined;
  if (line.length > 0 && line[0] in VISIBILITY_MAP) {
    vis = VISIBILITY_MAP[line[0] as keyof typeof VISIBILITY_MAP];
    line = line.slice(1).trim();
  }

  // Enum literal (no parentheses, no colon type unless explicitly a field)
  if (classifier.kind === 'enum' && !forceField && !forceMethod && !line.includes('(') && !line.includes(':')) {
    const litName = line.replace(/[,;]+$/, '').trim();
    if (litName) {
      addClassifierMember(node, 'literals', { kind: 'literal', name: litName });
    }
    return;
  }

  // Operation: `[returnType] name(params) [: returnType]`
  const opMatch = !forceField
    ? line.match(/^(?:([^\s(]+)\s+)?([A-Za-z_][\w$<>]*)\s*\(([^)]*)\)(?:\s*:\s*(.+))?$/)
    : null;
  if (opMatch || forceMethod) {
    const preType = opMatch?.[1]?.trim();
    const name = (opMatch?.[2] ?? line.replace(/\(\)\s*$/, '')).trim();
    const rawParams = (opMatch?.[3] ?? '').trim();
    const postType = opMatch?.[4]?.trim();
    const returnType = postType || preType;

    const parameters = rawParams
      ? rawParams
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => {
            const colon = p.match(/^([A-Za-z_][\w$]*)\s*:\s*(.+)$/);
            if (colon) return { name: colon[1].trim(), type: colon[2].trim() };
            const spaced = p.match(/^(.+?)\s+([A-Za-z_][\w$]*)$/);
            if (spaced) return { name: spaced[2].trim(), type: spaced[1].trim() };
            return { name: p };
          })
      : [];

    addClassifierMember(node, 'operations', {
      kind: 'operation',
      name,
      parameters,
      ...(vis ? { visibility: vis } : {}),
      ...(returnType ? { returnType } : {}),
      ...(modifiers.length > 0 ? { modifiers } : {}),
    });
    return;
  }

  // Attribute: `name : type [= default]` OR `type name`
  const colonAttr = line.match(/^([A-Za-z_][\w$]*)\s*:\s*([^=]+?)(?:\s*=\s*(.+))?$/);
  if (colonAttr) {
    addClassifierMember(node, 'attributes', {
      kind: 'attribute',
      name: colonAttr[1].trim(),
      type: colonAttr[2].trim(),
      ...(vis ? { visibility: vis } : {}),
      ...(modifiers.length > 0 ? { modifiers } : {}),
    });
    return;
  }

  const spacedAttr = line.match(/^(.+?)\s+([A-Za-z_][\w$]*)(?:\s*=\s*(.+))?$/);
  if (spacedAttr) {
    addClassifierMember(node, 'attributes', {
      kind: 'attribute',
      name: spacedAttr[2].trim(),
      type: spacedAttr[1].trim(),
      ...(vis ? { visibility: vis } : {}),
      ...(modifiers.length > 0 ? { modifiers } : {}),
    });
    return;
  }

  // Bare attribute name
  const bareName = line.replace(/;+$/, '').trim();
  if (bareName) {
    addClassifierMember(node, 'attributes', {
      kind: 'attribute',
      name: bareName,
      ...(vis ? { visibility: vis } : {}),
      ...(modifiers.length > 0 ? { modifiers } : {}),
    });
  }
}

export function parsePlantUmlClass(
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
  const containerStack: Array<{ kind: 'package' | 'classifier'; node: GraphNode }> = [];
  let inBlockComment = false;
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

  const currentPackage = (): GraphNode | undefined => {
    for (let k = containerStack.length - 1; k >= 0; k--) {
      if (containerStack[k].kind === 'package') return containerStack[k].node;
    }
    return undefined;
  };

  const currentClassifier = (): GraphNode | undefined => {
    const top = containerStack[containerStack.length - 1];
    return top?.kind === 'classifier' ? top.node : undefined;
  };

  const ensureClassifier = (
    rawName: string,
    alias?: string,
    kind: ClassifierKind = 'class',
    isAbstract = false,
  ): GraphNode => {
    const key = alias ?? rawName;
    const existing = byName.get(key) ?? byName.get(rawName);
    if (existing) {
      if (existing.classifier && kind !== 'class' && existing.classifier.kind === 'class') {
        existing.type = kind;
        existing.symbol = umlSymbolForKind(kind);
        existing.classifier.kind = kind;
      }
      if (isAbstract && existing.classifier) {
        const mods = existing.classifier.modifiers ?? [];
        if (!mods.includes('abstract')) existing.classifier.modifiers = [...mods, 'abstract'];
      }
      return existing;
    }

    const id = nodeIds.reserve(key) ? key : nodeIds.allocateFromLabel(rawName);
    const classifier = classifierFor(kind, rawName, undefined, false);
    if (isAbstract) classifier.modifiers = ['abstract'];

    const node: GraphNode = {
      id,
      type: kind,
      symbol: umlSymbolForKind(kind),
      label: rawName,
      classifier,
    };

    byName.set(rawName, node);
    byName.set(id, node);
    if (alias) byName.set(alias, node);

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

    // Closing brace for classifier or package
    if (trimmed === '}') {
      if (containerStack.length > 0) containerStack.pop();
      else report('error', 'plantuml.brace.unparsed', 'Unmatched closing brace', lineNumber, trimmed);
      continue;
    }

    // Inside a classifier body -> parse members
    const activeClass = currentClassifier();
    if (activeClass) {
      parseMemberLine(activeClass, trimmed);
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
    const titleMatch = trimmed.match(/^title\s+(.+)$/i);
    if (titleMatch) {
      graphName = titleMatch[1].trim();
      continue;
    }

    // Dropped directives
    if (/^(?:skinparam|!include|!theme|!define|!if|!else|!endif|!|hide|show|scale|legend|end\s*legend|together|set\s+namespaceSeparator|allowmixing|header|footer|caption)\b/i.test(trimmed)) {
      report('info', 'plantuml.class.directive.dropped', `Directive not represented: ${trimmed}`, lineNumber, trimmed);
      if (trimmed.endsWith('{') && !trimmed.includes('}')) skipBraceDepth = 1;
      continue;
    }
    if (/^note\b/i.test(trimmed)) {
      report('info', 'plantuml.note.dropped', `notes are not represented: ${trimmed}`, lineNumber, trimmed);
      if (!/:/.test(trimmed)) inMultilineNote = true;
      continue;
    }

    // Package / namespace container
    const pkgMatch = trimmed.match(/^(?:package|namespace)\s+(?:"([^"]+)"|([^\s{]+))(?:\s+as\s+(\w+))?.*\{\s*$/i);
    if (pkgMatch) {
      const label = pkgMatch[1] ?? pkgMatch[2];
      const alias = pkgMatch[3];
      const id = alias && nodeIds.reserve(alias) ? alias : nodeIds.allocateFromLabel(label);
      const pkgNode: GraphNode = { id, type: 'group', label, children: [] };
      const outer = currentPackage();
      if (outer) {
        pkgNode.parent = outer.id;
        (outer.children ??= []).push(pkgNode);
      } else {
        nodes.push(pkgNode);
      }
      containerStack.push({ kind: 'package', node: pkgNode });
      continue;
    }

    // Classifier declaration: [abstract] class|interface|enum|annotation|struct|protocol Name [as Alias] [<<stereo>>] [#style] [{]
    const opensBrace = trimmed.endsWith('{');
    const declBody = (opensBrace ? trimmed.slice(0, -1) : trimmed)
      .replace(/<<[^>]+>>/g, '')
      .replace(/\[\[[^\]]+\]\]/g, '')
      .replace(/\s+#\S+/g, '')
      .trim();

    const declMatch = declBody.match(
      /^(abstract\s+class|abstract|class|interface|enum|annotation|struct|protocol)\s+(?:"([^"]+)"|([^\s<{]+)(?:<[^>]+>)?)(?:\s+as\s+(?:"([^"]+)"|([^\s{]+)))?(?:\s+(extends|implements)\s+([\w.,\s]+))?$/i,
    );
    if (declMatch) {
      const rawKw = declMatch[1].toLowerCase().replace(/\s+/g, ' ');
      const isAbstract = rawKw === 'abstract' || rawKw === 'abstract class';
      const kind: ClassifierKind =
        rawKw === 'interface' || rawKw === 'protocol'
          ? 'interface'
          : rawKw === 'enum'
            ? 'enum'
            : 'class';
      const rawName = (declMatch[2] ?? declMatch[3]).trim();
      const alias = (declMatch[4] ?? declMatch[5])?.trim();
      const node = ensureClassifier(rawName, alias, kind, isAbstract);
      if (declMatch[6] && declMatch[7]) {
        const isImplements = declMatch[6].toLowerCase() === 'implements';
        for (const baseRaw of declMatch[7].split(',')) {
          const baseName = baseRaw.trim();
          if (!baseName) continue;
          const baseNode = ensureClassifier(baseName, undefined, isImplements ? 'interface' : 'class');
          edges.push({
            id: allocateEdgeId(node.id, baseNode.id, edgeIds),
            source: node.id,
            target: baseNode.id,
            targetEnd: { marker: { kind: 'triangle', fill: 'open' } },
            ...(isImplements ? { style: { lineStyle: 'dashed' as const } } : {}),
          });
        }
      }
      if (opensBrace) {
        containerStack.push({ kind: 'classifier', node });
      }
      continue;
    }

    // Relationship line: `A ["mult"] <arrow> ["mult"] B [: label]`
    const relMatch = trimmed.match(
      /^("[^"]+"|[\w.$]+)\s*(?:"([^"]*)"\s*)?(<?[|o*+#x^]?[-.]+(?:(?:up|down|left|right|u|d|l|r|\[[^\]]+\])[-.]+)?[|o*+#x^]?>?)\s*(?:"([^"]*)"\s*)?("[^"]+"|[\w.$]+)(?:\s*:\s*(.*))?$/i,
    );
    if (relMatch && /[-.]/.test(relMatch[3]) && relMatch[3].length >= 2) {
      const leftName = relMatch[1].replace(/^"|"$/g, '');
      const leftMult = parseMultiplicityToken(relMatch[2]);
      const rawConn = relMatch[3];
      const rightMult = parseMultiplicityToken(relMatch[4]);
      const rightName = relMatch[5].replace(/^"|"$/g, '');
      const label = relMatch[6]?.trim().replace(/^[<>]\s*/, '').replace(/\s*[<>]$/, '');

      // Normalize direction hints inside connector (e.g. `-down-|>` -> `--|>`)
      const conn = rawConn
        .replace(/\[[^\]]+\]/g, '')
        .replace(/(?<=[-.])(?:up|down|left|right|u|d|l|r)(?=[-.])/gi, '');
      const dashed = conn.includes('.');

      const leftNode = ensureClassifier(leftName);
      const rightNode = ensureClassifier(rightName);

      // Determine orientation & markers
      let source = leftNode.id;
      let target = rightNode.id;
      let sourceEnd: RelationshipEnd | undefined = leftMult ? { multiplicity: leftMult } : undefined;
      let targetEnd: RelationshipEnd | undefined = rightMult ? { multiplicity: rightMult } : undefined;

      if (conn.startsWith('<|')) {
        // Parent <|-- Child -> normalize so Child -> Parent with open triangle targetEnd
        source = rightNode.id;
        target = leftNode.id;
        sourceEnd = rightMult ? { multiplicity: rightMult } : undefined;
        targetEnd = {
          ...(leftMult ? { multiplicity: leftMult } : {}),
          marker: { kind: 'triangle', fill: 'open' },
        };
      } else if (conn.endsWith('|>')) {
        targetEnd = {
          ...(targetEnd ?? {}),
          marker: { kind: 'triangle', fill: 'open' },
        };
      } else if (conn.startsWith('*')) {
        sourceEnd = {
          ...(sourceEnd ?? {}),
          marker: { kind: 'diamond', fill: 'filled' },
        };
      } else if (conn.endsWith('*')) {
        targetEnd = {
          ...(targetEnd ?? {}),
          marker: { kind: 'diamond', fill: 'filled' },
        };
      } else if (conn.startsWith('o')) {
        sourceEnd = {
          ...(sourceEnd ?? {}),
          marker: { kind: 'diamond', fill: 'open' },
        };
      } else if (conn.endsWith('o')) {
        targetEnd = {
          ...(targetEnd ?? {}),
          marker: { kind: 'diamond', fill: 'open' },
        };
      } else if (conn.startsWith('<')) {
        source = rightNode.id;
        target = leftNode.id;
        sourceEnd = rightMult ? { multiplicity: rightMult } : undefined;
        targetEnd = {
          ...(leftMult ? { multiplicity: leftMult } : {}),
          navigability: 'navigable',
          marker: { kind: 'arrow', fill: 'open' },
        };
      } else if (conn.endsWith('>')) {
        targetEnd = {
          ...(targetEnd ?? {}),
          navigability: 'navigable',
          marker: { kind: 'arrow', fill: 'open' },
        };
      }

      const edge: GraphEdge = {
        id: allocateEdgeId(source, target, edgeIds),
        source,
        target,
        ...(label ? { label } : {}),
        ...(dashed ? { style: { lineStyle: 'dashed' } } : {}),
        ...(sourceEnd ? { sourceEnd } : {}),
        ...(targetEnd ? { targetEnd } : {}),
      };
      edges.push(edge);
      continue;
    }

    // External member syntax: `ClassName : +member`
    const extMember = trimmed.match(/^("[^"]+"|[\w.$]+)\s*:\s*(.+)$/);
    if (extMember) {
      const cls = ensureClassifier(extMember[1].replace(/^"|"$/g, ''));
      parseMemberLine(cls, extMember[2]);
      continue;
    }

    report('info', 'plantuml.line.unparsed', `Line not recognised: ${trimmed}`, lineNumber, trimmed);
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'plantuml-class',
    ...(options.graphName ?? graphName ? { name: options.graphName ?? graphName } : {}),
    nodes,
    edges,
    metadata: { notation: UML_CLASS_NOTATION },
    profile: UML_CLASS_PROFILE,
    ...(Object.keys(layoutOptions).length > 0 ? { layoutOptions } : {}),
  };

  return finishParse(diagnostics, graph);
}
