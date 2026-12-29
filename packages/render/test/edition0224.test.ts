import { describe, expect, it } from 'vitest';
import {
  parseInstalledDocument028,
  printSuccessorSource028,
  projectInstalledSourceToSuccessor028,
} from '../src/index.js';
import { buildNotationCapability, createInstalledPlanRuntime } from '../src/planRuntime.js';

describe('Edition 0.2.24 successor projection and writer', () => {
  it('projects unguarded fallback else in 0.2.24 alt fragments', () => {
    const src = `@diagram uml-sequence
@coralVersion "0.2.24"
a participant
b participant
alt "ok" {
  a -> b
} else {
  b -> a
}
`;
    const projected = projectInstalledSourceToSuccessor028(src);
    expect(projected.diagnostics).toEqual([]);
    const ix = projected.graph?.interaction;
    expect(ix?.fragments?.[0]?.operands.map((o) => o.guard?.text)).toEqual(['ok', undefined]);
  });

  it('avoids inferred-ID collisions for edge-N, activation-N, fragment-N, note-N, region-N, and group-N', () => {
    const makeDoc = (edition: string) => {
      const src = `@diagram uml-sequence
@coralVersion "${edition}"
a participant
b participant
participants a
participants b
note "first" on a
note "explicit" on b
activation a {
  a -> b
}
activation b {
  b -> a
}
alt "ok" {
  a -> b
} else "no" {
  b -> a
}
opt "extra" {
  a -> b
}
region "r" {
  a -> b
}
region "r1" {
  b -> a
}
`;
      const doc = parseInstalledDocument028(src);
      const clone = structuredClone(doc);
      // Bind explicit IDs that match the first inferred ordinal for every category.
      const stmts = clone.syntax.statements;
      const groups = stmts.filter((s) => s.kind === 'participant-group');
      const notes = stmts.filter((s) => s.kind === 'note');
      const activations = stmts.filter((s) => s.kind === 'activation');
      const fragments = stmts.filter((s) => s.kind === 'fragment');
      const regions = stmts.filter((s) => s.kind === 'region');
      const edges = stmts.filter((s) => s.kind === 'edge');
      const makeId = (value: string, template: typeof stmts[number] & { id?: unknown }) => ({
        kind: 'id' as const,
        raw: value,
        value,
        range: (template as { noteKeyword?: { range: unknown }; participantsKeyword?: { range: unknown }; activationKeyword?: { range: unknown }; fragmentKind?: { range: unknown }; regionKeyword?: { range: unknown }; source?: { range: unknown } }).noteKeyword?.range
          ?? (template as { participantsKeyword?: { range: unknown } }).participantsKeyword?.range
          ?? (template as { activationKeyword?: { range: unknown } }).activationKeyword?.range
          ?? (template as { fragmentKind?: { range: unknown } }).fragmentKind?.range
          ?? (template as { regionKeyword?: { range: unknown } }).regionKeyword?.range
          ?? (template as { source?: { range: unknown } }).source?.range,
      });
      (groups[1] as { id?: unknown }).id = makeId('group-1', groups[1]!);
      (notes[1] as { id?: unknown }).id = makeId('note-1', notes[1]!);
      (activations[1] as { id?: unknown }).id = makeId('activation-1', activations[1]!);
      (fragments[1] as { id?: unknown }).id = makeId('fragment-1', fragments[1]!);
      (regions[1] as { id?: unknown }).id = makeId('region-1', regions[1]!);
      const edgeToBind = edges[1]!;
      (edgeToBind as { id?: unknown; qualifiedId?: string }).id = makeId('edge-1', edgeToBind);
      (edgeToBind as { qualifiedId?: string }).qualifiedId = 'edge-1';
      return clone;
    };

    const proj24 = projectInstalledSourceToSuccessor028(makeDoc('0.2.24'));
    expect(proj24.diagnostics).toEqual([]);
    const ix = proj24.graph?.interaction;
    expect(ix?.groups?.map((g) => g.id)).toEqual(['group-2', 'group-1']);
    expect(ix?.notes?.map((n) => n.id)).toEqual(['note-2', 'note-1']);
    expect(ix?.activations?.map((a) => a.id)).toEqual(['activation-2', 'activation-1']);
    expect(ix?.fragments?.map((f) => f.id)).toEqual(['fragment-2', 'fragment-1']);
    expect(ix?.regions?.map((r) => r.id)).toEqual(['region-2', 'region-1']);
    expect(ix?.messages.map((m) => m.id)).toContain('edge-1');
    expect(ix?.messages.map((m) => m.id)).toContain('edge-2');

    const proj21 = projectInstalledSourceToSuccessor028(makeDoc('0.2.21'));
    expect(proj21.diagnostics.map((d) => d.code)).toContain('coral.identity.edge.duplicate');
    expect(proj21.diagnostics.map((d) => d.code)).toContain('coral.identity.note.duplicate');
    expect(proj21.diagnostics.map((d) => d.code)).toContain('coral.identity.group.duplicate');
  });

  it('prints concise keyword-guarded node shorthand and safe edge-N elision in 0.2.24 while keeping 0.2.21 identical', () => {
    const src = `@diagram infrastructure
@coralVersion "0.2.24"
vpc {
  region region
  subnet
}
database
vpc.subnet -> database
e1 = vpc -> database
route edge e1 {
  w1 = waypoint at (40, 40)
}
`;
    const projected = projectInstalledSourceToSuccessor028(src);
    expect(projected.diagnostics).toEqual([]);

    const out24 = printSuccessorSource028(projected.graph!, { coralVersion: '0.2.24' });
    expect(out24.diagnostics).toEqual([]);
    expect(out24.text).toContain('@coralVersion "0.2.24"');
    expect(out24.text).toContain('\nvpc {');
    expect(out24.text).toContain('\n  region region\n');
    expect(out24.text).toContain('\n  subnet\n');
    expect(out24.text).toContain('\ndatabase\n');
    expect(out24.text).toContain('\nvpc.subnet -> database [secondEnd: arrow]\n');
    expect(out24.text).toContain('\ne1 = vpc -> database [secondEnd: arrow]\n');

    const out21Unnamed = printSuccessorSource028(projected.graph!, { coralVersion: '0.2.21' });
    expect(out21Unnamed.diagnostics.map((d) => d.code)).toEqual(['coral.writer028.successor.unsupported']);

    const namedSrc = `@diagram infrastructure
@coralVersion "0.2.21"
vpc vpc {
  region region
  subnet subnet
}
database database
e2 = vpc.subnet -> database
e1 = vpc -> database
route edge e1 {
  w1 = waypoint at (40, 40)
}
`;
    const namedProj = projectInstalledSourceToSuccessor028(namedSrc);
    expect(namedProj.diagnostics).toEqual([]);
    const out21 = printSuccessorSource028(namedProj.graph!, { coralVersion: '0.2.21' });
    expect(out21.diagnostics).toEqual([]);
    expect(out21.text).toContain('\nvpc vpc {');
    expect(out21.text).toContain('\n  subnet subnet\n');
    expect(out21.text).toContain('\ndatabase database\n');
    expect(out21.text).toContain('\ne2 = vpc.subnet -> database [secondEnd: arrow]\n');
    expect(out21.text).toContain('\ne1 = vpc -> database [secondEnd: arrow]\n');
  });

  it('elides unreferenced sequential edge-N prefixes in 0.2.24 and preserves referenced edge IDs in constraints', () => {
    const src = `@diagram flowchart
@coralVersion "0.2.24"
terminal
process
e1 = terminal -> process
process -> terminal
constraint c1: edge e1 left of node terminal
`;
    const projected = projectInstalledSourceToSuccessor028(src);
    expect(projected.diagnostics).toEqual([]);
    const out24 = printSuccessorSource028(projected.graph!, { coralVersion: '0.2.24' });
    expect(out24.diagnostics).toEqual([]);
    expect(out24.text).toContain('\nterminal\n');
    expect(out24.text).toContain('\nprocess\n');
    expect(out24.text).toContain('\ne1 = terminal -> process [secondEnd: arrow]\n');
    expect(out24.text).toContain('\nprocess -> terminal [secondEnd: arrow]\n');

    const referencedNonBare = structuredClone(projected.graph!);
    referencedNonBare.edges[0]!.id = 'edge-1';
    referencedNonBare.edges[1]!.id = 'edge-2';
    referencedNonBare.constraints = referencedNonBare.constraints?.map((c) =>
      c.kind === 'relative'
        ? { ...c, subject: c.subject.kind === 'edge' ? { ...c.subject, edgeId: 'edge-1' } : c.subject }
        : c);
    const refFailure = printSuccessorSource028(referencedNonBare, { coralVersion: '0.2.24' });
    expect(refFailure.text).toBeUndefined();
    expect(refFailure.diagnostics).toHaveLength(1);
    expect(refFailure.diagnostics[0]!.code).toBe('coral.writer028.successor.unsupported');
    expect(refFailure.diagnostics[0]!.message).toContain('edge-1');

    const outOfOrder = structuredClone(projected.graph!);
    outOfOrder.edges = [
      { ...outOfOrder.edges[1]!, id: 'edge-2' },
      { ...outOfOrder.edges[0]!, id: 'edge-1' },
    ];
    outOfOrder.constraints = [];
    const orderFailure = printSuccessorSource028(outOfOrder, { coralVersion: '0.2.24' });
    expect(orderFailure.text).toBeUndefined();
    expect(orderFailure.diagnostics[0]!.message).toContain('edge-2');
  });

  it('handles 0.2.24 in planRuntime buildNotationCapability and createInstalledPlanRuntime', () => {
    const cap = buildNotationCapability('infrastructure', { edition: '0.2.24' });
    expect(cap).toBeDefined();
    expect(cap?.edition).toBe('0.2.24');
    expect(cap?.containers).toContain('vpc');

    const env = createInstalledPlanRuntime();
    const res = env.runtime.projectSource('@diagram infrastructure\n@coralVersion "0.2.24"\nvpc {\n  subnet\n}\n');
    expect(res.diagnostics).toEqual([]);
    expect(res.graph?.nodes[0]?.id).toBe('vpc');
    expect(env.validator.isContainer(res.graph!.nodes[0]!, res.graph!, '0.2.24')).toBe(true);
  });
});
