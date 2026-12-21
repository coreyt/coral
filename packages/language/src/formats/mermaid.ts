/**
 * Mermaid Diagram Importer
 *
 * Converts Mermaid diagram syntax to Graph-IR 3 for diagram types that have a
 * direct semantic match in Coral:
 * - flowchart / graph
 * - sequenceDiagram -> uml-sequence
 * - classDiagram -> uml-class
 * - stateDiagram / stateDiagram-v2 -> uml-state
 * - erDiagram -> erd
 * - block / block-beta -> block
 * - architecture-beta -> architecture
 *
 * Mermaid diagram types without a matching native Coral notation (timeline,
 * packet-beta, kanban, gantt, pie, mindmap, etc.) are refused cleanly by name.
 *
 * See SPECS.md for version tracking and feature status.
 */

import type {
  GraphNode,
  GraphEdge,
  ParseResult,
  LayoutOptions,
} from '../types.js';
import { finishParse, parseDiagnostic, type ParseDiagnostic } from '../diagnostics.js';
import { parseMermaidSequence } from './mermaidSequence.js';
import { parseMermaidClass } from './mermaidClass.js';
import {
  parseMermaidArchitectureSemantic,
  parseMermaidBlockSemantic,
  parseMermaidErSemantic,
  parseMermaidStateSemantic,
} from './mermaidSemantic.js';
import { parseMermaidC4 } from './mermaidC4.js';

export interface MermaidParseOptions {
  graphId?: string;
  graphName?: string;
}

// Diagram type detection patterns
const DIAGRAM_PATTERNS: Record<string, RegExp> = {
  flowchart: /^(flowchart|graph)\s+(TB|TD|BT|LR|RL)?/i,
  sequence: /^sequenceDiagram\s*$/i,
  class: /^classDiagram\s*$/,
  state: /^stateDiagram(-v2)?(?:\s|$)/i,
  er: /^erDiagram(?:\s|$)/i,
  block: /^block(?:-beta)?(?:\s|$)/i,
  architecture: /^architecture-beta(?:\s|$)/i,
  c4: /^(C4Context|C4Container|C4Component|C4Dynamic|C4Deployment)(?:\s|$)/i,
};

// Unsupported diagram types (refused cleanly when Coral has no native notation)
const UNSUPPORTED_DIAGRAMS: Record<string, string> = {
  timeline: 'Timeline diagrams (no matching native Coral notation yet)',
  'packet-beta': 'Packet diagrams (no matching native Coral notation yet)',
  packet: 'Packet diagrams (no matching native Coral notation yet)',
  kanban: 'Kanban boards (no matching native Coral notation yet)',
  gantt: 'Gantt charts',
  pie: 'Pie charts',
  quadrantChart: 'Quadrant charts',
  requirementDiagram: 'Requirement diagrams',
  gitGraph: 'Git graphs',
  mindmap: 'Mind maps',
  journey: 'User journey diagrams',
  zenuml: 'ZenUML diagrams',
  sankey: 'Sankey diagrams',
  xychart: 'XY charts',
  radar: 'Radar charts',
  treemap: 'Treemaps',
};

/** Find the diagram header line, skipping blank lines, `%%` comments, and optional YAML frontmatter. */
function findMermaidHeader(sourceLines: string[]): { headerIndex: number; frontmatterTitle?: string } {
  let idx = 0;
  let frontmatterTitle: string | undefined;

  while (idx < sourceLines.length && !sourceLines[idx].trim()) idx++;

  // Optional YAML frontmatter block (`--- ... ---`)
  if (idx < sourceLines.length && sourceLines[idx].trim() === '---') {
    let close = -1;
    for (let j = idx + 1; j < sourceLines.length; j++) {
      const t = sourceLines[j].trim();
      if (t === '---') {
        close = j;
        break;
      }
      const titleMatch = t.match(/^title\s*:\s*(.+)$/i);
      if (titleMatch && !frontmatterTitle) {
        frontmatterTitle = titleMatch[1].trim().replace(/^['"]|['"]$/g, '');
      }
    }
    if (close >= 0) {
      idx = close + 1;
    }
  }

  while (idx < sourceLines.length) {
    const t = sourceLines[idx].trim();
    if (!t || t.startsWith('%%')) {
      idx++;
      continue;
    }
    break;
  }

  return { headerIndex: idx < sourceLines.length ? idx : -1, frontmatterTitle };
}

/**
 * Parse Mermaid diagram syntax into Graph-IR
 */
export function parseMermaid(
  source: string,
  options: MermaidParseOptions = {}
): ParseResult {
  if (!source.trim()) {
    return finishParse([
      parseDiagnostic({
        severity: 'error',
        code: 'mermaid.input.unparsed',
        message: 'Empty input',
        position: { line: 1, column: 0, offset: 0 },
      }),
    ]);
  }

  const sourceLines = source.split('\n');
  const { headerIndex, frontmatterTitle } = findMermaidHeader(sourceLines);
  if (headerIndex < 0) {
    return finishParse([
      parseDiagnostic({
        severity: 'error',
        code: 'mermaid.diagram.unparsed',
        message: 'Could not detect Mermaid diagram type. Line must start with a valid diagram keyword.',
        position: { line: 1, column: 0, offset: 0 },
      }),
    ]);
  }

  const resolvedOptions: MermaidParseOptions =
    !options.graphName && frontmatterTitle ? { ...options, graphName: frontmatterTitle } : options;
  const firstLine = sourceLines[headerIndex].trim();
  const lines = sourceLines.slice(headerIndex);
  const headerColumn = Math.max(0, sourceLines[headerIndex].search(/\S/));
  const headerOffset = sourceLines
    .slice(0, headerIndex)
    .reduce((offset, line) => offset + line.length + 1, 0) + headerColumn;

  // Detect diagram type
  const diagramType = detectDiagramType(firstLine);

  if (!diagramType) {
    // Check if it's an unsupported type
    const unsupportedType = detectUnsupportedType(firstLine);
    if (unsupportedType) {
      return finishParse([
        parseDiagnostic({
          severity: 'error',
          code: 'mermaid.diagram.unsupported',
          message: `Unsupported Mermaid diagram type: ${unsupportedType}. Supported types: flowchart, sequenceDiagram, classDiagram, stateDiagram, erDiagram, block-beta, architecture-beta`,
          position: { line: headerIndex + 1, column: headerColumn, offset: headerOffset },
        }),
      ]);
    }

    return finishParse([
      parseDiagnostic({
        severity: 'error',
        code: 'mermaid.diagram.unparsed',
        message: 'Could not detect Mermaid diagram type. Line must start with a valid diagram keyword.',
        position: { line: headerIndex + 1, column: headerColumn, offset: headerOffset },
      }),
    ]);
  }

  // Parse based on diagram type
  switch (diagramType.type) {
    case 'flowchart':
      return parseFlowchart(lines, diagramType.match, resolvedOptions);
    case 'sequence':
      return parseMermaidSequence(sourceLines, { ...resolvedOptions, headerIndex });
    case 'class':
      return parseClass(sourceLines, headerIndex, resolvedOptions);
    case 'state':
      return parseMermaidStateSemantic(sourceLines, { ...resolvedOptions, headerIndex });
    case 'er':
      return parseMermaidErSemantic(sourceLines, { ...resolvedOptions, headerIndex });
    case 'block':
      return parseMermaidBlockSemantic(sourceLines, { ...resolvedOptions, headerIndex });
    case 'architecture':
      return parseMermaidArchitectureSemantic(sourceLines, { ...resolvedOptions, headerIndex });
    case 'c4':
      return parseMermaidC4(sourceLines, {
        ...resolvedOptions,
        headerIndex,
        viewKind: diagramType.match[1] ?? 'C4Context',
      });
    default:
      return finishParse([
        parseDiagnostic({
          severity: 'error',
          code: 'mermaid.diagram.unsupported',
          message: `Parser not implemented for: ${diagramType.type}`,
          position: { line: 1, column: 0, offset: 0 },
        }),
      ]);
  }
}

function detectDiagramType(firstLine: string): { type: string; match: RegExpMatchArray } | null {
  for (const [type, pattern] of Object.entries(DIAGRAM_PATTERNS)) {
    const match = firstLine.match(pattern);
    if (match) {
      return { type, match };
    }
  }
  return null;
}

function detectUnsupportedType(firstLine: string): string | null {
  for (const [keyword, description] of Object.entries(UNSUPPORTED_DIAGRAMS)) {
    if (firstLine.toLowerCase().startsWith(keyword.toLowerCase())) {
      return description;
    }
  }
  return null;
}

// ============================================================================
// Flowchart Parser
// ============================================================================

interface FlowchartContext {
  nodeMap: Map<string, GraphNode>;
  edges: GraphEdge[];
  edgeCounter: number;
  diagnostics: ParseDiagnostic[];
  currentLine: number;
}

function parseFlowchart(
  lines: string[],
  headerMatch: RegExpMatchArray,
  options: MermaidParseOptions
): ParseResult {
  const ctx: FlowchartContext = {
    nodeMap: new Map(),
    edges: [],
    edgeCounter: 0,
    diagnostics: [],
    currentLine: 0,
  };

  const direction = headerMatch[2]?.toUpperCase();
  const layoutOptions: LayoutOptions = {
    direction: directionMap[direction] || 'DOWN',
  };

  let subgraphStack: { id: string; label?: string; nodes: string[] }[] = [];

  for (let i = 1; i < lines.length; i++) {
    ctx.currentLine = i + 1;
    const line = lines[i].trim();

    if (!line || line.startsWith('%%')) continue;

    // Subgraph start
    const subgraphMatch = line.match(/^subgraph\s+(\w+)(?:\s*\[([^\]]+)\])?\s*$/);
    if (subgraphMatch) {
      subgraphStack.push({
        id: subgraphMatch[1],
        label: subgraphMatch[2],
        nodes: [],
      });
      continue;
    }

    // Subgraph end
    if (line === 'end' && subgraphStack.length > 0) {
      const subgraph = subgraphStack.pop()!;
      const groupNode: GraphNode = {
        id: subgraph.id,
        type: 'group',
        label: subgraph.label || subgraph.id,
        children: subgraph.nodes.map(nodeId => {
          const node = ctx.nodeMap.get(nodeId)!;
          node.parent = subgraph.id;
          return node;
        }),
      };
      ctx.nodeMap.set(subgraph.id, groupNode);
      continue;
    }

    // Parse edges or nodes
    const edgeParsed = parseFlowchartEdgeLine(line, ctx);
    if (edgeParsed) {
      if (subgraphStack.length > 0) {
        const current = subgraphStack[subgraphStack.length - 1];
        for (const nodeId of edgeParsed.nodeIds) {
          if (!current.nodes.includes(nodeId)) {
            current.nodes.push(nodeId);
          }
        }
      }
      continue;
    }

    const nodeParsed = parseFlowchartNodeLine(line, ctx);
    if (nodeParsed) {
      if (subgraphStack.length > 0) {
        const current = subgraphStack[subgraphStack.length - 1];
        if (!current.nodes.includes(nodeParsed)) {
          current.nodes.push(nodeParsed);
        }
      }
      continue;
    }

    // Nothing matched. Previously this line was skipped in silence.
    ctx.diagnostics.push(
      parseDiagnostic({
        severity: 'info',
        code: 'mermaid.line.unparsed',
        message: `Line not recognised by the flowchart parser: ${line}`,
        position: { line: ctx.currentLine, column: 0, offset: 0 },
        source: line,
      })
    );
  }

  const nodes: GraphNode[] = [];
  for (const node of ctx.nodeMap.values()) {
    if (!node.parent) nodes.push(node);
  }

  return finishParse(ctx.diagnostics, {
    version: '3.0.0',
    id: options.graphId || 'mermaid-flowchart',
    name: options.graphName,
    nodes,
    edges: ctx.edges,
    layoutOptions,
  });
}

const directionMap: Record<string, LayoutOptions['direction']> = {
  TB: 'DOWN', TD: 'DOWN', BT: 'UP', LR: 'RIGHT', RL: 'LEFT',
};

// Flowchart node shapes: [pattern, nodeType]
const FLOWCHART_SHAPES: [RegExp, string][] = [
  [/^\[\(([^\)]*)\)\]$/, 'database'],   // [(text)]
  [/^\(\[([^\]]*)\]\)$/, 'service'],      // ([text])
  [/^\[\[([^\]]*)\]\]$/, 'module'],       // [[text]]
  [/^\(\(\(([^\)]*)\)\)\)$/, 'actor'],  // (((text)))
  [/^\(\(([^\)]*)\)\)$/, 'service'],      // ((text))
  [/^\(([^\)]*)\)$/, 'service'],           // (text)
  [/^\{([^\}]*)\}$/, 'module'],            // {text}
  [/^\{\{([^\}]*)\}\}$/, 'group'],         // {{text}}
  [/^\[([^\]]*)\]$/, 'service'],           // [text]
  [/^>([^\]]*)\]$/, 'service'],            // >text]
];

function parseFlowchartNodeLine(line: string, ctx: FlowchartContext): string | null {
  const nodePattern = /^(\w+)(.*)$/;
  const match = line.match(nodePattern);
  if (!match) return null;

  const id = match[1];
  const rest = match[2].trim();

  if (!rest || ctx.nodeMap.has(id)) {
    if (!ctx.nodeMap.has(id)) {
      ctx.nodeMap.set(id, { id, type: 'service', label: id });
    }
    return id;
  }

  let type = 'service';
  let label = id;
  let matchedShape = false;

  for (const [pattern, nodeType] of FLOWCHART_SHAPES) {
    const shapeMatch = rest.match(pattern);
    if (shapeMatch) {
      type = nodeType;
      label = shapeMatch[1] || id;
      matchedShape = true;
      break;
    }
  }

  // A bare identifier is a node. Text following it must be a recognised
  // Mermaid shape; otherwise accepting only the first word hides bad output.
  if (rest && !matchedShape) return null;

  ctx.nodeMap.set(id, { id, type, label });
  return id;
}

// Edge patterns for flowchart
const EDGE_ARROWS = [
  { pattern: /-->/,  edge: undefined },
  { pattern: /---/,  edge: { targetEnd: { marker: { kind: 'none' as const, fill: 'unspecified' as const } } } },
  { pattern: /-\.->/, edge: { style: { lineStyle: 'dashed' as const } } },
  { pattern: /==>/,  edge: { style: { lineStyle: 'solid' as const } } },
  { pattern: /--o/,  edge: { targetEnd: { marker: { kind: 'circle' as const, fill: 'unspecified' as const } } } },
  { pattern: /--x/,  edge: { targetEnd: { marker: { kind: 'none' as const, fill: 'unspecified' as const } } } },
  { pattern: /~~~/,  edge: { style: { lineStyle: 'dotted' as const } } },
];

// Node shape patterns for the two-pass tokenizer
const NODE_SHAPE_PATTERNS: [RegExp, string][] = [
  [/^\[\(([^\)]*)\)\]/, 'database'],       // [(text)]
  [/^\(\[([^\]]*)\]\)/, 'stadium'],        // ([text])
  [/^\[\[([^\]]*)\]\]/, 'subroutine'],     // [[text]]
  [/^\(\(\(([^\)]*)\)\)\)/, 'doublecircle'], // (((text)))
  [/^\(\(([^\)]*)\)\)/, 'circle'],          // ((text))
  [/^\(([^\)]*)\)/, 'round'],              // (text)
  [/^\{\{([^\}]*)\}\}/, 'hexagon'],        // {{text}}
  [/^\{([^\}]*)\}/, 'diamond'],            // {text}
  [/^\[([^\]]*)\]/, 'box'],                // [text]
];

function tokenizeNode(text: string): { id: string; consumed: number; label?: string; shape?: string } | null {
  const idMatch = text.match(/^(\w+)/);
  if (!idMatch) return null;

  const id = idMatch[1];
  const afterId = text.slice(id.length);

  for (const [pattern, shape] of NODE_SHAPE_PATTERNS) {
    const shapeMatch = afterId.match(pattern);
    if (shapeMatch) {
      return { id, consumed: id.length + shapeMatch[0].length, label: shapeMatch[1], shape };
    }
  }

  return { id, consumed: id.length };
}

function tokenizeArrow(
  text: string,
): { consumed: number; label?: string; edge?: Pick<GraphEdge, 'style' | 'targetEnd'> } | null {
  const arrowMatch = text.match(/^(-.->|-->|===|==>|---|--o|--x|~~~)/);
  if (!arrowMatch) return null;

  const arrowType = arrowMatch[1];
  let consumed = arrowType.length;

  // Check for edge label: |label text|
  let label: string | undefined;
  const rest = text.slice(consumed);
  const labelMatch = rest.match(/^\|([^|]*)\|/);
  if (labelMatch) {
    label = labelMatch[1];
    consumed += labelMatch[0].length;
  }

  const arrowDef = EDGE_ARROWS.find(a => a.pattern.test(arrowType));
  return { consumed, label, edge: arrowDef?.edge };
}

function parseFlowchartEdgeLine(line: string, ctx: FlowchartContext): { nodeIds: string[] } | null {
  // Two-pass tokenizer: alternate node → arrow → node → arrow → ...
  // Handles chains like: A[label] -->|text| B{shape} -.-> C
  const parts: { id: string; label?: string; shape?: string }[] = [];
  const arrows: { label?: string; edge?: Pick<GraphEdge, 'style' | 'targetEnd'> }[] = [];

  let pos = 0;
  const trimmed = line.trimStart();
  pos = 0;

  // Parse first node
  const firstNode = tokenizeNode(trimmed);
  if (!firstNode) return null;
  parts.push(firstNode);
  pos = firstNode.consumed;

  // Alternate: skip whitespace → arrow → skip whitespace → node
  while (pos < trimmed.length) {
    // Skip whitespace
    while (pos < trimmed.length && /\s/.test(trimmed[pos])) pos++;
    if (pos >= trimmed.length) break;

    const arrow = tokenizeArrow(trimmed.slice(pos));
    if (!arrow) break;
    pos += arrow.consumed;

    // Skip whitespace
    while (pos < trimmed.length && /\s/.test(trimmed[pos])) pos++;
    if (pos >= trimmed.length) break;

    const node = tokenizeNode(trimmed.slice(pos));
    if (!node) break;
    parts.push(node);
    arrows.push({ label: arrow.label, edge: arrow.edge });
    pos += node.consumed;
  }

  if (parts.length < 2 || arrows.length === 0) return null;

  const nodeIds: string[] = [];

  for (const part of parts) {
    nodeIds.push(part.id);
    if (!ctx.nodeMap.has(part.id)) {
      ctx.nodeMap.set(part.id, {
        id: part.id,
        type: shapeToType(part.shape),
        label: part.label || part.id,
      });
    } else if (part.label) {
      const existing = ctx.nodeMap.get(part.id)!;
      existing.label = part.label;
      if (part.shape) existing.type = shapeToType(part.shape);
    }
  }

  for (let i = 0; i < arrows.length && i < parts.length - 1; i++) {
    const sourceId = parts[i].id;
    const targetId = parts[i + 1].id;
    const edge: GraphEdge = {
      id: `edge_${++ctx.edgeCounter}`,
      source: sourceId,
      target: targetId,
    };
    if (arrows[i].label) edge.label = arrows[i].label;
    if (arrows[i].edge) Object.assign(edge, arrows[i].edge);

    ctx.edges.push(edge);
  }

  return { nodeIds };
}

function shapeToType(shape?: string): string {
  switch (shape) {
    case 'database': return 'database';
    case 'doublecircle':
    case 'circle': return 'actor';
    case 'diamond':
    case 'subroutine': return 'module';
    case 'hexagon': return 'group';
    default: return 'service';
  }
}

// ============================================================================
// Class Diagram Parser
// ============================================================================

function parseClass(lines: string[], headerIndex: number, options: MermaidParseOptions): ParseResult {
  return parseMermaidClass(lines, { ...options, headerIndex });
}

