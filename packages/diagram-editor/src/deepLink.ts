import { resolveExample, type ExampleCatalog, type ExampleCatalogEntry } from './exampleCatalog.mjs';

export type MermaidPasteSampleId = 'flowchart' | 'sequence' | 'erd' | 'state';

export const MERMAID_PASTE_SAMPLES: Readonly<Record<MermaidPasteSampleId, string>> = Object.freeze({
  flowchart: [
    'flowchart LR',
    '  start([Start]) --> check{Valid?}',
    '  check -->|Yes| save[Save order]',
    '  check -.->|No| stop([End])',
    '  save --> stop',
    '',
  ].join('\n'),
  sequence: [
    'sequenceDiagram',
    '  actor User',
    '  participant API',
    '  User->>API: POST /orders',
    '  API-->>User: 201 Created',
    '',
  ].join('\n'),
  erd: [
    'erDiagram',
    '  CUSTOMER {',
    '    uuid id PK',
    '    varchar(255) email UK',
    '  }',
    '  ORDER {',
    '    uuid id PK',
    '    uuid customer_id FK',
    '  }',
    '  CUSTOMER ||--o{ ORDER : places',
    '',
  ].join('\n'),
  state: [
    'stateDiagram-v2',
    '  [*] --> Pending',
    '  Pending --> Paid : capture',
    '  Paid --> [*]',
    '',
  ].join('\n'),
});

const SAMPLE_IDS = new Set<string>(Object.keys(MERMAID_PASTE_SAMPLES));
const DISALLOWED_PAYLOAD_KEYS = new Set(['dsl', 'code', 'source', 'graph']);
const HASH_PAYLOAD_PATTERN = /(?:^#|[?&#])(?:dsl|code|source|graph)=/i;

export type StartupDeepLink =
  | { readonly kind: 'none' }
  | { readonly kind: 'example'; readonly entry: ExampleCatalogEntry }
  | {
      readonly kind: 'mermaid-paste';
      readonly sampleId: MermaidPasteSampleId | null;
      readonly source: string;
    }
  | { readonly kind: 'error'; readonly message: string };

const fail = (message: string): StartupDeepLink => ({
  kind: 'error',
  message: `${message} Your current work is unchanged.`,
});

/**
 * Pure OWASP allowlist validator for editor deep-link query strings.
 * Rejects arbitrary inline payloads, conflicting parameters, unknown/retired IDs,
 * and mismatched catalog versions while preserving existing dev flags.
 */
export function parseStartupDeepLink(
  search: string,
  manifest: ExampleCatalog,
  hash = '',
): StartupDeepLink {
  if (hash && HASH_PAYLOAD_PATTERN.test(hash)) {
    return fail('Inline diagram payloads in URLs are not supported.');
  }

  const query = new URLSearchParams(search);
  for (const key of query.keys()) {
    if (DISALLOWED_PAYLOAD_KEYS.has(key.toLowerCase())) {
      return fail('Inline diagram payloads in URLs are not supported.');
    }
  }

  const hasExampleParam = query.has('example') || query.has('catalog');
  const hasEntryParam = query.has('entry') || query.has('sample');

  if (hasExampleParam && hasEntryParam) {
    return fail('Conflicting deep-link parameters cannot be combined.');
  }

  if (!hasExampleParam && !hasEntryParam) {
    return { kind: 'none' };
  }

  for (const key of ['example', 'catalog', 'entry', 'sample']) {
    if (query.getAll(key).length > 1) {
      return fail('Duplicate deep-link parameters are not supported.');
    }
  }

  if (hasEntryParam) {
    const entry = query.get('entry');
    if (entry !== 'mermaid-paste') {
      return fail(
        entry === null
          ? 'A sample parameter requires entry=mermaid-paste.'
          : 'The requested workspace entry is unavailable.',
      );
    }
    if (!query.has('sample')) {
      return { kind: 'mermaid-paste', sampleId: null, source: '' };
    }
    const sample = query.get('sample') ?? '';
    if (!SAMPLE_IDS.has(sample)) {
      return fail('The requested Mermaid starter sample is unavailable.');
    }
    const sampleId = sample as MermaidPasteSampleId;
    return {
      kind: 'mermaid-paste',
      sampleId,
      source: MERMAID_PASTE_SAMPLES[sampleId],
    };
  }

  try {
    const entry = resolveExample(manifest, query.get('catalog'), query.get('example'));
    return { kind: 'example', entry };
  } catch (error) {
    return {
      kind: 'error',
      message: `${error instanceof Error ? error.message : 'Invalid example link.'} Your current work is unchanged.`,
    };
  }
}
