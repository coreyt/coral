import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  MERMAID_LOSS_CATEGORY_BY_CODE,
  classifyTranspileLossCategory,
  recomputeTranspileLossSummary,
  transpileMermaidToCoral,
  type MermaidTranspileOptions,
  type TranspileLossCategory,
} from '../src/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const LANGUAGE_MERMAID_DIR = resolve(HERE, '../src/transpile/mermaid');
const MERMAID_C4_FILE = resolve(HERE, '../src/formats/mermaidC4.ts');
const MERMAID_SEMANTIC_FILE = resolve(HERE, '../src/formats/mermaidSemantic.ts');
const RENDER_VERIFY_FILE = resolve(HERE, '../../render/src/transpileMermaid0214.ts');

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTsFiles(full));
    else if (full.endsWith('.ts')) out.push(full);
  }
  return out;
}

function collectAllEmittedDiagnosticCodes(): string[] {
  const files = [...walkTsFiles(LANGUAGE_MERMAID_DIR), MERMAID_C4_FILE, RENDER_VERIFY_FILE];
  const found = new Set<string>();
  const codePropRe = /\bcode\s*:\s*(['"])((?:mermaid|coral)\.[a-z0-9.-]+)\1/g;
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    let match: RegExpExecArray | null;
    while ((match = codePropRe.exec(text)) !== null) {
      found.add(match[2]!);
    }
  }
  // Include codes emitted by lowerMermaidArchitectureToCoralIr in mermaidSemantic.ts
  const archText = readFileSync(MERMAID_SEMANTIC_FILE, 'utf8');
  const lowerIdx = archText.indexOf('export function lowerMermaidArchitectureToCoralIr');
  if (lowerIdx >= 0) {
    let match: RegExpExecArray | null;
    const slice = archText.slice(lowerIdx, archText.indexOf('export function parseMermaidBlockSemantic', lowerIdx));
    while ((match = codePropRe.exec(slice)) !== null) {
      found.add(match[2]!);
    }
  }
  return [...found].sort();
}

describe('Workstream C: Authoritative 94-code Mermaid loss categorization (90 base + 4 IMP-11/IMP-13 architecture/C4 codes)', () => {
  it('explicitly classifies all 94 emitted Mermaid and verifier diagnostic codes into 61 semantic, 7 layout, 26 cosmetic', () => {
    const emittedCodes = collectAllEmittedDiagnosticCodes();
    expect(emittedCodes).toHaveLength(94);
    expect(emittedCodes).toContain('mermaid.input.nesting-exceeded');
    expect(emittedCodes).toContain('mermaid.input.nesting.exceeded');

    const mappedKeys = Object.keys(MERMAID_LOSS_CATEGORY_BY_CODE).sort();
    expect(mappedKeys).toEqual(emittedCodes);

    const counts: Record<TranspileLossCategory, number> = {
      semantic: 0,
      layout: 0,
      cosmetic: 0,
    };
    for (const code of emittedCodes) {
      const category = MERMAID_LOSS_CATEGORY_BY_CODE[code];
      expect(['semantic', 'layout', 'cosmetic']).toContain(category);
      expect(classifyTranspileLossCategory(code)).toBe(category);
      counts[category] += 1;
    }

    expect(counts).toEqual({
      semantic: 61,
      layout: 7,
      cosmetic: 26,
    });
  });

  it('preserves lossy === (errorCount > 0 || warningCount > 0) and totals in recomputeTranspileLossSummary', () => {
    const summary = recomputeTranspileLossSummary([
      { severity: 'info', code: 'mermaid.id.normalized', message: 'Normalized ID' },
      { severity: 'info', code: 'mermaid.sequence.note-side.degraded', message: 'Note side' },
      { severity: 'info', code: 'coral.uml-state.visual-unavailable', message: '0.2.8 state' },
    ]);
    expect(summary).toEqual({
      lossy: false,
      errorCount: 0,
      warningCount: 0,
      infoCount: 3,
      semanticCount: 1,
      layoutCount: 1,
      cosmeticCount: 1,
      byCode: {
        'mermaid.id.normalized': 1,
        'mermaid.sequence.note-side.degraded': 1,
        'coral.uml-state.visual-unavailable': 1,
      },
    });
  });
});

interface CorpusFixture {
  id: string;
  family: 'flowchart' | 'sequence' | 'class' | 'er' | 'state';
  source: string;
  options?: MermaidTranspileOptions;
  expectOk: boolean;
  expectLossy: boolean;
  expectCategories: {
    semantic?: 'zero' | 'positive';
    layout?: 'zero' | 'positive';
    cosmetic?: 'zero' | 'positive';
  };
}

const CORPUS_FIXTURES_0220: readonly CorpusFixture[] = [
  // ---- Flowchart (12) ----
  {
    id: 'flow-01-clean-basic',
    family: 'flowchart',
    source: 'flowchart LR\n  A[Start] --> B[End]',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'flow-02-clean-subgraph',
    family: 'flowchart',
    source: [
      'flowchart LR',
      '  start([Start]) --> check{Valid?}',
      '  subgraph backend [Backend]',
      '    api[API] --> sub[[Auth]]',
      '  end',
      '  check -->|Yes| api',
      '  check -.->|No| done([Done])',
      '  sub --> done',
    ].join('\n'),
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'flow-03-clean-block-cylinder',
    family: 'flowchart',
    source: 'flowchart TD\n  api[Orders API] --> db[(Orders DB)]',
    options: { flowchartTarget: 'block' },
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'flow-04-clean-architecture-cylinder',
    family: 'flowchart',
    source: 'flowchart TD\n  api[Orders API] --> db[(Orders DB)]',
    options: { flowchartTarget: 'architecture' },
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'flow-05-info-cosmetic-id-and-accessibility',
    family: 'flowchart',
    source: 'flowchart LR\n  accTitle: Pipeline\n  api-gw[API Gateway] --> pay_svc[Payments]',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'flow-06-info-cosmetic-tab-and-shape-norm',
    family: 'flowchart',
    source: 'flowchart LR\n  A["Step\t1"] --> B[\\Input\\]',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'flow-07-info-layout-edge-length-clamped',
    family: 'flowchart',
    source: 'flowchart LR\n  A --------> B',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'positive', cosmetic: 'zero' },
  },
  {
    id: 'flow-08-layout-lossy-subgraph-direction',
    family: 'flowchart',
    source: 'flowchart LR\n  subgraph sg\n    direction TB\n    A --> B\n  end',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'positive', cosmetic: 'zero' },
  },
  {
    id: 'flow-09-cosmetic-lossy-cylinder-shape',
    family: 'flowchart',
    source: 'flowchart TD\n  api[API] --> db[(DB)]',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'flow-10-cosmetic-lossy-css-and-edge-weight',
    family: 'flowchart',
    source: 'flowchart LR\n  A ==> B\n  classDef hot fill:oklch(0.7 0.2 30),opacity:0.5\n  class A hot',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'flow-11-semantic-lossy-click-invisible-cross',
    family: 'flowchart',
    source: 'flowchart LR\n  A ~~~ B\n  B --x C\n  click A "https://example.com"',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'flow-12-semantic-error-unclosed-subgraph',
    family: 'flowchart',
    source: 'flowchart TD\n  subgraph sg\n    A --> B',
    expectOk: false,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },

  // ---- Sequence (12) ----
  {
    id: 'seq-01-clean-basic',
    family: 'sequence',
    source: 'sequenceDiagram\n  Alice->>Bob: Hi\n  Bob-->>Alice: Hello',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'seq-02-clean-box-alt-activation',
    family: 'sequence',
    source: [
      'sequenceDiagram',
      '  actor U as User',
      '  box Core',
      '    participant A as API',
      '  end',
      '  U->>+A: Call',
      '  alt ok',
      '    A-->>U: 200',
      '  else err',
      '    A-->>U: 500',
      '  end',
      '  A-->>-U: Done',
    ].join('\n'),
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'seq-03-info-cosmetic-arrow-box-rect',
    family: 'sequence',
    source: [
      'sequenceDiagram',
      '  box rgb(240,240,240) Backend',
      '    participant A',
      '  end',
      '  rect rgb(220,230,255)',
      '    A--)B: Async',
      '  end',
    ].join('\n'),
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'seq-04-info-cosmetic-create-arrow',
    family: 'sequence',
    source: 'sequenceDiagram\n  participant A\n  create participant W\n  A->>W: spawn',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'seq-05-info-layout-note-side',
    family: 'sequence',
    source: 'sequenceDiagram\n  A->>B: Ping\n  Note right of B: Check',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'positive', cosmetic: 'zero' },
  },
  {
    id: 'seq-06-info-semantic-empty-act-single-alt',
    family: 'sequence',
    source: [
      'sequenceDiagram',
      '  A->>B: start',
      '  activate A',
      '  deactivate A',
      '  alt only',
      '    A->>B: go',
      '  end',
    ].join('\n'),
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'seq-07-cosmetic-lossy-autonumber-wrap-metadata',
    family: 'sequence',
    source: [
      'sequenceDiagram',
      '  autonumber',
      '  A->>B: wrap: Long message',
      '  links A: {"Docs": "https://example.com"}',
    ].join('\n'),
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'seq-08-semantic-lossy-arrows',
    family: 'sequence',
    source: 'sequenceDiagram\n  A->B: arrowless\n  A-xB: cross\n  A<<->>B: bidir',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'seq-09-semantic-lossy-interleaved-activation',
    family: 'sequence',
    source: [
      'sequenceDiagram',
      '  participant A',
      '  participant B',
      '  A->>B: one',
      '  activate A',
      '  A->>B: two',
      '  activate B',
      '  B-->>A: three',
      '  deactivate A',
      '  B-->>A: four',
      '  deactivate B',
    ].join('\n'),
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'seq-10-semantic-lossy-critical-par',
    family: 'sequence',
    source: [
      'sequenceDiagram',
      '  critical Lock',
      '    A->>B: acquire',
      '  option Timeout',
      '    A->>B: abort',
      '  end',
      '  par Single',
      '    A->>B: work',
      '  end',
    ].join('\n'),
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'seq-11-semantic-lossy-participant-type-guard',
    family: 'sequence',
    source: [
      'sequenceDiagram',
      '  participant svc@{ type: "boundary" }',
      '  opt',
      '    svc->>B: call',
      '  end',
    ].join('\n'),
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'seq-12-semantic-error-unclosed-block',
    family: 'sequence',
    source: 'sequenceDiagram\n  alt yes\n    A->>B: ok',
    expectOk: false,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },

  // ---- Class (12) ----
  {
    id: 'class-01-clean-basic',
    family: 'class',
    source: 'classDiagram\n  class Animal {\n    +String name\n    +speak() void\n  }\n  Animal <|-- Dog',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-02-clean-namespace',
    family: 'class',
    source: 'classDiagram\n  namespace Core {\n    class Repo\n  }\n  class Service\n  Service *-- Repo',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-03-info-cosmetic-id-norm',
    family: 'class',
    source: 'classDiagram\n  class order-item {\n    +String sku\n  }',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'class-04-info-semantic-lollipop-visibility',
    family: 'class',
    source: 'classDiagram\n  class Service {\n    String name\n  }\n  Service ()-- IService',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-05-info-semantic-custom-stereotype',
    family: 'class',
    source: 'classDiagram\n  class Payment {\n    <<Entity>>\n    +String id\n  }',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-06-cosmetic-lossy-style-markdown',
    family: 'class',
    source: 'classDiagram\n  class A["`**Bold**`"]\n  style A fill:oklch(0.6 0.2 20),rx:4',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'class-07-cosmetic-lossy-frontmatter',
    family: 'class',
    source: '---\ntitle: Domain\nconfig:\n  theme: dark\n---\nclassDiagram\n  class A',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'class-08-semantic-lossy-enum-abstract',
    family: 'class',
    source: [
      'classDiagram',
      '  class Status {',
      '    <<enumeration>>',
      '    OPEN',
      '  }',
      '  class Base {',
      '    <<abstract>>',
      '    +run()*',
      '  }',
    ].join('\n'),
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-09-semantic-lossy-generic-sanitized',
    family: 'class',
    source: 'classDiagram\n  class Repo~T~ {\n    +List~Item~ items\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-10-semantic-lossy-note-link-dup',
    family: 'class',
    source: 'classDiagram\n  class Box {\n    +String id\n    +int id\n  }\n  note for Box "Key"\n  link Box "https://example.com"',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-11-semantic-lossy-untyped-param',
    family: 'class',
    source: 'classDiagram\n  class Calc {\n    +add(x)\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'class-12-semantic-error-unclosed',
    family: 'class',
    source: 'classDiagram\n  class Broken {\n    +String id',
    expectOk: false,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },

  // ---- ER (12) ----
  {
    id: 'er-01-clean-basic',
    family: 'er',
    source: 'erDiagram\n  USER {\n    uuid id PK\n  }\n  ORDER {\n    uuid id PK\n  }\n  USER ||--o{ ORDER : places',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'er-02-clean-subgraph',
    family: 'er',
    source: 'erDiagram\n  subgraph Sales\n    ORDER {\n      uuid id PK\n      uuid user_id FK\n    }\n  end',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'er-03-info-cosmetic-id-norm',
    family: 'er',
    source: 'erDiagram\n  LINE-ITEM {\n    string sku-code\n  }',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'er-04-info-cosmetic-acc-tab',
    family: 'er',
    source: 'erDiagram\n  accTitle: Schema\n  USER {\n    string bio\n  }\n  USER ||--o{ "ORDER\tITEM" : owns',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'er-05-cosmetic-lossy-init-directive',
    family: 'er',
    source: '%%{init: {"theme": "dark"}}%%\nerDiagram\n  USER ||--o{ ORDER : places',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'er-06-cosmetic-lossy-css-color',
    family: 'er',
    source: 'erDiagram\n  USER {\n    string id\n  }\n  style USER fill:oklch(0.7 0.1 10),border-radius:8px',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'er-07-semantic-lossy-column-comment',
    family: 'er',
    source: 'erDiagram\n  USER {\n    string email "Primary address"\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'er-08-semantic-lossy-type-sanitized',
    family: 'er',
    source: 'erDiagram\n  POST {\n    string[] tags\n    List~int~ ids\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'er-09-semantic-lossy-duplicate-column',
    family: 'er',
    source: 'erDiagram\n  POST {\n    string id\n    int id\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'er-10-semantic-lossy-mixed',
    family: 'er',
    source: 'erDiagram\n  POST {\n    string[] tags "tag list"\n    string tags\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'er-11-semantic-error-unclosed-entity',
    family: 'er',
    source: 'erDiagram\n  USER {\n    string id',
    expectOk: false,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'er-12-semantic-error-unparsed-stmt',
    family: 'er',
    source: 'erDiagram\n  USER {\n    ???\n  }',
    expectOk: false,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },

  // ---- State (12) ----
  {
    id: 'state-01-clean-0217-basic',
    family: 'state',
    source: 'stateDiagram-v2\n  [*] --> Idle\n  Idle --> Active : start\n  Active --> [*]',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'state-02-clean-0217-composite-choice-note',
    family: 'state',
    source: [
      'stateDiagram-v2',
      '  direction LR',
      '  state branch <<choice>>',
      '  state Active {',
      '    [*] --> Run',
      '  }',
      '  note right of Idle : Ready',
      '  [*] --> Idle',
      '  Idle --> branch',
      '  branch --> Active',
    ].join('\n'),
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'state-03-clean-028-flat',
    family: 'state',
    source: 'stateDiagram-v2\n  [*] --> Idle\n  Idle --> Done\n  Done --> [*]',
    options: { stateTargetEdition: '0.2.8' },
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'state-04-info-cosmetic-028-desc-as-label',
    family: 'state',
    source: 'stateDiagram-v2\n  [*] --> Idle\n  Idle : Waiting',
    options: { stateTargetEdition: '0.2.8' },
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'state-05-info-cosmetic-id-norm',
    family: 'state',
    source: 'stateDiagram-v2\n  [*] --> wait-state\n  wait-state --> [*]',
    expectOk: true,
    expectLossy: false,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'state-06-layout-lossy-0217-composite-dir',
    family: 'state',
    source: 'stateDiagram-v2\n  state Active {\n    direction LR\n    [*] --> Run\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'positive', cosmetic: 'zero' },
  },
  {
    id: 'state-07-cosmetic-lossy-028-style',
    family: 'state',
    source: 'stateDiagram-v2\n  classDef bad fill:#f00\n  Idle:::bad --> Done',
    options: { stateTargetEdition: '0.2.8' },
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'state-08-cosmetic-lossy-0217-style-color',
    family: 'state',
    source: 'stateDiagram-v2\n  classDef odd fill:oklch(0.5 0.2 10),shadow:none\n  class Idle odd\n  [*] --> Idle',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'zero', layout: 'zero', cosmetic: 'positive' },
  },
  {
    id: 'state-09-semantic-lossy-0217-concurrency',
    family: 'state',
    source: 'stateDiagram-v2\n  state Active {\n    [*] --> A\n    --\n    [*] --> B\n  }',
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'state-10-semantic-lossy-028-composite-pseudo-note',
    family: 'state',
    source: [
      'stateDiagram-v2',
      '  state branch <<choice>>',
      '  state Active {',
      '    [*] --> Run',
      '  }',
      '  note right of Active : live',
      '  Active --> branch',
    ].join('\n'),
    options: { stateTargetEdition: '0.2.8' },
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'state-11-semantic-lossy-028-desc-degraded',
    family: 'state',
    source: 'stateDiagram-v2\n  state "Idle State" as Idle\n  Idle : Extra details',
    options: { stateTargetEdition: '0.2.8' },
    expectOk: true,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
  {
    id: 'state-12-semantic-error-unclosed-composite',
    family: 'state',
    source: 'stateDiagram-v2\n  state Active {\n    [*] --> Run',
    expectOk: false,
    expectLossy: true,
    expectCategories: { semantic: 'positive', layout: 'zero', cosmetic: 'zero' },
  },
];

describe('Workstream C: 60-fixture Mermaid loss accounting corpus', () => {
  it('covers 12 fixtures per family (60 total)', () => {
    expect(CORPUS_FIXTURES_0220).toHaveLength(60);
    const byFamily = new Map<string, number>();
    for (const f of CORPUS_FIXTURES_0220) {
      byFamily.set(f.family, (byFamily.get(f.family) ?? 0) + 1);
    }
    expect(Object.fromEntries(byFamily)).toEqual({
      flowchart: 12,
      sequence: 12,
      class: 12,
      er: 12,
      state: 12,
    });
  });

  it.each(CORPUS_FIXTURES_0220)('$id attaches lossCategory and preserves lossSummary invariants', (fixture) => {
    const result = transpileMermaidToCoral(fixture.source, fixture.options);
    expect(result.ok).toBe(fixture.expectOk);
    expect(result.detectedKind).toBe(fixture.family);
    expect(result.lossSummary.lossy).toBe(fixture.expectLossy);
    expect(result.lossSummary.lossy).toBe(result.lossSummary.errorCount > 0 || result.lossSummary.warningCount > 0);

    for (const diag of result.diagnostics) {
      expect(diag.lossCategory).toBe(MERMAID_LOSS_CATEGORY_BY_CODE[diag.code]);
    }

    const semanticCount = result.lossSummary.semanticCount ?? -1;
    const layoutCount = result.lossSummary.layoutCount ?? -1;
    const cosmeticCount = result.lossSummary.cosmeticCount ?? -1;
    expect(semanticCount).toBeGreaterThanOrEqual(0);
    expect(layoutCount).toBeGreaterThanOrEqual(0);
    expect(cosmeticCount).toBeGreaterThanOrEqual(0);
    expect(semanticCount + layoutCount + cosmeticCount).toBe(result.diagnostics.length);

    if (fixture.expectCategories.semantic === 'zero') expect(semanticCount).toBe(0);
    if (fixture.expectCategories.semantic === 'positive') expect(semanticCount).toBeGreaterThan(0);
    if (fixture.expectCategories.layout === 'zero') expect(layoutCount).toBe(0);
    if (fixture.expectCategories.layout === 'positive') expect(layoutCount).toBeGreaterThan(0);
    if (fixture.expectCategories.cosmetic === 'zero') expect(cosmeticCount).toBe(0);
    if (fixture.expectCategories.cosmetic === 'positive') expect(cosmeticCount).toBeGreaterThan(0);
  });
});
