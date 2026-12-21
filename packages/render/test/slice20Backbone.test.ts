import { describe, expect, it, vi } from 'vitest';
import { CAMEL_RELATION_MAP_0214, KNOWN_RELATIONS_0214 } from '@coral-viz/language';
import {
  deriveCatalogEdition0221,
  getAllShapes,
  getAllSymbols,
  getEditionSymbols0221,
  getNotation,
  getNotationTypeWordMap0221,
  glyphRegistry,
  isContainerNode028,
  measureSvgNode,
  nodeDisplayText0214,
  notationCatalogIdentity028,
  notationCatalogIdentity0214,
  notationCatalogIdentity0217,
  notationRegistry,
  resolveCatalogSymbol0221,
  resolveRenderScene,
  resolveTabularCompartmentPresentation0221,
  effectiveClassifierPresentation0214,
  shapeRegistry,
  symbolRegistry,
  type NotationDefinition,
} from '../src/index.js';
import { userSymbolOutsideLabels029 } from '../src/layout/userSymbolOutsideLabels029.js';
import { documentCatalog029 } from '../src/documentCatalog029.js';
import { parseInstalledDocument028 } from '../src/installedDocument028.js';
import { projectInstalledSourceToSuccessor028 } from '../src/successorSourceProjection028.js';
import { verifyPortableSuccessorSource028 } from '../src/successorPortableExport028.js';
import { auditCatalogPortContracts0211 } from '../src/layout/portSlotAllocator0211.js';
import { normalizePreparedScene0211 } from '../src/quality/diagramQuality0211.js';
import { prepareSpatialScene028, containerLayoutOptions028 } from '../src/svg/serialize.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';
import { runCoralCli, type CoralCliIo } from '../src/cliMain.js';
import { successorSourceDisplay028 } from '../src/successorSourceDisplay028.js';
import { notationNode } from '../src/textRenderer/notations.js';
import { stateCircleRadius0217 } from '../src/stateVisual0217.js';

describe('Slice 20 render backbone', () => {
  it('isolates synthetic 0.2.21 symbols, shapes, glyphs, and *0221 notation fields from 0.2.8/0.2.14/0.2.17 digests', () => {
    const pinnedState028 = notationCatalogIdentity028('uml-state')?.digest;
    const pinnedState0214 = notationCatalogIdentity0214('uml-state')?.digest;
    const pinnedState0217 = notationCatalogIdentity0217('uml-state')?.digest;

    const baseState = getNotation('uml-state')!;
    const mutatedState: NotationDefinition = {
      ...baseState,
      symbols0221: ['uml-state-history-0221'],
      edgeStyles0221: {
        future: { name: 'Future', targetArrow: 'arrow', lineStyle: 'solid', stroke: '#000', strokeWidth: 1 },
      },
      connectionRules0221: [{ from: 'uml-state-history-0221', to: ['uml-state'] }],
      validation0221: { rules: [{ id: 'future-rule', description: 'Future rule' }] },
    };

    const syntheticSymbol = {
      id: 'uml-state-history-0221',
      name: 'Shallow History',
      shape: 'ellipse',
      tags: ['history'],
      addedInEdition: '0.2.21',
    };
    const syntheticShape = {
      ...getAllShapes()[0]!,
      id: 'synthetic-shape-0221',
      addedInEdition: '0.2.21',
    };
    const syntheticGlyph = {
      ...glyphRegistry.getAll()[0]!,
      id: 'synthetic-glyph-0221',
      addedInEdition: '0.2.21',
    };

    const symSpy = vi.spyOn(symbolRegistry, 'getAll').mockReturnValue([...getAllSymbols(), syntheticSymbol]);
    const shapeSpy = vi.spyOn(shapeRegistry, 'getAll').mockReturnValue([...getAllShapes(), syntheticShape]);
    const glyphSpy = vi.spyOn(glyphRegistry, 'getAll').mockReturnValue([...glyphRegistry.getAll(), syntheticGlyph]);
    const notSpy = vi.spyOn(notationRegistry, 'get').mockReturnValue(mutatedState);
    try {
      expect(notationCatalogIdentity028('uml-state')?.digest).toBe(pinnedState028);
      expect(notationCatalogIdentity0214('uml-state')?.digest).toBe(pinnedState0214);
      expect(notationCatalogIdentity0217('uml-state')?.digest).toBe(pinnedState0217);
    } finally {
      symSpy.mockRestore();
      shapeSpy.mockRestore();
      glyphSpy.mockRestore();
      notSpy.mockRestore();
    }
  });

  it('derives catalog edition cleanly including 1.2.0 -> 0.2.21', () => {
    expect(deriveCatalogEdition0221({ coralEdition: '0.2.17', catalogIdentity: { id: 'uml-state', version: '1.2.0' } })).toBe('0.2.17');
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'uml-state', version: '1.2.0' } })).toBe('0.2.21');
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'uml-state', version: '1.1.0' } })).toBe('0.2.17');
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'architecture', version: '1.1.0' } })).toBe('0.2.14');
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'infrastructure', version: '1.0.0' } })).toBe('0.2.14');
    expect(deriveCatalogEdition0221({ catalogIdentity: { id: 'flowchart', version: '1.0.0' } })).toBeUndefined();
    expect(deriveCatalogEdition0221({})).toBeUndefined();
  });

  it('audits symbols0214 and symbols0217 in auditCatalogPortContracts0211', () => {
    const report = auditCatalogPortContracts0211();
    const expectedIds = new Set<string>();
    for (const notation of notationRegistry.getAll()) {
      for (const id of [
        ...(notation.symbols ?? []),
        ...(notation.symbols0214 ?? []),
        ...(notation.symbols0217 ?? []),
        ...(notation.symbols0221 ?? []),
      ]) {
        if (symbolRegistry.get(id)) expectedIds.add(id);
      }
    }
    expect(report.totalSymbols).toBe(expectedIds.size);
    expect(report.totalSymbols).toBeGreaterThan(
      new Set(notationRegistry.getAll().flatMap((n) => n.symbols ?? []).filter((id) => symbolRegistry.has(id))).size,
    );
  });

  it('exports edition-aware symbol and type-word helpers and respects local. safety', () => {
    expect(getEditionSymbols0221('uml-state', '0.2.8')).toEqual([]);
    expect(getEditionSymbols0221('uml-state', '0.2.17')).toContain('uml-state-composite');
    expect(getEditionSymbols0221('block', '0.2.14')).toContain('block-rounded');
    expect(getEditionSymbols0221('block', '0.2.8')).toEqual(['block-unit']);
    // P2-6: retired Chen ERD symbols excluded in 0.2.14+
    for (const retired of ['erd-relationship', 'erd-attribute', 'erd-isa', 'erd-cardinality']) {
      expect(getEditionSymbols0221('erd', '0.2.14')).not.toContain(retired);
      expect(getEditionSymbols0221('erd', '0.2.17')).not.toContain(retired);
      expect(getEditionSymbols0221('erd', '0.2.8')).toContain(retired);
    }
    // P2-9: infrastructure did not exist in 0.2.8
    expect(getEditionSymbols0221('infrastructure', '0.2.8')).toEqual([]);
    expect(getNotationTypeWordMap0221('infrastructure', '0.2.8')).toEqual({});

    expect(getNotationTypeWordMap0221('uml-state', '0.2.17').composite).toBe('uml-state-composite');
    expect(getNotationTypeWordMap0221('erd', '0.2.17').weakEntity).toBe('erd-weak-entity');
    expect(getNotationTypeWordMap0221('aiml', '0.2.17').vectorStore).toBe('aiml-vector-store');
    expect(getNotationTypeWordMap0221('erd', '0.2.8').relationship).toBe('erd-relationship');

    expect(resolveCatalogSymbol0221('flowchart-process')?.id).toBe('flowchart-process');
    expect(resolveCatalogSymbol0221('local.custom')).toBeUndefined();
    expect(resolveCatalogSymbol0221(undefined)).toBeUndefined();
  });

  it('accepts optional sizingMode on measureSvgNode with hybrid >= adaptive on captioned icons', () => {
    const icon = { id: 'db', type: 'database', symbol: 'infra-database', label: 'DB' };
    const adaptive = measureSvgNode(icon, { notation: 'infrastructure', style: 'hifi', sizingMode: 'adaptive' });
    const hybrid = measureSvgNode(icon, { notation: 'infrastructure', style: 'hifi', sizingMode: 'hybrid' });
    const uniform = measureSvgNode(icon, { notation: 'infrastructure', style: 'hifi', sizingMode: 'uniform' });
    expect(adaptive.width).toBeGreaterThan(0);
    expect(hybrid.height).toBeGreaterThanOrEqual(adaptive.height);
    expect(uniform).toEqual(adaptive);
  });

  it('preserves descriptions on childless infrastructure cloud/namespace while keeping userSymbolOutsideLabels029 safe', () => {
    const cloudNode = { id: 'aws', type: 'cloud', label: 'AWS', properties: { technology: 'us-east-1' }, description: 'Preserved on childless' };
    expect(nodeDisplayText0214(cloudNode, 'infrastructure')).toContain('Preserved on childless');
    expect(nodeDisplayText0214(cloudNode, 'sketch')).toContain('Preserved on childless');
    const nsNode = { id: 'prod', type: 'namespace', label: 'prod', description: 'Preserved on childless namespace' };
    expect(nodeDisplayText0214(nsNode, 'infrastructure')).toContain('Preserved on childless namespace');
    expect(nodeDisplayText0214(nsNode, 'code')).toContain('Preserved on childless namespace');

    const userSrc = [
      '@diagram infrastructure',
      '@coralVersion "0.2.14"',
      '@symbol box {',
      '  name "Box"',
      '  size 24 x 24',
      '  label right',
      '  artwork svg """',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20"/></svg>',
      '"""',
      '}',
      'ns namespace [symbol: "local.box"] as "prod"',
      '',
    ].join('\n');
    const defs = projectInstalledSourceToSuccessor028(userSrc).graph!.userSymbols029!;
    const catalog = documentCatalog029('infrastructure', defs, '0.2.14');
    const inputNodes = [{ id: 'ns', width: 24, height: 24 }];
    const out = userSymbolOutsideLabels029({
      nodes: inputNodes,
      edges: [],
      sourceNodes: [{ id: 'ns', type: 'namespace', symbol: 'local.box', label: 'prod' }],
      notationId: 'infrastructure',
      catalog,
      direction: 'RIGHT',
      layered: true,
    });
    expect(out[0]).toMatchObject({ id: 'ns', width: 24, height: 24, outsideLabel029: { side: 'right' } });
  });

  it('keeps containerGeometry028 scoped strictly to structural containers', () => {
    expect(isContainerNode028({ type: 'cloud' }, 'infrastructure')).toBe(false);
    expect(isContainerNode028({ type: 'namespace' }, 'infrastructure')).toBe(false);
    expect(isContainerNode028({ type: 'cloud', children: [{ id: 'c1', type: 'compute' }] }, 'infrastructure')).toBe(true);
    expect(isContainerNode028({ type: 'cloud' }, 'sketch')).toBe(false);
    expect(isContainerNode028({ type: 'namespace' }, 'code')).toBe(false);
    expect(isContainerNode028({ type: 'catalog', symbol: 'data-catalog' }, 'data-engineering')).toBe(false);
    expect(isContainerNode028({ type: 'pipeline', symbol: 'data-pipeline' }, 'data-engineering')).toBe(false);
    expect(isContainerNode028({ type: 'subprocess', symbol: 'bpmn-subprocess' }, 'bpmn')).toBe(false);
    expect(isContainerNode028({ type: 'group', symbol: 'bpmn-pool' }, 'bpmn')).toBe(true);
    expect(isContainerNode028({ type: 'pool', symbol: 'bpmn-pool' }, 'bpmn')).toBe(false);
    expect(isContainerNode028({ type: 'lane', symbol: 'bpmn-lane' }, 'bpmn')).toBe(false);
    expect(isContainerNode028({ type: 'systemBoundary' }, 'architecture')).toBe(true);
    expect(isContainerNode028({ type: 'composite' }, 'uml-state')).toBe(true);
    expect(nodeDisplayText0214({ id: 'net', type: 'cloud', label: 'Internet', description: 'Public edge' }, 'infrastructure'))
      .toContain('Public edge');
    expect(nodeDisplayText0214({ id: 'ns', type: 'namespace', label: 'Core', description: 'Primary NS' }, 'infrastructure'))
      .toContain('Primary NS');
  });

  it('computes uml-state circle and sync-bar glyph ink bounds in diagramQuality0211', () => {
    const graph = {
      id: 'state-q',
      version: '1.0',
      nodes: [
        { id: 's0', type: 'initial', symbol: 'uml-state-initial', position: { x: 0, y: 0 }, dimensions: { width: 24, height: 24 } },
        { id: 's1', type: 'final', symbol: 'uml-state-final', position: { x: 100, y: 0 }, dimensions: { width: 28, height: 28 } },
        { id: 'fk', type: 'fork', symbol: 'uml-state-fork', position: { x: 200, y: 0 }, dimensions: { width: 10, height: 72 } },
        { id: 'jn', type: 'join', symbol: 'uml-state-join', position: { x: 300, y: 0 }, dimensions: { width: 14, height: 120 } },
      ],
      edges: [],
      metadata: { notation: 'uml-state', custom: { coralEdition: '0.2.17' } },
    };
    const scene = prepareSpatialScene028(graph, { notation: 'uml-state', style: 'hifi', layoutDirection: 'RIGHT' });
    const normalized = normalizePreparedScene0211(scene, { direction: 'RIGHT' });
    const s0 = normalized.nodes.find((n) => n.id === 's0')!;
    const s1 = normalized.nodes.find((n) => n.id === 's1')!;
    const fk = normalized.nodes.find((n) => n.id === 'fk')!;
    const jn = normalized.nodes.find((n) => n.id === 'jn')!;
    expect(s0.glyphBBox.width).toBe(2 * stateCircleRadius0217(24, 24));
    expect(s0.glyphBBox.height).toBe(2 * stateCircleRadius0217(24, 24));
    expect(s1.glyphBBox.width).toBe(2 * stateCircleRadius0217(28, 28));
    expect(s1.glyphBBox.height).toBe(2 * stateCircleRadius0217(28, 28));
    expect(fk.glyphBBox.width).toBe(10);
    expect(fk.glyphBBox.height).toBe(72);
    expect(jn.glyphBBox.width).toBe(14);
    expect(jn.glyphBBox.height).toBe(120);
  });

  it('enforces cross-package KNOWN_RELATIONS_0214 parity against notations/*.ts edgeStyles', () => {
    const allowlist: Record<string, readonly string[]> = {
      erd: ['attribute', 'inheritance'],
    };
    for (const notation of notationRegistry.getAll()) {
      const styleKeys = new Set([
        ...Object.keys(notation.edgeStyles ?? {}),
        ...Object.keys(notation.edgeStyles0217 ?? {}),
      ]);
      const known = KNOWN_RELATIONS_0214[notation.id];
      expect(known, `missing KNOWN_RELATIONS_0214 entry for ${notation.id}`).toBeDefined();
      const mappedTargets = new Set(Object.values(CAMEL_RELATION_MAP_0214[notation.id] ?? {}));
      const allowedMissing = new Set(allowlist[notation.id] ?? []);
      for (const key of styleKeys) {
        if (allowedMissing.has(key)) continue;
        expect(known!.has(key) || mappedTargets.has(key), `${notation.id}: edgeStyle "${key}" unreachable`).toBe(true);
      }
    }

    const expectedExtras: Record<string, readonly string[]> = {
      architecture: ['uses', 'calls', 'reads', 'writes'],
      erd: ['identifying', 'nonIdentifying'],
      'uml-class': ['annotation', 'generalization'],
      'uml-sequence': ['create', 'destroy', 'lost', 'found'],
      block: ['annotation'],
    };
    for (const [notationId, extras] of Object.entries(expectedExtras)) {
      const notation = getNotation(notationId)!;
      const styleKeys = new Set([
        ...Object.keys(notation.edgeStyles ?? {}),
        ...Object.keys(notation.edgeStyles0217 ?? {}),
      ]);
      const known = KNOWN_RELATIONS_0214[notationId]!;
      const actualExtras = [...known].filter((k) => !styleKeys.has(k) && !(CAMEL_RELATION_MAP_0214[notationId] && Object.prototype.hasOwnProperty.call(CAMEL_RELATION_MAP_0214[notationId], k)));
      expect(actualExtras.sort(), notationId).toEqual([...extras].sort());
    }
  });

  it('unifies UML classifier and Crow\'s Foot ERD via TabularCompartmentPresentation without breaking legacy shapes', () => {
    const erdNode = {
      id: 'orders',
      type: 'entity',
      label: 'Orders',
      properties: { erdColumns0214: [{ name: 'id', type: 'uuid', flags: ['pk'] }, { name: 'total', type: 'decimal', flags: [] }] },
    };
    const tab = resolveTabularCompartmentPresentation0221(erdNode);
    expect(tab?.kind).toBe('erd-table');
    expect(tab?.compartments[0]?.rows).toEqual(['PK id: uuid', 'total: decimal']);
    expect(effectiveClassifierPresentation0214(erdNode)).toEqual(tab?.presentation);

    const measured = measureSvgNode(erdNode, { notation: 'erd', style: 'hifi', documentCatalog029: undefined });
    expect(measured.height).toBeGreaterThanOrEqual(96);

    const scene = resolveRenderScene(
      { id: 'e', version: '1.0', nodes: [erdNode], edges: [], metadata: { notation: 'erd', custom: { coralEdition: '0.2.14' } } },
      { notation: 'erd' },
    );
    expect(scene.nodes[0]?.classifier).toEqual(tab?.presentation);

    const text = notationNode('erd', erdNode, 'Orders', { density: 'standard', charset: 'ascii' } as never);
    expect(text.compartments?.[0]).toEqual(['PK id: uuid', 'total: decimal']);
  });

  it('rejects non-group 0.2.14 boundary constraints with located parser diagnostic while admitting plain group', () => {
    const vpcSrc = [
      '@diagram infrastructure',
      '@coralVersion "0.2.14"',
      'net vpc as "V" {',
      '  a compute as "A"',
      '}',
      'constraint pad1: node net.a at the left of group net',
    ].join('\n');
    const parsedVpc = parseInstalledDocument028(vpcSrc);
    expect(parsedVpc.syntax.diagnostics.some((d) => d.code === 'coral.constraint.reference.kind' && d.range !== undefined)).toBe(true);

    const groupSrc = [
      '@diagram architecture',
      '@coralVersion "0.2.14"',
      'g group as "G" {',
      '  a service as "A"',
      '}',
      'constraint pad1: node g.a at the left of group g',
    ].join('\n');
    const verifiedGroup = verifyPortableSuccessorSource028(groupSrc);
    expect(verifiedGroup.diagnostics.filter((d) => d.code === 'coral.successor.validation.failed')).toEqual([]);
  });

  const runCliRenderSvg = async (source: string) => {
    let stdout = '';
    let stderr = '';
    const io: CoralCliIo = {
      readStdin: async () => source,
      readFileText: async (filePath) => {
        throw new Error(`ENOENT: ${filePath}`);
      },
      writeStdout: (chunk) => {
        stdout += chunk;
      },
      writeStderr: (chunk) => {
        stderr += chunk;
      },
    };
    const code = await runCoralCli(['render', '--format', 'svg'], io);
    return { code, stdout, stderr };
  };

  it.each([
    { side: 'left', inset: 0 },
    { side: 'right', inset: 0 },
    { side: 'top', inset: 0 },
    { side: 'bottom', inset: 0 },
    { side: 'left', inset: 24 },
    { side: 'right', inset: 24 },
  ] as const)(
    'renders 0.2.14 plain group boundary constraint on $side (inset: $inset) inside padded content box',
    async ({ side, inset }) => {
      const params = inset > 0 ? ` [inset: ${inset}]` : '';
      const src = [
        '@diagram architecture',
        '@coralVersion "0.2.14"',
        'g group as "G" {',
        '  a service as "A"',
        '  b service as "B"',
        '}',
        'g.a -> g.b',
        `constraint b1: node g.a at the ${side} of group g${params}`,
      ].join('\n');

      const rendered = await runCliRenderSvg(src);
      expect(rendered.stderr).toBe('');
      expect(rendered.code).toBe(0);
      expect(rendered.stdout).toContain('<svg');
      expect(rendered.stdout).not.toMatch(/\b(?:NaN|Infinity)\b/);

      const projected = projectInstalledSourceToSuccessor028(src);
      expect(projected.diagnostics).toEqual([]);
      const display = successorSourceDisplay028(projected.graph!);
      const svgOptions = { theme: 'light' as const, style: 'hifi' as const, renderStyle: 'hifi' as const, notation: 'architecture', layoutDirection: 'RIGHT' as const };
      const laidOut = await layoutGraphForSvg(display, { direction: 'RIGHT', svgOptions });
      expect(laidOut.layoutDiagnostics028 ?? []).toEqual([]);

      const group = laidOut.nodes.find((n) => n.id === 'g')!;
      const nodeA = laidOut.nodes.find((n) => n.id === 'g.a')!;
      const pad = containerLayoutOptions028(display.nodes.find((n) => n.id === 'g')!, svgOptions, true)?.padding
        ?? { top: 0, right: 0, bottom: 0, left: 0 };

      const left = group.position!.x + pad.left + inset;
      const right = group.position!.x + group.dimensions!.width - pad.right - inset;
      const top = group.position!.y + pad.top + inset;
      const bottom = group.position!.y + group.dimensions!.height - pad.bottom - inset;
      if (side === 'left') expect(nodeA.position!.x).toBeCloseTo(left, 1);
      if (side === 'right') expect(nodeA.position!.x + nodeA.dimensions!.width).toBeCloseTo(right, 1);
      if (side === 'top') expect(nodeA.position!.y).toBeCloseTo(top, 1);
      if (side === 'bottom') expect(nodeA.position!.y + nodeA.dimensions!.height).toBeCloseTo(bottom, 1);
      expect(nodeA.position!.x).toBeGreaterThanOrEqual(left - 0.5);
      expect(nodeA.position!.x + nodeA.dimensions!.width).toBeLessThanOrEqual(right + 0.5);
      expect(nodeA.position!.y).toBeGreaterThanOrEqual(top - 0.5);
      expect(nodeA.position!.y + nodeA.dimensions!.height).toBeLessThanOrEqual(bottom + 0.5);
    },
  );

  it.each(['left', 'right', 'top', 'bottom'] as const)(
    'renders 0.2.21 infrastructure vpc boundary constraint on %s and nested subnet inset cleanly',
    async (side) => {
      const src = [
        '@diagram infrastructure',
        '@coralVersion "0.2.21"',
        'vpc vpc [provider: "k8s", technology: "EKS"] as "Prod Cluster" {',
        '  sub subnet [provider: "k8s", technology: "Namespace"] as "App NS" {',
        '    api container [provider: "k8s", technology: "Deployment"] as "Orders API"',
        '    worker container [provider: "k8s", technology: "Worker"] as "Worker"',
        '  }',
        '}',
        'vpc.sub.api -> vpc.sub.worker [technology: "gRPC"] as "dispatch"',
        `constraint b1: node vpc.sub at the ${side} of group vpc`,
        'constraint b2: node vpc.sub.api at the left of group vpc.sub [inset: 12]',
      ].join('\n');

      const rendered = await runCliRenderSvg(src);
      expect(rendered.stderr).toBe('');
      expect(rendered.code).toBe(0);
      expect(rendered.stdout).toContain('<svg');
      expect(rendered.stdout).not.toMatch(/\b(?:NaN|Infinity)\b/);
    },
  );

  it('renders 0.2.21 uml-state composite boundary constraint cleanly', async () => {
    const src = [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      'Active composite as "Active" {',
      '  Idle state as "Idle"',
      '  Run state as "Run"',
      '}',
      'Active.Idle -> Active.Run',
      'constraint b1: node Active.Idle at the top of group Active',
    ].join('\n');

    const rendered = await runCliRenderSvg(src);
    expect(rendered.stderr).toBe('');
    expect(rendered.code).toBe(0);
    expect(rendered.stdout).toContain('<svg');
    expect(rendered.stdout).not.toMatch(/\b(?:NaN|Infinity)\b/);
  });
});
