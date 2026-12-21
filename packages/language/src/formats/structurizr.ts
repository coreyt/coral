/**
 * Clean-room Structurizr DSL importer (IMP-10).
 *
 * Lowers Structurizr DSL workspaces (`workspace`, `model`, `person`,
 * `softwareSystem`, `container`, `component`, `element`, `group`, `enterprise`,
 * `deploymentEnvironment`, `deploymentNode`, `infrastructureNode`,
 * `softwareSystemInstance`, `containerInstance`, `instanceOf`, flat &
 * hierarchical identifiers, `->` relationships, nested metadata/properties,
 * and `views` / `autoLayout`) into Coral `architecture` GraphIR 3.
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

export type StructurizrParseOptions = ParseOptions;

interface DslStatement {
  line: number;
  tokens: string[];
  raw: string;
}

interface PendingRel {
  sourceRef: string;
  targetRef: string;
  scopePath: string[];
  label?: string;
  technology?: string;
  tags?: string[];
  properties: Record<string, string>;
  line: number;
  fromDynamicView?: boolean;
  stepOrder?: string;
}

interface PendingInstance {
  node: GraphNode;
  targetRef: string;
  scopePath: string[];
  line: number;
}

interface RegisteredElement {
  node: GraphNode;
  localId?: string;
  fullPath?: string;
  kind: string;
}

interface ViewSummary {
  kind: string;
  scope?: string;
  key?: string;
  title?: string;
}

/**
 * Strip comments and tokenize a Structurizr DSL document into line-scoped
 * token statements, separating `{` and `}` into standalone delimiter tokens.
 */
function tokenizeDsl(source: string): DslStatement[] {
  const statements: DslStatement[] = [];
  const lines = source.split('\n');
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const lineNumber = i + 1;
    const tokens: string[] = [];
    let j = 0;

    while (j < rawLine.length) {
      if (inBlockComment) {
        const endIdx = rawLine.indexOf('*/', j);
        if (endIdx === -1) {
          j = rawLine.length;
        } else {
          inBlockComment = false;
          j = endIdx + 2;
        }
        continue;
      }

      const ch = rawLine[j];
      if (ch === ' ' || ch === '\t' || ch === '\r') {
        j++;
        continue;
      }

      // Block comment start
      if (ch === '/' && rawLine[j + 1] === '*') {
        inBlockComment = true;
        j += 2;
        continue;
      }

      // Line comment `//` or `#`
      if ((ch === '/' && rawLine[j + 1] === '/') || ch === '#') {
        break;
      }

      // Braces as standalone tokens
      if (ch === '{' || ch === '}') {
        tokens.push(ch);
        j++;
        continue;
      }

      // Quoted string
      if (ch === '"') {
        let str = '"';
        j++;
        while (j < rawLine.length) {
          const c = rawLine[j];
          if (c === '\\' && j + 1 < rawLine.length) {
            const next = rawLine[j + 1];
            str += next === 'n' ? '\n' : next;
            j += 2;
            continue;
          }
          if (c === '"') {
            str += '"';
            j++;
            break;
          }
          str += c;
          j++;
        }
        tokens.push(str);
        continue;
      }

      // Bare token (word, identifier, ->, =, !directive, etc.)
      let start = j;
      while (j < rawLine.length) {
        const c = rawLine[j];
        if (
          c === ' ' ||
          c === '\t' ||
          c === '\r' ||
          c === '{' ||
          c === '}' ||
          c === '"' ||
          c === '#' ||
          (c === '/' && (rawLine[j + 1] === '/' || rawLine[j + 1] === '*'))
        ) {
          break;
        }
        j++;
      }
      if (j > start) {
        tokens.push(rawLine.slice(start, j));
      }
    }

    if (tokens.length > 0) {
      statements.push({ line: lineNumber, tokens, raw: rawLine.trim() });
    }
  }

  return statements;
}

function isQuoted(tok: string | undefined): boolean {
  return Boolean(tok && tok.length >= 2 && tok.startsWith('"') && tok.endsWith('"'));
}

function unquote(tok: string): string {
  return isQuoted(tok) ? tok.slice(1, -1) : tok;
}

function inferNodeType(kind: string, label: string, technology?: string, tags: string[] = []): string {
  const k = kind.toLowerCase();
  const tagText = tags.join(' ').toLowerCase();
  const hint = `${label} ${technology ?? ''} ${tagText}`.toLowerCase();

  if (k === 'person') return 'actor';
  if (k === 'group' || k === 'enterprise' || k === 'deploymentenvironment' || k === 'deploymentnode') {
    return 'group';
  }
  if (k === 'component') return 'module';
  if (k === 'element') return 'module';
  if (k === 'infrastructurenode') return 'service';
  if (k === 'softwaresystem') {
    if (tagText.includes('external') || tagText.includes('existing')) return 'external_api';
    return 'service';
  }
  if (k === 'container') {
    if (/\b(?:database|db|postgres|postgresql|mysql|mariadb|oracle|mongo|mongodb|redis|rds|dynamodb|sql|schema)\b/.test(hint)) {
      return 'database';
    }
    if (/\b(?:queue|kafka|rabbitmq|amqp|sqs|sns|pubsub|broker|topic|event\s*bus)\b/.test(hint)) {
      return 'queue';
    }
    if (tagText.includes('external')) return 'external_api';
    return 'service';
  }
  return 'service';
}

function mapAutoLayoutDirection(dir: string | undefined): LayoutOptions['direction'] | undefined {
  switch (dir?.toLowerCase()) {
    case 'lr': return 'RIGHT';
    case 'rl': return 'LEFT';
    case 'tb': return 'DOWN';
    case 'bt': return 'UP';
    default: return undefined;
  }
}

const MODEL_ELEMENT_KEYWORDS = new Set([
  'person',
  'softwaresystem',
  'container',
  'component',
  'element',
  'group',
  'enterprise',
  'deploymentenvironment',
  'deploymentnode',
  'infrastructurenode',
]);

const INSTANCE_KEYWORDS = new Set([
  'softwaresysteminstance',
  'containerinstance',
  'instanceof',
]);

const VIEW_KEYWORDS = new Set([
  'systemlandscape',
  'systemcontext',
  'container',
  'component',
  'dynamic',
  'deployment',
  'filtered',
  'custom',
  'image',
]);

type BlockContext =
  | { kind: 'workspace' }
  | { kind: 'model' }
  | { kind: 'element'; node: GraphNode; scopeName?: string; elementKind: string }
  | { kind: 'relationship'; rel: PendingRel }
  | { kind: 'properties'; target: Record<string, string> }
  | { kind: 'views' }
  | { kind: 'view'; view: ViewSummary }
  | { kind: 'dynamic-group' }
  | { kind: 'skip'; reason: string };

/**
 * Parse Structurizr DSL source into Coral `architecture` GraphIR 3.
 */
export function parseStructurizr(
  source: string,
  options: StructurizrParseOptions = {},
): ParseResult {
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const layoutOptions: LayoutOptions = {};

  const statements = tokenizeDsl(source);
  const blockStack: BlockContext[] = [];
  const byFullPath = new Map<string, RegisteredElement>();
  const byLocalId = new Map<string, RegisteredElement[]>();
  const pendingRels: PendingRel[] = [];
  const pendingInstances: PendingInstance[] = [];
  const views: ViewSummary[] = [];
  const constants = new Map<string, string>();

  let graphName: string | undefined;
  let workspaceDescription: string | undefined;
  let identifiersMode: 'flat' | 'hierarchical' = 'flat';
  let sawWorkspace = false;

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

  const substConstants = (s: string): string => {
    if (constants.size === 0 || !s.includes('${')) return s;
    return s.replace(/\$\{([^}]+)\}/g, (full, key: string) => constants.get(key) ?? full);
  };

  const currentScopePath = (): string[] => {
    const out: string[] = [];
    for (const ctx of blockStack) {
      if (ctx.kind === 'element' && ctx.scopeName) {
        out.push(ctx.scopeName);
      }
    }
    return out;
  };

  const currentParentNode = (): GraphNode | undefined => {
    for (let k = blockStack.length - 1; k >= 0; k--) {
      const ctx = blockStack[k];
      if (ctx.kind === 'element') return ctx.node;
    }
    return undefined;
  };

  const registerElement = (node: GraphNode, localId: string | undefined, kind: string) => {
    const scope = currentScopePath();
    const fullPath = localId ? (scope.length > 0 ? [...scope, localId].join('.') : localId) : undefined;
    const entry: RegisteredElement = { node, localId, fullPath, kind };
    if (fullPath) byFullPath.set(fullPath, entry);
    if (localId) {
      const list = byLocalId.get(localId) ?? [];
      list.push(entry);
      byLocalId.set(localId, list);
    }
    // Also index by graph node ID
    if (!byFullPath.has(node.id)) byFullPath.set(node.id, entry);
  };

  const resolveRef = (ref: string, scopePath: string[]): RegisteredElement | undefined => {
    const clean = ref.trim();
    if (!clean) return undefined;

    // 1. Walk enclosing scopes from innermost to outermost
    for (let len = scopePath.length; len >= 0; len--) {
      const candidate = len > 0 ? `${scopePath.slice(0, len).join('.')}.${clean}` : clean;
      const hit = byFullPath.get(candidate);
      if (hit) return hit;
    }

    // 2. Direct full-path lookup
    const exact = byFullPath.get(clean);
    if (exact) return exact;

    // 3. Flat/local ID lookup
    const locals = byLocalId.get(clean);
    if (locals && locals.length > 0) return locals[0];

    // 4. Suffix match for hierarchical references without root prefix
    if (clean.includes('.')) {
      const suffix = `.${clean}`;
      for (const [pathKey, entry] of byFullPath.entries()) {
        if (pathKey.endsWith(suffix)) return entry;
      }
    }

    return undefined;
  };

  const attachChild = (node: GraphNode) => {
    const parent = currentParentNode();
    if (parent) {
      node.parent = parent.id;
      (parent.children ??= []).push(node);
      // Upgrade parent to compound `group` when it receives child elements
      if (parent.type !== 'group') {
        parent.type = 'group';
      }
    } else {
      nodes.push(node);
    }
  };

  for (const stmt of statements) {
    let tokens = stmt.tokens.slice();

    // Handle trailing `{` and leading/standalone `}`
    while (tokens.length > 0 && tokens[0] === '}') {
      tokens.shift();
      if (blockStack.length > 0) {
        blockStack.pop();
      } else {
        report('error', 'structurizr.brace.unparsed', 'Unmatched closing brace', stmt.line, stmt.raw);
      }
    }
    if (tokens.length === 0) continue;

    // Split off trailing `{` (and handle inline `{ }` empty blocks)
    let opensBlock = false;
    let inlineEmptyBlock = false;
    if (tokens.length >= 2 && tokens[tokens.length - 2] === '{' && tokens[tokens.length - 1] === '}') {
      tokens = tokens.slice(0, -2);
      inlineEmptyBlock = true;
    } else if (tokens[tokens.length - 1] === '{') {
      tokens = tokens.slice(0, -1);
      opensBlock = true;
    }

    const top = blockStack[blockStack.length - 1];

    // Inside a skipped block (styles, branding, documentation, animation, etc.)
    if (top?.kind === 'skip') {
      if (opensBlock) blockStack.push({ kind: 'skip', reason: top.reason });
      continue;
    }

    // Standalone `{` inside dynamic view (parallel branch block)
    if (tokens.length === 0 && opensBlock) {
      blockStack.push(top?.kind === 'view' || top?.kind === 'dynamic-group' ? { kind: 'dynamic-group' } : { kind: 'skip', reason: 'block' });
      continue;
    }
    if (tokens.length === 0) continue;

    // Inside `properties { key value }`
    if (top?.kind === 'properties') {
      if (tokens.length >= 2) {
        const key = substConstants(unquote(tokens[0]));
        const val = substConstants(unquote(tokens[1]));
        top.target[key] = val;
      }
      if (opensBlock) blockStack.push({ kind: 'skip', reason: 'nested-properties' });
      continue;
    }

    const first = tokens[0];
    const firstLower = first.toLowerCase();

    // `!` directives
    if (first.startsWith('!')) {
      if (firstLower === '!identifiers' && tokens[1]) {
        const mode = tokens[1].toLowerCase();
        if (mode === 'hierarchical' || mode === 'flat') identifiersMode = mode;
      } else if (firstLower === '!constant' && tokens.length >= 3) {
        constants.set(tokens[1], unquote(tokens[2]));
      } else if (firstLower === '!impliedrelationships') {
        // Recognized semantic setting; recorded as info if needed
      } else if (
        firstLower === '!element' ||
        firstLower === '!relationship' ||
        firstLower === '!ref'
      ) {
        if (opensBlock) blockStack.push({ kind: 'skip', reason: firstLower });
      } else {
        report('info', 'structurizr.directive.dropped', `Directive not evaluated: ${stmt.raw}`, stmt.line, stmt.raw);
        if (opensBlock) blockStack.push({ kind: 'skip', reason: firstLower });
      }
      continue;
    }

    // Top-level `workspace ["Name"] ["Description"] {`
    if (firstLower === 'workspace') {
      sawWorkspace = true;
      const args = tokens.slice(1).filter((t) => t.toLowerCase() !== 'extends');
      if (args.length >= 1 && isQuoted(args[0])) graphName = substConstants(unquote(args[0]));
      if (args.length >= 2 && isQuoted(args[1])) workspaceDescription = substConstants(unquote(args[1]));
      if (opensBlock) blockStack.push({ kind: 'workspace' });
      continue;
    }

    // `model {`
    if (firstLower === 'model' && (top?.kind === 'workspace' || !top)) {
      if (opensBlock) blockStack.push({ kind: 'model' });
      continue;
    }

    // `views {`
    if (firstLower === 'views' && (top?.kind === 'workspace' || !top)) {
      if (opensBlock) blockStack.push({ kind: 'views' });
      continue;
    }

    // `configuration {` / `branding {` / `terminology {` / `styles {` / `themes` / `theme`
    if (
      firstLower === 'styles' ||
      firstLower === 'branding' ||
      firstLower === 'terminology' ||
      firstLower === 'theme' ||
      firstLower === 'themes'
    ) {
      report('info', 'structurizr.styling.dropped', `Structurizr styling "${first}" is not preserved in GraphIR`, stmt.line, stmt.raw);
      if (opensBlock) blockStack.push({ kind: 'skip', reason: firstLower });
      continue;
    }
    if (firstLower === 'configuration' || firstLower === 'users' || firstLower === 'perspectives') {
      if (opensBlock) blockStack.push({ kind: 'skip', reason: firstLower });
      continue;
    }

    // Inside `views` or a view block
    if (top?.kind === 'views' || top?.kind === 'view' || top?.kind === 'dynamic-group') {
      if (top.kind === 'views' && VIEW_KEYWORDS.has(firstLower)) {
        const view: ViewSummary = { kind: firstLower };
        const rest = tokens.slice(1);
        if (rest.length >= 1) view.scope = unquote(rest[0]);
        if (rest.length >= 2) view.key = unquote(rest[1]);
        if (rest.length >= 3) view.title = unquote(rest[2]);
        views.push(view);
        if (opensBlock) blockStack.push({ kind: 'view', view });
        continue;
      }

      if (firstLower === 'autolayout') {
        const dir = mapAutoLayoutDirection(tokens[1]);
        if (dir && !layoutOptions.direction) layoutOptions.direction = dir;
        continue;
      }

      if (firstLower === 'title' && tokens[1] && !graphName) {
        graphName = substConstants(unquote(tokens[1]));
        continue;
      }

      if (firstLower === 'animation' || firstLower === 'properties') {
        if (opensBlock) blockStack.push({ kind: 'skip', reason: firstLower });
        continue;
      }

      // Dynamic view interaction step: `[1:] a -> b ["desc"] ["tech"]`
      const arrowIdx = tokens.indexOf('->');
      if (arrowIdx >= 1 && arrowIdx + 1 < tokens.length) {
        let stepOrder: string | undefined;
        let srcTokIdx = arrowIdx - 1;
        if (arrowIdx >= 2 && tokens[0].endsWith(':')) {
          stepOrder = tokens[0].slice(0, -1);
        }
        const sourceRef = tokens[srcTokIdx];
        const targetRef = tokens[arrowIdx + 1];
        const desc = tokens[arrowIdx + 2] ? substConstants(unquote(tokens[arrowIdx + 2])) : undefined;
        const tech = tokens[arrowIdx + 3] ? substConstants(unquote(tokens[arrowIdx + 3])) : undefined;
        pendingRels.push({
          sourceRef,
          targetRef,
          scopePath: [],
          ...(desc ? { label: desc } : {}),
          ...(tech ? { technology: tech } : {}),
          properties: {},
          line: stmt.line,
          fromDynamicView: true,
          ...(stepOrder ? { stepOrder } : {}),
        });
        if (opensBlock) blockStack.push({ kind: 'skip', reason: 'dynamic-rel' });
        continue;
      }

      // Other view statements (`include`, `exclude`, `default`, `description`, etc.)
      if (opensBlock) blockStack.push({ kind: 'skip', reason: 'view-subblock' });
      continue;
    }

    // Metadata properties inside element or relationship blocks
    if (top?.kind === 'element') {
      if (firstLower === 'description' && tokens[1]) {
        top.node.description = substConstants(unquote(tokens[1]));
        continue;
      }
      if (firstLower === 'technology' && tokens[1]) {
        top.node.properties = {
          ...(top.node.properties ?? {}),
          technology: substConstants(unquote(tokens[1])),
        };
        continue;
      }
      if ((firstLower === 'tags' || firstLower === 'tag') && tokens.length >= 2) {
        const added = tokens
          .slice(1)
          .flatMap((t) => substConstants(unquote(t)).split(','))
          .map((t) => t.trim())
          .filter(Boolean);
        const existing = Array.isArray(top.node.properties?.tags) ? (top.node.properties.tags as string[]) : [];
        const merged = [...existing, ...added];
        top.node.properties = { ...(top.node.properties ?? {}), tags: merged };
        // Re-check inferred type if tags mark database/queue/external on a leaf element
        if (!top.node.children?.length) {
          top.node.type = inferNodeType(
            top.elementKind,
            top.node.label ?? '',
            typeof top.node.properties.technology === 'string' ? top.node.properties.technology : undefined,
            merged,
          );
        }
        continue;
      }
      if (firstLower === 'url' && tokens[1]) {
        top.node.properties = { ...(top.node.properties ?? {}), url: substConstants(unquote(tokens[1])) };
        continue;
      }
      if (firstLower === 'instances' && tokens[1]) {
        top.node.properties = { ...(top.node.properties ?? {}), instances: unquote(tokens[1]) };
        continue;
      }
      if (firstLower === 'properties' && opensBlock) {
        const propsObj: Record<string, string> = {};
        top.node.properties = { ...(top.node.properties ?? {}), customProperties: propsObj };
        blockStack.push({ kind: 'properties', target: propsObj });
        continue;
      }
      if (firstLower === 'healthcheck') {
        if (opensBlock) blockStack.push({ kind: 'skip', reason: 'healthCheck' });
        continue;
      }
    }

    if (top?.kind === 'relationship') {
      if (firstLower === 'properties' && opensBlock) {
        blockStack.push({ kind: 'properties', target: top.rel.properties });
        continue;
      }
      if ((firstLower === 'tags' || firstLower === 'tag') && tokens.length >= 2) {
        const added = tokens
          .slice(1)
          .flatMap((t) => substConstants(unquote(t)).split(','))
          .map((t) => t.trim())
          .filter(Boolean);
        top.rel.tags = [...(top.rel.tags ?? []), ...added];
        continue;
      }
      if (firstLower === 'technology' && tokens[1]) {
        top.rel.technology = substConstants(unquote(tokens[1]));
        continue;
      }
      if (firstLower === 'description' && tokens[1]) {
        top.rel.label = substConstants(unquote(tokens[1]));
        continue;
      }
      if (opensBlock) blockStack.push({ kind: 'skip', reason: 'rel-subblock' });
      continue;
    }

    // `properties { ... }` directly inside `model` or `workspace`
    if (firstLower === 'properties' && opensBlock) {
      blockStack.push({ kind: 'properties', target: {} });
      continue;
    }

    // Check optional `id = ...` assignment prefix
    let assignedId: string | undefined;
    let bodyTokens = tokens;
    if (tokens.length >= 3 && tokens[1] === '=') {
      assignedId = tokens[0];
      bodyTokens = tokens.slice(2);
    }

    // Structurizr no-relationship suppression operator: `a -/> b [{ ... }]`
    const noRelIdx = bodyTokens.indexOf('-/>');
    if (noRelIdx !== -1) {
      report('info', 'structurizr.no-relationship.ignored', `Implied-relationship suppression "${stmt.raw}" has no GraphIR edge`, stmt.line, stmt.raw);
      if (opensBlock) blockStack.push({ kind: 'skip', reason: 'no-relationship' });
      continue;
    }

    // Relationship statement: `src -> dst ["desc"] ["tech"] ["tags"] [{]` OR `-> dst ...` / `src -> this` inside element
    const arrowIdx = bodyTokens.indexOf('->');
    if (arrowIdx !== -1 && arrowIdx + 1 < bodyTokens.length) {
      let sourceRef: string | undefined;
      if (arrowIdx === 0) {
        const owner = currentParentNode();
        sourceRef = owner?.id;
      } else if (arrowIdx === 1) {
        const rawSrc = bodyTokens[0];
        if (rawSrc.toLowerCase() === 'this') {
          sourceRef = currentParentNode()?.id;
        } else {
          sourceRef = rawSrc;
        }
      }
      if (sourceRef) {
        const rawTarget = bodyTokens[arrowIdx + 1];
        const targetRef = rawTarget.toLowerCase() === 'this' ? (currentParentNode()?.id ?? rawTarget) : rawTarget;
        const desc = bodyTokens[arrowIdx + 2] ? substConstants(unquote(bodyTokens[arrowIdx + 2])) : undefined;
        const tech = bodyTokens[arrowIdx + 3] ? substConstants(unquote(bodyTokens[arrowIdx + 3])) : undefined;
        const tagsRaw = bodyTokens[arrowIdx + 4] ? substConstants(unquote(bodyTokens[arrowIdx + 4])) : undefined;
        const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : undefined;
        const rel: PendingRel = {
          sourceRef,
          targetRef,
          scopePath: currentScopePath(),
          ...(desc ? { label: desc } : {}),
          ...(tech ? { technology: tech } : {}),
          ...(tags && tags.length > 0 ? { tags } : {}),
          properties: {},
          line: stmt.line,
        };
        pendingRels.push(rel);
        if (opensBlock) blockStack.push({ kind: 'relationship', rel });
        continue;
      }
    }

    const kw = bodyTokens[0]?.toLowerCase() ?? '';
    const args = bodyTokens.slice(1).map((t) => substConstants(unquote(t)));

    // Deployment instances: `softwareSystemInstance <id>`, `containerInstance <id>`, `instanceOf <id>`
    if (INSTANCE_KEYWORDS.has(kw) && args.length >= 1) {
      const targetRef = args[0];
      const baseId = assignedId ?? `${targetRef.replace(/\./g, '_')}_instance`;
      const nodeId = nodeIds.reserve(baseId) ? baseId : nodeIds.allocateFromLabel(baseId);
      const node: GraphNode = {
        id: nodeId,
        type: 'service',
        label: targetRef,
        properties: {
          structurizrKind: kw,
          instanceOf: targetRef,
        },
      };
      attachChild(node);
      registerElement(node, assignedId, kw);
      pendingInstances.push({ node, targetRef, scopePath: currentScopePath(), line: stmt.line });
      if (opensBlock) {
        blockStack.push({ kind: 'element', node, scopeName: assignedId, elementKind: kw });
      }
      continue;
    }

    // Model elements (`person`, `softwareSystem`, `container`, `component`, `group`, `deploymentNode`, etc.)
    if (MODEL_ELEMENT_KEYWORDS.has(kw)) {
      const label = args[0] || assignedId || kw;
      let description: string | undefined;
      let technology: string | undefined;
      let tagsRaw: string | undefined;

      if (kw === 'container' || kw === 'component' || kw === 'deploymentnode' || kw === 'infrastructurenode') {
        description = args[1] || undefined;
        technology = args[2] || undefined;
        tagsRaw = args[3] || undefined;
      } else if (kw === 'element') {
        // element <name> [metadata] [description] [tags]
        technology = args[1] || undefined;
        description = args[2] || undefined;
        tagsRaw = args[3] || undefined;
      } else {
        // person / softwareSystem / group / enterprise / deploymentEnvironment
        description = args[1] || undefined;
        tagsRaw = args[2] || undefined;
      }

      const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];
      const type = inferNodeType(kw, label, technology, tags);

      const preferredId =
        assignedId && identifiersMode === 'hierarchical' && currentScopePath().length > 0
          ? [...currentScopePath(), assignedId].join('_')
          : assignedId;
      const nodeId =
        preferredId && nodeIds.reserve(preferredId)
          ? preferredId
          : nodeIds.allocateFromLabel(preferredId ?? label);

      const props: Record<string, unknown> = { structurizrKind: kw };
      if (technology) props.technology = technology;
      if (tags.length > 0) props.tags = tags;

      const node: GraphNode = {
        id: nodeId,
        type,
        label,
        ...(description ? { description } : {}),
        ...(type === 'group' ? { children: [] } : {}),
        properties: props,
      };

      attachChild(node);
      registerElement(node, assignedId, kw);

      if (opensBlock) {
        blockStack.push({ kind: 'element', node, scopeName: assignedId, elementKind: kw });
      } else if (inlineEmptyBlock) {
        // Already closed inline
      }
      continue;
    }

    // Fallback for unrecognized block or statement
    if (opensBlock) {
      blockStack.push({ kind: 'skip', reason: first });
    }
    report('warning', 'structurizr.statement.unparsed', `Unrecognized Structurizr statement: ${stmt.raw}`, stmt.line, stmt.raw);
  }

  // Resolve deployment instance labels/types against target elements
  for (const inst of pendingInstances) {
    const target = resolveRef(inst.targetRef, inst.scopePath);
    if (target) {
      inst.node.label = target.node.label;
      if (target.node.description && !inst.node.description) {
        inst.node.description = target.node.description;
      }
      if (target.node.type !== 'group') {
        inst.node.type = target.node.type;
      }
      inst.node.properties = {
        ...(inst.node.properties ?? {}),
        instanceOf: target.node.id,
      };
    }
  }

  // Resolve deferred relationships; avoid duplicating model edges already defined when dynamic views re-list them
  const modelRelPairs = new Set<string>();
  const resolvedDynamicOnly: PendingRel[] = [];

  const emitResolvedEdge = (rel: PendingRel) => {
    const src = resolveRef(rel.sourceRef, rel.scopePath);
    const dst = resolveRef(rel.targetRef, rel.scopePath);
    if (!src || !dst) {
      report(
        'warning',
        'structurizr.relationship.unresolved',
        `Unresolved relationship endpoint in "${rel.sourceRef} -> ${rel.targetRef}"`,
        rel.line,
      );
      return;
    }
    const label = rel.stepOrder
      ? (rel.label ? `${rel.stepOrder}. ${rel.label}` : `${rel.stepOrder}.`)
      : rel.label;
    const isAsync =
      rel.properties['c4hero.interactionStyle']?.toLowerCase() === 'asynchronous' ||
      rel.tags?.some((t) => t.toLowerCase() === 'asynchronous');

    const props: Record<string, unknown> = {};
    if (rel.technology) props.technology = rel.technology;
    if (rel.tags && rel.tags.length > 0) props.tags = rel.tags;
    if (Object.keys(rel.properties).length > 0) props.customProperties = rel.properties;
    if (rel.stepOrder) props.stepOrder = rel.stepOrder;

    const edge: GraphEdge = {
      id: allocateEdgeId(src.node.id, dst.node.id, edgeIds),
      source: src.node.id,
      target: dst.node.id,
      type: isAsync ? 'async' : 'sync',
      ...(label ? { label } : {}),
      ...(isAsync ? { style: { lineStyle: 'dashed' } } : {}),
      ...(Object.keys(props).length > 0 ? { properties: props } : {}),
    };
    edges.push(edge);
    modelRelPairs.add(`${src.node.id}->${dst.node.id}`);
  };

  for (const rel of pendingRels) {
    if (rel.fromDynamicView) {
      resolvedDynamicOnly.push(rel);
    } else {
      emitResolvedEdge(rel);
    }
  }

  // Add dynamic-view edges only if they introduce a new edge or explicit step numbering when model had none
  for (const rel of resolvedDynamicOnly) {
    const src = resolveRef(rel.sourceRef, rel.scopePath);
    const dst = resolveRef(rel.targetRef, rel.scopePath);
    if (src && dst && !modelRelPairs.has(`${src.node.id}->${dst.node.id}`)) {
      emitResolvedEdge(rel);
    }
  }

  if (!sawWorkspace && nodes.length === 0) {
    report('error', 'structurizr.workspace.missing', 'Input does not contain a Structurizr DSL workspace or model elements', 1);
  }

  const customMeta: Record<string, unknown> = {
    sourceDialect: 'structurizr-dsl',
    identifiersMode,
  };
  if (workspaceDescription) customMeta.description = workspaceDescription;
  if (views.length > 0) customMeta.views = views;

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'structurizr-workspace',
    ...(graphName ?? options.graphName ? { name: graphName ?? options.graphName } : {}),
    nodes,
    edges,
    ...(Object.keys(layoutOptions).length > 0 ? { layoutOptions } : {}),
    metadata: {
      notation: 'architecture',
      custom: customMeta,
    },
  };

  return finishParse(diagnostics, graph);
}
