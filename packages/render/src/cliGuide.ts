/**
 * `coral guide` CLI helper.
 *
 * Strictly CLI-only — NEVER re-exported from `packages/render/src/index.ts` so
 * `@coral-viz/browser` receives zero additional bytes. All vocabulary metadata
 * is derived directly from `notationRegistry.getVocabulary()` and `getNotation()`.
 */
import { editionAdmits0214, formatDidYouMeanHint } from '@coral-viz/language';
import { getAllNotations, getNotation, notationRegistry } from './index.js';

export const GUIDE_DEFAULT_EDITION = '0.2.24' as const;

export const GUIDE_VALID_EDITIONS = ['0.2.8', '0.2.9', '0.2.14', '0.2.17', '0.2.21', '0.2.24'] as const;
export type GuideEdition = (typeof GUIDE_VALID_EDITIONS)[number];

export interface NotationListEntry {
  readonly id: string;
  readonly name: string;
  readonly defaultEdition: GuideEdition;
  readonly description: string;
}

export interface NotationGuideData {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly edition: string;
  readonly nodeTypes: readonly string[];
  readonly containerTypes: readonly string[];
  readonly relations: readonly string[];
  readonly symbols: readonly string[];
  readonly symbolVariants: Readonly<Record<string, readonly string[]>>;
  readonly snippet?: string;
  readonly availabilityNote?: string;
}

const GUIDE_SNIPPETS: Readonly<Record<string, string>> = Object.freeze({
  block: [
    '@diagram block',
    '@coralVersion "0.2.21"',
    'producer block as "Producer"',
    'consumer block as "Consumer"',
    'producer -> consumer [flow]',
    '',
  ].join('\n'),
  flowchart: [
    '@diagram flowchart',
    '@coralVersion "0.2.21"',
    'start terminal [variant: "start"] as "Start"',
    'work process as "Process"',
    'done terminal [variant: "end"] as "Done"',
    'start -> work',
    'work -> done',
    '',
  ].join('\n'),
  bpmn: [
    '@diagram bpmn',
    '@coralVersion "0.2.21"',
    'start startEvent as "Start"',
    'review task [variant: "user"] as "Review"',
    'done endEvent as "Done"',
    'start -> review',
    'review -> done',
    '',
  ].join('\n'),
  erd: [
    '@diagram erd',
    '@coralVersion "0.2.21"',
    'customers entity as "Customers" {',
    '  columns {',
    '    id uuid [pk]',
    '    email varchar(255) [uk, not null]',
    '  }',
    '}',
    'orders entity as "Orders" {',
    '  columns {',
    '    id uuid [pk]',
    '    customer_id uuid [fk, not null]',
    '  }',
    '}',
    'customers ||--o{ orders as "places"',
    '',
  ].join('\n'),
  code: [
    '@diagram code',
    '@coralVersion "0.2.21"',
    'mod module as "renderer.ts"',
    'fn function as "render"',
    'mod -> fn [contains]',
    '',
  ].join('\n'),
  architecture: [
    '@diagram architecture',
    '@coralVersion "0.2.21"',
    'client person as "Client"',
    'api service [technology: "Go"] as "API"',
    'db database [technology: "Postgres"] as "Database"',
    'client -> api [sync] as "requests"',
    'api -> db [reads] as "queries"',
    '',
  ].join('\n'),
  infrastructure: [
    '@diagram infrastructure',
    '@coralVersion "0.2.21"',
    'users users as "Users"',
    'vpc vpc [provider: "aws", technology: "VPC"] as "Production" {',
    '  api container [provider: "aws", technology: "ECS"] as "API"',
    '  db database [provider: "aws", technology: "RDS"] as "DB"',
    '}',
    'users -> vpc.api [sync] as "HTTPS"',
    'vpc.api -> vpc.db [data] as "SQL"',
    '',
  ].join('\n'),
  aiml: [
    '@diagram aiml',
    '@coralVersion "0.2.21"',
    'docs dataset as "Documents"',
    'embed embedding as "Embeddings"',
    'llm llm as "LLM"',
    'docs -> embed [dataFlow]',
    'embed -> llm [inference]',
    '',
  ].join('\n'),
  'data-engineering': [
    '@diagram data-engineering',
    '@coralVersion "0.2.21"',
    'src source as "Events"',
    'etl transform as "Transform"',
    'wh warehouse as "Warehouse"',
    'src -> etl [batchFlow]',
    'etl -> wh [batchFlow]',
    '',
  ].join('\n'),
  sketch: [
    '@diagram sketch',
    '@coralVersion "0.2.21"',
    'idea cloud as "Idea"',
    'check decision as "Ready?"',
    'ship step as "Ship"',
    'idea -> check [flow]',
    'check -> ship [flow] as "Yes"',
    '',
  ].join('\n'),
  'uml-class': [
    '@diagram uml-class',
    '@coralVersion "0.2.21"',
    'order class as "Order" {',
    '  attributes {',
    '    id = private attribute id: UUID',
    '  }',
    '}',
    'repo interface as "Repository" {',
    '  operations {',
    '    save = public operation save(order: Order): Void',
    '  }',
    '}',
    'order -- repo [dependency]',
    '',
  ].join('\n'),
  'uml-sequence': [
    '@diagram uml-sequence',
    '@coralVersion "0.2.21"',
    'user actor as "User"',
    'api participant as "API"',
    'req = user -#> api [sync] as "POST /orders"',
    'res = api -.-> user [return] as "201 Created"',
    '',
  ].join('\n'),
  'uml-state': [
    '@diagram uml-state',
    '@coralVersion "0.2.21"',
    's initial',
    'pending state as "Pending"',
    'paid state as "Paid"',
    'done final',
    's -> pending',
    'pending -> paid as "capture"',
    'paid -> done',
    '',
  ].join('\n'),
});

/** Edition 0.2.8/0.2.9 starter overrides where 0.2.14+ syntax/type-words are not admitted. */
const GUIDE_SNIPPETS_LEGACY_028: Readonly<Record<string, string>> = Object.freeze({
  architecture: [
    '@diagram architecture',
    '@coralVersion "0.2.8"',
    'client actor as "Client"',
    'api service as "API"',
    'db database as "Database"',
    'client -> api [sync] as "requests"',
    'api -> db [data] as "queries"',
    '',
  ].join('\n'),
  code: [
    '@diagram code',
    '@coralVersion "0.2.8"',
    'mod module [symbol: "code-module"] as "renderer.ts"',
    'fn function [symbol: "code-function"] as "render"',
    'mod -> fn [contains]',
    '',
  ].join('\n'),
  aiml: [
    '@diagram aiml',
    '@coralVersion "0.2.8"',
    'docs dataset [symbol: "aiml-dataset"] as "Documents"',
    'model model [symbol: "aiml-model"] as "Model"',
    'docs -> model [training]',
    '',
  ].join('\n'),
  'data-engineering': [
    '@diagram data-engineering',
    '@coralVersion "0.2.8"',
    'src source [symbol: "data-source"] as "Events"',
    'etl transform [symbol: "data-transform"] as "Transform"',
    'src -> etl [batchFlow]',
    '',
  ].join('\n'),
  sketch: [
    '@diagram sketch',
    '@coralVersion "0.2.8"',
    'idea cloud [symbol: "sketch-cloud"] as "Idea"',
    'ship step [symbol: "sketch-step"] as "Ship"',
    'idea -> ship [flow]',
    '',
  ].join('\n'),
});

const NOTATIONS_REQUIRING_0214 = new Set(['erd', 'infrastructure']);

function resolveGuideSnippet(
  notationId: string,
  effectiveEdition: string,
): { snippet?: string; availabilityNote?: string } {
  const admits0214 = editionAdmits0214(effectiveEdition);
  if (!admits0214 && NOTATIONS_REQUIRING_0214.has(notationId)) {
    return {
      availabilityNote: `Notation "${notationId}" requires @coralVersion "0.2.14" or later (not enabled in edition ${effectiveEdition}).`,
    };
  }
  const template = !admits0214 && GUIDE_SNIPPETS_LEGACY_028[notationId]
    ? GUIDE_SNIPPETS_LEGACY_028[notationId]!
    : GUIDE_SNIPPETS[notationId] ?? `@diagram ${notationId}\n@coralVersion "${effectiveEdition}"\n`;
  return {
    snippet: template.replace(/@coralVersion "[^"]+"/, `@coralVersion "${effectiveEdition}"`),
  };
}

export function isValidGuideEdition(value: string): value is GuideEdition {
  return (GUIDE_VALID_EDITIONS as readonly string[]).includes(value);
}

export function buildNotationList(): readonly NotationListEntry[] {
  return getAllNotations().map((notation) => ({
    id: notation.id,
    name: notation.name,
    defaultEdition: GUIDE_DEFAULT_EDITION,
    description: notation.description ?? '',
  }));
}

export function buildNotationGuide(
  notationId: string,
  edition: string = GUIDE_DEFAULT_EDITION,
): NotationGuideData | undefined {
  const notation = getNotation(notationId);
  const vocab = notationRegistry.getVocabulary(notationId, edition);
  if (!notation || !vocab) return undefined;
  const effectiveEdition = edition === '0.2.24' ? '0.2.24' : vocab.edition;
  const { snippet, availabilityNote } = resolveGuideSnippet(notation.id, effectiveEdition);
  return {
    id: notation.id,
    name: notation.name,
    description: notation.description ?? '',
    edition: effectiveEdition,
    nodeTypes: vocab.nodeTypes,
    containerTypes: vocab.containerTypes,
    relations: vocab.relations,
    symbols: vocab.symbols,
    symbolVariants: vocab.symbolVariants,
    ...(snippet !== undefined ? { snippet } : {}),
    ...(availabilityNote !== undefined ? { availabilityNote } : {}),
  };
}

export function formatUnknownNotationMessage(input: string): string {
  const ids = getAllNotations().map((n) => n.id);
  const hint = formatDidYouMeanHint(input, ids, {
    kind: 'generic',
    quote: 'double',
    listValidThreshold: ids.length + 1,
  });
  return hint
    ? `Unknown notation "${input}". ${hint}`
    : `Unknown notation "${input}". Run "coral guide --list" to see available notations.`;
}

export function formatNotationListText(entries: readonly NotationListEntry[]): string {
  const idWidth = Math.max(...entries.map((e) => e.id.length), 8);
  const nameWidth = Math.max(...entries.map((e) => e.name.length), 8);
  const lines = [
    `Coral notations (${entries.length}) — default edition ${GUIDE_DEFAULT_EDITION}:`,
    '',
    ...entries.map(
      (entry) =>
        `  ${entry.id.padEnd(idWidth)}  ${entry.name.padEnd(nameWidth)}  ${entry.description}`,
    ),
    '',
    'Run `coral guide <notation>` for node types, containers, relations, symbols, and a runnable starter.',
    '',
  ];
  return lines.join('\n');
}

function formatListOrNone(items: readonly string[]): string {
  return items.length > 0 ? items.join(', ') : '(none)';
}

export function formatNotationGuideText(guide: NotationGuideData): string {
  const variantEntries = Object.entries(guide.symbolVariants);
  const lines: string[] = [
    `${guide.name} (${guide.id}) — edition ${guide.edition}`,
    guide.description,
    '',
    `Node types (${guide.nodeTypes.length}): ${formatListOrNone(guide.nodeTypes)}`,
    `Container types (${guide.containerTypes.length}): ${formatListOrNone(guide.containerTypes)}`,
    `Relations (${guide.relations.length}): ${formatListOrNone(guide.relations)}`,
    `Symbols (${guide.symbols.length}): ${formatListOrNone(guide.symbols)}`,
  ];

  if (variantEntries.length > 0) {
    lines.push('Symbol variants:');
    for (const [symbolId, variants] of variantEntries) {
      lines.push(`  ${symbolId}: ${variants.join(', ')}`);
    }
  }

  if (guide.snippet !== undefined) {
    lines.push(
      '',
      'Starter snippet:',
      ...guide.snippet.trimEnd().split('\n').map((line) => `  ${line}`),
      '',
      `Render SVG:  coral render -f svg -s anemone diagram.coral`,
      `Render text: coral render -f txt diagram.coral`,
      '',
    );
  } else {
    lines.push(
      '',
      `Starter snippet: unavailable in edition ${guide.edition}.`,
      guide.availabilityNote ?? `Use @coralVersion "${GUIDE_DEFAULT_EDITION}" or later.`,
      '',
    );
  }
  return lines.join('\n');
}
