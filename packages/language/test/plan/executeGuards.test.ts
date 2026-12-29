import { describe, expect, it, vi } from 'vitest';
import { HEADER_MANIFEST_028, parseDocument028, type HeaderRuntime028 } from '../../src/index.js';
import {
  FLOWCHART_PLAN_V1,
  capturePlanSnapshot,
  compilePass,
  decodePlanResponse,
  declarationSpan,
  editSourceOwnedNodeLabel,
  executePlan,
  isGraphEdgeStatement,
  type PlanKernelEnv,
  type PlanNodePortResolution,
  type PlanParsedDocument,
  type PlanSourceGraph,
  type PlanSourceNode,
} from '../../src/plan/index.js';

const fault = vi.hoisted(() => ({ kind: 'none' as 'none' | 'outside' | 'no-op' | 'newline' }));
vi.mock('../../src/plan/sourceOwnedEdits.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../src/plan/sourceOwnedEdits.js')>();
  return {
    ...original,
    editSourceOwnedNodeLabel: (env: PlanKernelEnv, source: string, id: string, label: string) => {
      const edited = original.editSourceOwnedNodeLabel(env, source, id, label);
      if (fault.kind === 'outside') return edited.replace('// keep', '// kept');
      if (fault.kind === 'no-op') return source;
      if (fault.kind === 'newline') return edited.replace(`"${label}"\r\n`, `"${label}"\n`);
      return edited;
    },
  };
});

const MOCK_HEADER_RUNTIME: HeaderRuntime028 = {
  manifest: HEADER_MANIFEST_028,
  currentVersion: '0.2.21',
  trustedDigests: Object.fromEntries(
    Object.values(HEADER_MANIFEST_028['0.2.21']!).flatMap((entry) =>
      entry.catalogs.map((catalog) => [`${catalog.id}@${catalog.version}`, catalog.digest]),
    ),
  ),
};

function createMockEnv(overrides?: Partial<PlanKernelEnv['validator']>): PlanKernelEnv {
  const sources = new WeakMap<PlanParsedDocument, string>();
  return {
    runtime: {
      parseDocument: (source) => {
        const doc = parseDocument028(source, MOCK_HEADER_RUNTIME) as unknown as PlanParsedDocument;
        sources.set(doc, source);
        return doc;
      },
      projectSource: (sourceOrDoc) => {
        const text = typeof sourceOrDoc === 'string' ? sourceOrDoc : (sources.get(sourceOrDoc) ?? sourceOrDoc.header.body);
        const doc = parseDocument028(text, MOCK_HEADER_RUNTIME);
        const nodes: PlanSourceNode[] = doc.syntax.graph.nodes.map((node) => ({
          id: node.id,
          type: node.type,
          ...(node.label !== undefined ? { label: node.label } : {}),
        }));
        const edges = doc.syntax.graph.edges.map((edge) => ({
          id: edge.id,
          ...(edge.label !== undefined ? { label: edge.label } : {}),
          first: { node: edge.source, ...(edge.sourcePort ? { port: edge.sourcePort } : {}) },
          second: { node: edge.target, ...(edge.targetPort ? { port: edge.targetPort } : {}) },
          direction: 'first-to-second' as const,
        }));
        const graph: PlanSourceGraph = {
          version: '4.0.0',
          id: doc.syntax.graph.id,
          profile: { id: 'flowchart', version: '1.0.0' },
          catalog: { id: 'flowchart', version: '1.0.0', digest: 'sha256-mock' },
          conformanceLevel: 'typical',
          nodes,
          edges,
        };
        return { graph, diagnostics: [] };
      },
    },
    validator: {
      resolveCapability: (selector) => {
        const id = typeof selector === 'string' ? selector : selector.id;
        return id === 'flowchart' ? FLOWCHART_PLAN_V1 : undefined;
      },
      resolveNodePorts: (graph) => new Map<string, PlanNodePortResolution>(
        graph.nodes.map((node) => [node.id, { semanticPorts: [], diagnostics: [] }]),
      ),
      checkPorts: () => undefined,
      checkExportGate: () => undefined,
      isContainer: (node) => node.type === 'group',
      ...overrides,
    },
  };
}

const SOURCE = '// keep\r\n@diagram flowchart\r\na process as "A"\r\nb process\r\n';

function refusalFor(kind: typeof fault.kind): string {
  const env = createMockEnv();
  const captured = capturePlanSnapshot(env, { source: SOURCE, requestId: 'g' });
  if (!captured.ok) throw new Error(captured.refusal.message);
  const plan = decodePlanResponse(JSON.stringify({
    protocol: 'coral-plan/1',
    snapshot: captured.capture.token,
    kind: 'plan',
    operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'B' }],
  }), captured.capture.view);
  fault.kind = kind;
  try {
    const executed = executePlan(env, captured.capture, plan);
    return executed.ok ? 'compiled' : executed.refusal.code;
  } finally {
    fault.kind = 'none';
  }
}

describe('language/plan executor guards', () => {
  it('refuses edits outside owned spans, meaning loss, and mixed newlines', () => {
    expect(refusalFor('none')).toBe('compiled');
    expect(refusalFor('outside')).toBe('coral.plan.preservation');
    expect(refusalFor('no-op')).toBe('coral.plan.loss');
    expect(refusalFor('newline')).toBe('coral.plan.newline');
  });

  it('fails closed when an owning step cannot locate its declarationSpan', () => {
    const env = createMockEnv();
    expect(() => compilePass(env, SOURCE, [
      {
        op: { id: 'o1', op: 'entity.label.set' },
        owns: { kind: 'node', id: 'missing', block: false },
        write: (draft) => draft,
      },
    ])).toThrow(expect.objectContaining({
      refusal: expect.objectContaining({ code: 'coral.plan.preservation', operation: 'o1' }),
    }));
  });

  it('filters wildcard (*) sequence edges out of graph-edge declaration matching', () => {
    const seqEnv = createMockEnv();
    const docSource = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'a participant as "A"',
      'b participant as "B"',
      'lost1 = a -> * [lost] as "ping"',
      'm1 = a -> b as "hello"',
      '',
    ].join('\n');
    const parsed = parseDocument028(docSource, MOCK_HEADER_RUNTIME);
    const allEdges = parsed.syntax.statements.filter((item) => item.kind === 'edge');
    const graphEdges = parsed.syntax.statements.filter(isGraphEdgeStatement);
    expect(allEdges).toHaveLength(2);
    expect(graphEdges).toHaveLength(1);
    const span = declarationSpan(seqEnv, docSource, { kind: 'relation', id: 'm1', block: false });
    expect(span).toBeDefined();
    expect(docSource.slice(span!.start, span!.end)).toBe('m1 = a -> b as "hello"\n');
  });

  it('allows label edits when only coral.port.connections.exceeded is reported, while rejecting coral.port.unknown', () => {
    const overLimitEnv = createMockEnv({
      checkPorts: () => ({ code: 'coral.port.connections.exceeded', message: 'limit exceeded' }),
    });
    expect(editSourceOwnedNodeLabel(overLimitEnv, SOURCE, 'a', 'Alpha')).toContain('a process as "Alpha"');

    const unknownPortEnv = createMockEnv({
      checkPorts: () => ({ code: 'coral.port.unknown', message: 'bad port' }),
    });
    expect(() => editSourceOwnedNodeLabel(unknownPortEnv, SOURCE, 'a', 'Alpha'))
      .toThrow(/coral\.editor\.source-label\.invalid/);
  });

  it('uses AST declaration.id instead of regex when classifying explicit edge-1 vs unnamed edge-2', () => {
    const docSource = [
      '@diagram flowchart',
      '@coralVersion "0.2.24"',
      'a process as "A"',
      'b process as "B"',
      'c process as "C"',
      'e1 = a -> b',
      'b -> c',
      '',
    ].join('\n');
    // Simulate a programmatic/future AST where the first edge has an explicit id `edge-1`
    // and the second edge is genuinely unnamed (`declaration.id === undefined`) with `edge-2`.
    const makeExplicitEdgeEnv = (): PlanKernelEnv => {
      const base = createMockEnv();
      const wrappedSources = new WeakMap<PlanParsedDocument, string>();
      const wrapParsed = (source: string): PlanParsedDocument => {
        const parsed = base.runtime.parseDocument(source) as unknown as ReturnType<typeof parseDocument028>;
        const patchedStatements = parsed.syntax.statements.map((stmt) => {
          if (stmt.kind === 'edge' && stmt.id?.value === 'e1') {
            return {
              ...stmt,
              id: { ...stmt.id, value: 'edge-1' },
              qualifiedId: 'edge-1',
            };
          }
          return stmt;
        });
        const remapEdge = (edge: (typeof parsed.syntax.graph.edges)[number]) => (
          edge.id === 'e1' ? { ...edge, id: 'edge-1' } : edge.id === 'edge-1' ? { ...edge, id: 'edge-2' } : edge
        );
        const patchedGraph = {
          ...parsed.syntax.graph,
          edges: parsed.syntax.graph.edges.map(remapEdge),
        };
        const wrapped = {
          ...parsed,
          ...(parsed.graph ? { graph: { ...parsed.graph, edges: parsed.graph.edges.map(remapEdge) } } : {}),
          syntax: { ...parsed.syntax, statements: patchedStatements, graph: patchedGraph },
        } as unknown as PlanParsedDocument;
        wrappedSources.set(wrapped, source);
        return wrapped;
      };
      return {
        runtime: {
          ...base.runtime,
          parseDocument: wrapParsed,
          projectSource: (sourceOrDoc) => {
            const text = typeof sourceOrDoc === 'string' ? sourceOrDoc : (wrappedSources.get(sourceOrDoc) ?? sourceOrDoc.header.body);
            const proj = base.runtime.projectSource(text);
            if (!proj.graph) return proj;
            return {
              ...proj,
              graph: {
                ...proj.graph,
                edges: proj.graph.edges.map((edge) => {
                  if (edge.id === 'e1') return { ...edge, id: 'edge-1' };
                  if (edge.id === 'edge-1') return { ...edge, id: 'edge-2' };
                  return edge;
                }),
              },
            };
          },
        },
        validator: base.validator,
      };
    };

    const env = makeExplicitEdgeEnv();
    const captured = capturePlanSnapshot(env, {
      source: docSource,
      requestId: 'explicit-edge-1',
      snapshotToken: 's1234567',
    });
    expect(captured.ok).toBe(true);
    if (!captured.ok) return;
    // Sanity check: mocked AST has edge-1 (explicit) and edge-2 (unnamed).
    expect(captured.capture.graph.edges.map((edge) => edge.id)).toEqual(['edge-1', 'edge-2']);

    const decoded = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: captured.capture.view.snapshot,
      kind: 'plan',
      operations: [{ id: 'o1', op: 'edge.remove', target: { existing: captured.capture.view.relations[0]!.ref } }],
    }), captured.capture.view, captured.capture.capability);
    const executed = executePlan(env, captured.capture, decoded);
    expect(executed.ok, executed.ok ? '' : JSON.stringify(executed.refusal)).toBe(true);
    if (executed.ok) {
      expect(executed.execution.renumbered).toEqual({});
      expect(executed.execution.graph.edges.map((edge) => edge.id)).toEqual(['edge-2']);
    }
  });
});
