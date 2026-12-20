import { describe, expect, it } from 'vitest';
import {
  CAMEL_RELATION_MAP_0214,
  KNOWN_RELATIONS_0214,
  editionAdmits0221,
  isContainerKind028,
  parseDocument028,
} from '../src/index.js';
import { HEADER_MANIFEST_028 } from '../src/parser/header-manifest028.js';

function runtimeFor(...editions: Array<'0.2.8' | '0.2.14' | '0.2.17'>) {
  const trustedDigests: Record<string, string> = {};
  for (const ed of editions) {
    for (const entry of Object.values(HEADER_MANIFEST_028[ed] ?? {})) {
      for (const catalog of entry.catalogs) {
        trustedDigests[`${catalog.id}@${catalog.version}`] = catalog.digest;
      }
    }
  }
  return { manifest: HEADER_MANIFEST_028, currentVersion: '0.2.8', trustedDigests };
}

describe('Slice 20 language backbone', () => {
  it('gates 0.2.21 admission strictly by semver >= 0.2.21', () => {
    expect(editionAdmits0221('0.2.8')).toBe(false);
    expect(editionAdmits0221('0.2.14')).toBe(false);
    expect(editionAdmits0221('0.2.17')).toBe(false);
    expect(editionAdmits0221('0.2.20')).toBe(false);
    expect(editionAdmits0221('0.2.21')).toBe(true);
    expect(editionAdmits0221('0.2.22')).toBe(true);
    expect(editionAdmits0221('0.3.0')).toBe(true);
    expect(editionAdmits0221('1.0.0')).toBe(true);
    expect(editionAdmits0221('not-a-version')).toBe(false);
  });

  it('exports isContainerKind028 matching edition and profile gates', () => {
    expect(isContainerKind028('architecture', 'group', false, false)).toBe(true);
    expect(isContainerKind028('architecture', 'systemBoundary', false, false)).toBe(false);
    expect(isContainerKind028('architecture', 'systemBoundary', true, false)).toBe(true);
    expect(isContainerKind028('infrastructure', 'vpc', true, false)).toBe(true);
    expect(isContainerKind028('infrastructure', 'subnet', true, false)).toBe(true);
    expect(isContainerKind028('infrastructure', 'cloud', true, false)).toBe(true);
    expect(isContainerKind028('infrastructure', 'namespace', true, false)).toBe(true);
    expect(isContainerKind028('sketch', 'cloud', true, true)).toBe(false);
    expect(isContainerKind028('uml-state', 'composite', true, false)).toBe(false);
    expect(isContainerKind028('uml-state', 'composite', true, true)).toBe(true);
  });

  it('allows group <id> spatial constraints on non-group containers while rejecting leaf nodes', () => {
    const rt = runtimeFor('0.2.8', '0.2.14', '0.2.17');

    const infra = parseDocument028([
      '@diagram infrastructure',
      '@coralVersion "0.2.14"',
      'net vpc {',
      '  pub subnet {',
      '    api compute',
      '  }',
      '}',
      'constraint pad1: node net.pub.api at the left of group net',
      'constraint pad2: node net.pub.api at the top of group net.pub',
    ].join('\n'), rt);
    expect(infra.syntax.diagnostics.filter((d) => d.code === 'coral.constraint.reference.kind')).toEqual([]);
    expect(infra.syntax.diagnostics).toEqual([]);

    const state = parseDocument028([
      '@diagram uml-state',
      '@coralVersion "0.2.17"',
      'Active composite {',
      '  Idle state',
      '}',
      'constraint pad1: node Active.Idle at the left of group Active',
    ].join('\n'), rt);
    expect(state.syntax.diagnostics.filter((d) => d.code === 'coral.constraint.reference.kind')).toEqual([]);
    expect(state.syntax.diagnostics).toEqual([]);

    const arch = parseDocument028([
      '@diagram architecture',
      '@coralVersion "0.2.14"',
      'sys systemBoundary {',
      '  api service',
      '}',
      'constraint pad1: node sys.api at the left of group sys',
    ].join('\n'), rt);
    expect(arch.syntax.diagnostics.filter((d) => d.code === 'coral.constraint.reference.kind')).toEqual([]);
    expect(arch.syntax.diagnostics).toEqual([]);

    const sketchLeaf = parseDocument028([
      '@diagram sketch',
      '@coralVersion "0.2.14"',
      'c cloud',
      's step',
      'constraint pad1: node s at the left of group c',
    ].join('\n'), rt);
    expect(sketchLeaf.syntax.diagnostics.some((d) => d.code === 'coral.constraint.reference.kind')).toBe(true);
  });

  it('removes unreachable kebab-case entries from KNOWN_RELATIONS_0214 while keeping CAMEL_RELATION_MAP_0214', () => {
    expect(KNOWN_RELATIONS_0214.aiml?.has('data-flow')).toBe(false);
    expect(KNOWN_RELATIONS_0214.aiml?.has('tool-use')).toBe(false);
    expect(KNOWN_RELATIONS_0214.aiml?.has('dataFlow')).toBe(true);
    expect(KNOWN_RELATIONS_0214.aiml?.has('toolUse')).toBe(true);
    expect(CAMEL_RELATION_MAP_0214.aiml).toMatchObject({ dataFlow: 'data-flow', toolUse: 'tool-use' });

    expect(KNOWN_RELATIONS_0214['data-engineering']?.has('batch-flow')).toBe(false);
    expect(KNOWN_RELATIONS_0214['data-engineering']?.has('stream-flow')).toBe(false);
    expect(KNOWN_RELATIONS_0214['data-engineering']?.has('batchFlow')).toBe(true);
    expect(KNOWN_RELATIONS_0214['data-engineering']?.has('streamFlow')).toBe(true);
    expect(CAMEL_RELATION_MAP_0214['data-engineering']).toMatchObject({ batchFlow: 'batch-flow', streamFlow: 'stream-flow' });
  });
});
