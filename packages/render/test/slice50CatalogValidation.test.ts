import { describe, expect, it } from 'vitest';
import type { GraphIR } from '@graph-ir/core';
import { auditCatalogPortContracts0211 } from '../src/layout/portSlotAllocator0211.js';
import {
  checkGraphConformance028,
  checkInstalledDocumentConformance028,
  deriveCatalogEdition0221,
  installedCatalogSnapshot0214,
  installedCatalogSnapshot0217,
  installedCatalogSnapshot0221,
  measureThreeTierCard0221,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
  renderSvg,
  renderTextGraph,
  successorSequenceDisplay028,
} from '../src/index.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';

function strictFindings(source: string) {
  const result = checkInstalledDocumentConformance028(source, { requestedLevel: 'strict' });
  expect(result.report, `missing conformance report for:\n${source}`).toBeDefined();
  return result.report!.findings;
}

describe('Slice 50: uml-state@1.2.0 pseudostates, regions, behaviors, and terminate rule', () => {
  const stateSource = [
    '@diagram uml-state',
    '@coralVersion "0.2.21"',
    's0 initial',
    'active state as "Active" {',
    '  behaviors {',
    '    entry "startTimer()"',
    '    do "poll()"',
    '    exit "stopTimer()"',
    '  }',
    '}',
    'work composite as "Work" {',
    '  r1 region as "Lane A" {',
    '    h history as "H"',
    '    dh deepHistory as "H*"',
    '    ep entryPoint as "In"',
    '    xp exitPoint as "Out"',
    '    inner state as "Inner"',
    '  }',
    '}',
    'boom terminate',
    's0 -> active',
    'active -> work',
    'work -> boom',
    '',
  ].join('\n');

  it('renders new 0.2.21 state symbols, region, and behaviors in hifi, anemone, and textRenderer', async () => {
    const doc = parseInstalledDocument028(stateSource);
    expect(doc.header.diagnostics).toEqual([]);
    expect(doc.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    const graph = doc.graph!;
    const laid = await layoutGraphForSvg(graph, { svgOptions: { style: 'hifi', notation: 'uml-state' } });

    const hifiSvg = renderSvg(laid, { style: 'hifi', notation: 'uml-state', edgeRoutes: laid.edgeRoutes });
    const anemoneSvg = renderSvg(laid, {
      style: 'hifi',
      parrotfish: 'anemone',
      notation: 'uml-state',
      edgeRoutes: laid.edgeRoutes,
    });
    expect(hifiSvg).toContain('Active');
    expect(hifiSvg).toContain('entry / startTimer()');
    expect(hifiSvg).toContain('do / poll()');
    expect(hifiSvg).toContain('exit / stopTimer()');
    expect(hifiSvg).toContain('Lane A');
    expect(hifiSvg).toContain('stroke-dasharray');
    expect(anemoneSvg).toContain('Active');
    expect(anemoneSvg).toContain('Lane A');

    const textOut = await renderTextGraph(graph);
    expect(textOut.text).toContain('Active');
    expect(textOut.text).toContain('Lane A');
  });

  it('enforces CORAL.UML.STATE.TERMINATE.NO_OUTGOING in 0.2.21 strict with located range', () => {
    const bad = [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      'a state',
      'b state',
      't terminate',
      'a -> t',
      't -> b',
      '',
    ].join('\n');
    const badFindings = strictFindings(bad).filter((f) => f.id === 'CORAL.UML.STATE.TERMINATE.NO_OUTGOING');
    expect(badFindings).toHaveLength(1);
    expect(badFindings[0]?.range).toBeDefined();

    const good = [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      'a state',
      't terminate',
      'a -> t',
      '',
    ].join('\n');
    expect(strictFindings(good).filter((f) => f.id === 'CORAL.UML.STATE.TERMINATE.NO_OUTGOING')).toEqual([]);
  });
});

describe('Slice 50: uml-class@1.1.0 note/annotation and catalog edition derivation', () => {
  it('renders uml-note and dashed annotation edges and derives 0.2.21 catalog editions', async () => {
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'uml-class', version: '1.1.0' } })).toBe('0.2.21');
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'infrastructure', version: '1.1.0' } })).toBe('0.2.21');
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'uml-state', version: '1.2.0' } })).toBe('0.2.21');

    const src = [
      '@diagram uml-class',
      '@coralVersion "0.2.21"',
      'Order class {',
      '  attributes {',
      '    + id: String',
      '  }',
      '}',
      'n1 note as "Immutable aggregate"',
      'n1 -> Order [annotation]',
      '',
    ].join('\n');
    const doc = parseInstalledDocument028(src);
    expect(doc.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    const laid = await layoutGraphForSvg(doc.graph!, { svgOptions: { style: 'hifi', notation: 'uml-class' } });
    const svg = renderSvg(laid, { style: 'hifi', notation: 'uml-class', edgeRoutes: laid.edgeRoutes });
    expect(svg).toContain('Immutable');
    expect(svg).toContain('aggregate');
    expect(svg).toContain('stroke-dasharray');
  });
});

describe('Slice 50: uml-sequence lost/found black dots', () => {
  const seqSource = [
    '@diagram uml-sequence',
    '@coralVersion "0.2.21"',
    'client participant as "Client"',
    'server participant as "Server"',
    'm_found = * -> client as "Incoming"',
    'opt "active" {',
    '  m_mid = client -> server as "Call"',
    '  m_lost = server -> * as "Dropped"',
    '}',
    '',
  ].join('\n');

  it('renders lost/found circles with aria-labels, non-overlapping labels, and Unicode/ASCII text output', async () => {
    const projected = projectInstalledSourceToSuccessor028(seqSource);
    expect(projected.diagnostics).toEqual([]);
    const display = successorSequenceDisplay028(projected.graph!);
    const svg = renderSvg(display, { style: 'hifi', notation: 'uml-sequence' });

    const foundCircle = /<circle[^>]*data-coral-sequence-found="m_found"[^>]*>/.exec(svg)?.[0];
    const lostCircle = /<circle[^>]*data-coral-sequence-lost="m_lost"[^>]*>/.exec(svg)?.[0];
    expect(foundCircle).toBeDefined();
    expect(lostCircle).toBeDefined();
    expect(foundCircle).toContain('r="5"');
    expect(lostCircle).toContain('r="5"');
    expect(svg).toMatch(/data-coral-sequence-message="m_found"[^>]*aria-label="Found message m_found/);
    expect(svg).toMatch(/data-coral-sequence-message="m_lost"[^>]*aria-label="Lost message m_lost/);

    // Check label bounds do not intersect the missing-end dot circle bounding box.
    for (const [id, attr] of [['m_found', 'data-coral-sequence-found'], ['m_lost', 'data-coral-sequence-lost']] as const) {
      const circleMatch = new RegExp(`<circle[^>]*${attr}="${id}"[^>]*>`).exec(svg)![0];
      const cx = Number(/cx="([\d.-]+)"/.exec(circleMatch)![1]);
      const cy = Number(/cy="([\d.-]+)"/.exec(circleMatch)![1]);
      const r = Number(/r="([\d.-]+)"/.exec(circleMatch)![1]);
      const labelMatch = new RegExp(`<rect[^>]*data-coral-message-label-background="${id}"[^>]*>`).exec(svg);
      if (labelMatch) {
        const lx = Number(/x="([\d.-]+)"/.exec(labelMatch[0])![1]);
        const ly = Number(/y="([\d.-]+)"/.exec(labelMatch[0])![1]);
        const lw = Number(/width="([\d.-]+)"/.exec(labelMatch[0])![1]);
        const lh = Number(/height="([\d.-]+)"/.exec(labelMatch[0])![1]);
        const overlaps = lx < cx + r && lx + lw > cx - r && ly < cy + r && ly + lh > cy - r;
        expect(overlaps, `label overlaps dot for ${id}`).toBe(false);
      }
    }

    const unicodeOut = await renderTextGraph(display, { charset: 'utf8-box' });
    const asciiOut = await renderTextGraph(display, { charset: 'ascii' });
    expect(unicodeOut.text).toContain('●');
    expect(asciiOut.text).toContain('o');
  });
});

describe('Slice 50: Option B clipart cards, arrowhead contacts, 3-tier arch cards, and ERD comments', () => {
  it('projects clipart shapes to rectangle+icon strictly in 0.2.21 snapshots', () => {
    const snapAiml21 = installedCatalogSnapshot0221('aiml');
    const snapAiml14 = installedCatalogSnapshot0214('aiml');
    expect(snapAiml21.symbols.get('aiml-model')?.shape).toBe('rectangle');
    expect(snapAiml21.symbols.get('aiml-model')?.icon).toBe('brain');
    expect(snapAiml14.symbols.get('aiml-model')?.shape).toBe('brain');
    expect(snapAiml14.symbols.get('aiml-model')?.icon).toBeUndefined();

    const snapDe21 = installedCatalogSnapshot0221('data-engineering');
    const snapDe14 = installedCatalogSnapshot0214('data-engineering');
    expect(snapDe21.symbols.get('data-warehouse')?.shape).toBe('rectangle');
    expect(snapDe21.symbols.get('data-warehouse')?.icon).toBe('warehouse');
    expect(snapDe14.symbols.get('data-warehouse')?.shape).toBe('warehouse');

    const snapInfra21 = installedCatalogSnapshot0221('infrastructure');
    const snapInfra17 = installedCatalogSnapshot0217('infrastructure');
    expect(snapInfra21.symbols.get('infra-waf')?.shape).toBe('rectangle');
    expect(snapInfra21.symbols.get('infra-waf')?.icon).toBe('shield');
    expect(snapInfra17.symbols.get('infra-waf')?.shape).toBe('shield');
  });

  it('lands target arrowhead contacts directly on Option B card rectangle boundaries in hifi and anemone', async () => {
    const src = [
      '@diagram aiml',
      '@coralVersion "0.2.21"',
      'm model as "Embedder"',
      'g guardrail as "Safety Gate"',
      'm -> g as "logits"',
      '',
    ].join('\n');
    const doc = parseInstalledDocument028(src);
    expect(doc.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    const graph = doc.graph!;

    for (const opts of [
      { style: 'hifi' as const, notation: 'aiml' },
      { style: 'hifi' as const, parrotfish: 'anemone' as const, notation: 'aiml' },
    ]) {
      const laid = await layoutGraphForSvg(graph, { svgOptions: opts });
      const svg = renderSvg(laid, { ...opts, edgeRoutes: laid.edgeRoutes });
      const outlineMatch = /<g transform="translate\(([\d.-]+),([\d.-]+)\) scale\(([\d.-]+)(?:,([\d.-]+))?\)"[^>]*><path data-coral-part-id="g:outline"/.exec(svg);
      expect(outlineMatch, 'expected g:outline transform in SVG').not.toBeNull();
      const x = Number(outlineMatch![1]);
      const y = Number(outlineMatch![2]);
      const sx = Number(outlineMatch![3]);
      const sy = Number(outlineMatch![4] ?? outlineMatch![3]);
      const w = 100 * sx;
      const h = 60 * sy;
      const contacts = [...svg.matchAll(/data-coral-part-id="[^"]+:target-marker" data-coral-marker-contact="([\d.-]+),([\d.-]+)"/g)]
        .map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
      expect(contacts.length).toBeGreaterThan(0);
      for (const c of contacts) {
        const onVertical = (Math.abs(c.x - x) <= 1.5 || Math.abs(c.x - (x + w)) <= 1.5)
          && c.y >= y - 1.5 && c.y <= y + h + 1.5;
        const onHorizontal = (Math.abs(c.y - y) <= 1.5 || Math.abs(c.y - (y + h)) <= 1.5)
          && c.x >= x - 1.5 && c.x <= x + w + 1.5;
        expect(onVertical || onHorizontal, `contact (${c.x},${c.y}) not on card [${x},${y},${w},${h}]`).toBe(true);
      }
    }
  });

  it('keeps auditCatalogPortContracts0211 clean across all notations including 0.2.21 symbols', () => {
    const audit = auditCatalogPortContracts0211();
    expect(audit.totalSymbols).toBeGreaterThan(0);
    expect(audit.shapesWithValidSpans).toBe(audit.totalShapes);
    expect(audit.shapeRows.every((row) => row.allSlotsValid)).toBe(true);
  });

  it('sizes 3-tier architecture cards and renders ERD column comment <title> tooltips and text output', async () => {
    const sizeSmall = measureThreeTierCard0221(
      { id: 'api', label: 'API' },
      { size: 13 },
    );
    const sizeFull = measureThreeTierCard0221(
      {
        id: 'api',
        label: 'Orders API',
        description: 'Handles checkout and invoicing requests',
        properties: { technology: 'Node 22 + Fastify' },
      },
      { size: 13 },
    );
    expect(sizeFull.height).toBeGreaterThan(sizeSmall.height);
    expect(sizeFull.width).toBeGreaterThanOrEqual(sizeSmall.width);

    const archSrc = [
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'api service [technology: "Node 22", description: "Public gateway"] as "Orders API"',
      '',
    ].join('\n');
    const archDoc = parseInstalledDocument028(archSrc);
    const archLaid = await layoutGraphForSvg(archDoc.graph!, { svgOptions: { style: 'hifi', notation: 'architecture' } });
    const archSvg = renderSvg(archLaid, { style: 'hifi', notation: 'architecture', edgeRoutes: archLaid.edgeRoutes });
    expect(archSvg).toContain('Orders API');
    expect(archSvg).toContain('Node 22');

    const erdSrc = [
      '@diagram erd',
      '@coralVersion "0.2.21"',
      'users entity as "Users" {',
      '  columns {',
      '    id uuid [pk] as "Surrogate user identifier"',
      '  }',
      '}',
      '',
    ].join('\n');
    const erdDoc = parseInstalledDocument028(erdSrc);
    const erdLaid = await layoutGraphForSvg(erdDoc.graph!, { svgOptions: { style: 'hifi', notation: 'erd' } });
    const erdSvg = renderSvg(erdLaid, { style: 'hifi', notation: 'erd', edgeRoutes: erdLaid.edgeRoutes });
    expect(erdSvg).toContain('<title>Surrogate user identifier</title>');

    const erdText = await renderTextGraph(erdDoc.graph!);
    expect(erdText.text).toContain('Surrogate user identifier');
  });
});

describe('Slice 50: all 13 catalog validation.rules enforced in 0.2.21 strict (and inert in 0.2.17)', () => {
  const cases: Array<{
    notation: string;
    ruleId: string;
    badBody: string;
    goodBody: string;
  }> = [
    {
      notation: 'architecture',
      ruleId: 'actor-entry',
      badBody: 'u actor\nq queue\nu -> q\n',
      goodBody: 'u actor\ns service\nu -> s\n',
    },
    {
      notation: 'architecture',
      ruleId: 'database-internal',
      badBody: 'u actor\nd database\nu -> d\n',
      goodBody: 'u actor\ns service\nd database\nu -> s\ns -> d\n',
    },
    {
      notation: 'architecture',
      ruleId: 'load-balancer-targets',
      badBody: 'lb loadBalancer\ns1 service\nlb -> s1\n',
      goodBody: 'lb loadBalancer\ns1 service\ns2 service\nlb -> s1\nlb -> s2\n',
    },
    {
      notation: 'data-engineering',
      ruleId: 'quality-gate-branches',
      badBody: 'qg quality\nd1 warehouse\nqg -> d1\n',
      goodBody: 'qg quality\nd1 warehouse\nd2 lake\nqg -> d1\nqg -> d2\n',
    },
    {
      notation: 'data-engineering',
      ruleId: 'transform-connected',
      badBody: 't transform\n',
      goodBody: 's source\nt transform\ns -> t\n',
    },
    {
      notation: 'data-engineering',
      ruleId: 'source-connected',
      badBody: 's source\n',
      goodBody: 's source\nt transform\ns -> t\n',
    },
    {
      notation: 'aiml',
      ruleId: 'guardrail-branches',
      badBody: 'g guardrail\nm model\ng -> m\n',
      goodBody: 'g guardrail\nm1 model\nm2 llm\ng -> m1\ng -> m2\n',
    },
    {
      notation: 'aiml',
      ruleId: 'model-connected',
      badBody: 'm model\n',
      goodBody: 'd dataset\nm model\nd -> m\n',
    },
    {
      notation: 'aiml',
      ruleId: 'retriever-connected',
      badBody: 'r retriever\n',
      goodBody: 'v vector_store\nr retriever\nv -> r\n',
    },
    {
      notation: 'code',
      ruleId: 'no-circular-inheritance',
      badBody: 'a class\nb class\na -> b [extends]\nb -> a [extends]\n',
      goodBody: 'a class\nb class\na -> b [extends]\n',
    },
    {
      notation: 'flowchart',
      ruleId: 'no-orphans',
      badBody: 'p process\n',
      goodBody: 's terminal\np process\ns -> p\n',
    },
    {
      notation: 'flowchart',
      ruleId: 'decision-branches',
      badBody: 's terminal\nd decision\np1 process\ns -> d\nd -> p1\n',
      goodBody: 's terminal\nd decision\np1 process\np2 process\ns -> d\nd -> p1\nd -> p2\n',
    },
    {
      notation: 'bpmn',
      ruleId: 'no-orphan-activities',
      badBody: 't task\n',
      goodBody: 's startEvent\nt task\ne endEvent\ns -> t [sequence]\nt -> e [sequence]\n',
    },
  ];

  it.each(cases)('$notation/$ruleId fails in 0.2.21 strict with range, passes when fixed, and is inert in 0.2.17', ({
    notation,
    ruleId,
    badBody,
    goodBody,
  }) => {
    const bad21 = `@diagram ${notation}\n@coralVersion "0.2.21"\n${badBody}`;
    const bad17 = `@diagram ${notation}\n@coralVersion "0.2.17"\n${badBody}`;
    const good21 = `@diagram ${notation}\n@coralVersion "0.2.21"\n${goodBody}`;

    const badFindings21 = strictFindings(bad21).filter((f) => f.id === ruleId);
    expect(badFindings21.length, `expected ${ruleId} violation in 0.2.21`).toBeGreaterThanOrEqual(1);
    expect(badFindings21[0]?.range, `expected source range for ${ruleId}`).toBeDefined();

    const goodFindings21 = strictFindings(good21).filter((f) => f.id === ruleId);
    expect(goodFindings21, `expected ${ruleId} to pass in 0.2.21`).toEqual([]);

    const badFindings17 = strictFindings(bad17).filter((f) => f.id === ruleId);
    expect(badFindings17, `expected ${ruleId} to remain inert in 0.2.17`).toEqual([]);
  });
});

describe('Slice 50: Crow\'s Foot erd@1.2.0 strict U2 rule card', () => {
  it('enforces CORAL.ERD.CHEN_RETIRED in 0.2.21 strict', () => {
    const graph: GraphIR = {
      version: '3.0.0',
      id: 'erd-chen',
      name: 'Chen',
      metadata: { notation: 'erd', custom: { coralEdition: '0.2.21' } },
      nodes: [{ id: 'rel', type: 'entity', symbol: 'erd-relationship', label: 'Rel' }],
      edges: [],
    };
    const report = checkGraphConformance028(graph, {
      savedLevel: 'strict',
      operation: 'check',
    });
    expect(report.findings.some((f) => f.id === 'CORAL.ERD.CHEN_RETIRED')).toBe(true);
  });

  it('enforces PK, unique column names, and cardinality markers with located ranges in 0.2.21 strict', () => {
    const bad = [
      '@diagram erd',
      '@coralVersion "0.2.21"',
      'users entity as "Users" {',
      '  columns {',
      '    email varchar(255)',
      '    Email varchar(255)',
      '  }',
      '}',
      'orders entity as "Orders" {',
      '  columns {',
      '    id uuid [pk]',
      '  }',
      '}',
      'users -> orders',
      '',
    ].join('\n');
    const findings = strictFindings(bad);
    for (const id of [
      'CORAL.ERD.ENTITY.PRIMARY_KEY_REQUIRED',
      'CORAL.ERD.COLUMNS.UNIQUE_NAMES',
      'CORAL.ERD.RELATIONSHIP.CARDINALITY_REQUIRED',
    ]) {
      const hit = findings.find((f) => f.id === id);
      expect(hit, `expected finding ${id}`).toBeDefined();
      expect(hit?.range, `expected source range for ${id}`).toBeDefined();
    }

    const good = [
      '@diagram erd',
      '@coralVersion "0.2.21"',
      'users entity as "Users" {',
      '  columns {',
      '    id uuid [pk]',
      '    email varchar(255) [uk]',
      '  }',
      '}',
      'orders entity as "Orders" {',
      '  columns {',
      '    id uuid [pk]',
      '    user_id uuid [fk]',
      '  }',
      '}',
      'users ||--o{ orders as "places"',
      '',
    ].join('\n');
    const goodIds = strictFindings(good).map((f) => f.id);
    expect(goodIds).not.toContain('CORAL.ERD.ENTITY.PRIMARY_KEY_REQUIRED');
    expect(goodIds).not.toContain('CORAL.ERD.COLUMNS.UNIQUE_NAMES');
    expect(goodIds).not.toContain('CORAL.ERD.RELATIONSHIP.CARDINALITY_REQUIRED');
    expect(goodIds).not.toContain('CORAL.ERD.CHEN_RETIRED');
  });
});
