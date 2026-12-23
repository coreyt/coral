import { describe, expect, it } from 'vitest';
import {
  checkInstalledDocumentConformance028,
  checkInstalledSuccessorSourceConformance028,
  installedCatalogSnapshotForEdition,
  resolveNotationNode028,
} from '../src/index.js';
import { runCoralCli, type CoralCliIo } from '../src/cliMain.js';

function createMemoryIo(stdinText: string) {
  let stdout = '';
  let stderr = '';
  const io: CoralCliIo = {
    readStdin: async () => stdinText,
    readFileText: async () => {
      throw new Error('unexpected file read');
    },
    writeStdout: (chunk) => {
      stdout += chunk;
    },
    writeStderr: (chunk) => {
      stderr += chunk;
    },
  };
  return { io, getStdout: () => stdout, getStderr: () => stderr };
}

describe('Slice 20 vocabulary hints across U1, U2, and CLI', () => {
  it('attaches Did you mean hints to coral.symbol.unknown, coral.symbol.foreign-profile, and coral.variant.unknown', () => {
    const archCatalog = installedCatalogSnapshotForEdition('architecture', '0.2.21');
    const unknownSym = resolveNotationNode028({ id: 'db', type: 'service', symbol: 'arch-databse' }, 'architecture', archCatalog);
    const unknownDiag = unknownSym.diagnostics.find((d) => d.code === 'coral.symbol.unknown');
    expect(unknownDiag?.hint).toBe('Did you mean "arch-database"?');

    const infraCatalog = installedCatalogSnapshotForEdition('infrastructure', '0.2.21');
    const foreignSym = resolveNotationNode028({ id: 'db', type: 'database', symbol: 'arch-database' }, 'infrastructure', infraCatalog);
    const foreignDiag = foreignSym.diagnostics.find((d) => d.code === 'coral.symbol.foreign-profile');
    expect(foreignDiag?.hint).toBe('Did you mean "infra-database"?');

    const flowCatalog = installedCatalogSnapshotForEdition('flowchart', '0.2.21');
    const badVariant = resolveNotationNode028({ id: 't', type: 'terminal', variant: 'strt' }, 'flowchart', flowCatalog);
    const variantDiag = badVariant.diagnostics.find((d) => d.code === 'coral.variant.unknown');
    expect(variantDiag?.hint).toContain('start');

    const protoVariant = resolveNotationNode028({ id: 't', type: 'terminal', variant: 'toString' }, 'flowchart', flowCatalog);
    expect(protoVariant.status).toBe('unknown-variant');
    expect(protoVariant.diagnostics.find((d) => d.code === 'coral.variant.unknown')).toBeDefined();
  });

  it('emits coral.node-type.unknown warning with hint for high-confidence typos and aliases while staying silent on generic/open words and 4-char near-neighbors', () => {
    const archCatalog = installedCatalogSnapshotForEdition('architecture', '0.2.21');

    const typo = resolveNotationNode028({ id: 'api', type: 'servce' }, 'architecture', archCatalog);
    expect(typo.status).toBe('generic');
    expect(typo.diagnostics).toContainEqual(expect.objectContaining({
      code: 'coral.node-type.unknown',
      severity: 'warning',
      hint: 'Did you mean "service"?',
    }));

    const alias = resolveNotationNode028({ id: 'store', type: 'db' }, 'architecture', archCatalog);
    expect(alias.status).toBe('generic');
    expect(alias.diagnostics).toContainEqual(expect.objectContaining({
      code: 'coral.node-type.unknown',
      severity: 'warning',
      hint: 'Did you mean "database"?',
    }));

    for (const openWord of ['unmapped', 'custom', 'event', 'box', 'node', 'item', 'thing', 'foo', 'bar', 'group']) {
      const generic = resolveNotationNode028({ id: 'x', type: openWord }, 'architecture', archCatalog);
      expect(generic.diagnostics.filter((d) => d.code === 'coral.node-type.unknown'), `open word "${openWord}"`).toEqual([]);
    }

    // 4-char unrelated word like "form" must not false-positive against "fork" in uml-state
    const stateCatalog = installedCatalogSnapshotForEdition('uml-state', '0.2.21');
    const formNode = resolveNotationNode028({ id: 'f', type: 'form' }, 'uml-state', stateCatalog);
    expect(formNode.diagnostics.filter((d) => d.code === 'coral.node-type.unknown')).toEqual([]);

    // Explicit symbol suppresses node-type typo warning
    const explicit = resolveNotationNode028({ id: 'x', type: 'servce', symbol: 'arch-service' }, 'architecture', archCatalog);
    expect(explicit.diagnostics.filter((d) => d.code === 'coral.node-type.unknown')).toEqual([]);
  });

  it('includes Did you mean guidance in U2 BPMN and UML sequence remediation', () => {
    const bpmn = [
      '@diagram bpmn',
      '@conformanceLevel strict',
      'a startEvent as "Start"',
      'b task as "Work"',
      'c endEvent as "End"',
      'a -> b [next]',
      'b -> c [sequence]',
    ].join('\n');
    const bpmnChecked = checkInstalledDocumentConformance028(bpmn, { requestedLevel: 'strict' });
    const bpmnFinding = bpmnChecked.report?.findings.find((f) => f.id === 'BPMN.CONNECTOR.RELATION_UNREGISTERED');
    expect(bpmnFinding?.remediation).toContain('Did you mean "[sequence]"?');

    const seq = [
      '@diagram uml-sequence',
      'a participant as "A"',
      'b participant as "B"',
      'a -> b [reply]',
    ].join('\n');
    const seqChecked = checkInstalledSuccessorSourceConformance028(seq, { requestedLevel: 'typical' });
    const seqFinding = seqChecked.report?.findings.find((f) => f.id === 'CORAL.UML.SEQUENCE.TYPE_UNRECOGNIZED');
    expect(seqFinding?.remediation).toContain('Did you mean "[return]"?');
  });

  it('prints hints in coral validate CLI output for parser relation warnings, node-type typos, and unknown symbols', async () => {
    const badRel = createMemoryIo([
      '@diagram infrastructure',
      '@coralVersion "0.2.21"',
      'web compute as "Web"',
      'api compute as "API"',
      'web -> api [http]',
    ].join('\n'));
    expect(await runCoralCli(['validate'], badRel.io)).toBe(0);
    expect(badRel.getStderr()).toContain('coral.relation.unknown');
    expect(badRel.getStderr()).toContain('Did you mean "[sync]"?');

    const badNodeType = createMemoryIo([
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'api servce as "API"',
    ].join('\n'));
    expect(await runCoralCli(['validate'], badNodeType.io)).toBe(0);
    expect(badNodeType.getStderr()).toContain('coral.node-type.unknown');
    expect(badNodeType.getStderr()).toContain('Did you mean "service"?');

    const badSymbol = createMemoryIo([
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'db service [symbol: "arch-databse"] as "DB"',
    ].join('\n'));
    expect(await runCoralCli(['validate'], badSymbol.io)).toBe(1);
    expect(badSymbol.getStderr()).toContain('coral.symbol.unknown');
    expect(badSymbol.getStderr()).toContain('Did you mean "arch-database"?');
  });
});
