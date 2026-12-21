import { describe, expect, it } from 'vitest';
import {
  HEADER_MANIFEST_028,
  parseDocument028,
  type HeaderRuntime028,
} from '../src/index.js';

function buildRuntime(): HeaderRuntime028 {
  const trustedDigests: Record<string, string> = {};
  for (const edition of Object.values(HEADER_MANIFEST_028)) {
    for (const entry of Object.values(edition)) {
      for (const catalog of entry.catalogs) {
        trustedDigests[`${catalog.id}@${catalog.version}`] = catalog.digest;
      }
    }
  }
  return { manifest: HEADER_MANIFEST_028, currentVersion: '0.2.8', trustedDigests };
}

const runtime = buildRuntime();
const read = (source: string) => parseDocument028(source, runtime);
const allDiagnostics = (source: string) => {
  const doc = read(source);
  return [...doc.header.diagnostics, ...doc.syntax.diagnostics];
};

describe('Unpinned and under-pinned single-line fix diagnostics (Coral 0.2.22)', () => {
  it('preserves effectiveCoralVersion = 0.2.8 for unpinned documents', () => {
    const doc = read('@diagram flowchart\nstart terminal\nreview process\nstart -> review\n');
    expect(doc.header.diagnostics).toEqual([]);
    expect(doc.syntax.diagnostics).toEqual([]);
    expect(doc.header.header?.effectiveCoralVersion).toBe('0.2.8');
  });

  it('suggests adding @coralVersion "0.2.21" for unpinned @diagram infrastructure and changing it when pinned, while keeping unknown types generic', () => {
    const unpinned = read('@diagram infrastructure\nweb compute as "Web"\n');
    const unpinnedDiag = unpinned.header.diagnostics.find((d) => d.code === 'header.diagram.unsupported');
    expect(unpinnedDiag?.message).toContain('Add @coralVersion "0.2.21" after @diagram infrastructure');

    const pinned = read('@diagram infrastructure\n@coralVersion "0.2.8"\nweb compute as "Web"\n');
    const pinnedDiag = pinned.header.diagnostics.find((d) => d.code === 'header.diagram.unsupported');
    expect(pinnedDiag?.message).toContain('Change @coralVersion to "0.2.21"');
    expect(pinnedDiag?.message).not.toContain('add @coralVersion');
    expect(pinnedDiag?.message).not.toContain('Add @coralVersion');

    const unknown = read('@diagram notARealType\na node\n');
    const unknownDiag = unknown.header.diagnostics.find((d) => d.code === 'header.diagram.unsupported');
    expect(unknownDiag?.message).toBe('Unknown diagram type notARealType.');
  });

  it('suggests adding @coralVersion for unpinned @diagram erd and changing @coralVersion for explicit 0.2.8 @diagram erd', () => {
    const unpinned = read('@diagram erd\nusers entity\n');
    const unpinnedDiag = unpinned.header.diagnostics.find((d) => d.code === 'header.diagram.disabled');
    expect(unpinnedDiag?.message).toContain('Add @coralVersion "0.2.21" after @diagram erd');

    const pinned = read('@diagram erd\n@coralVersion "0.2.8"\nusers entity\n');
    const pinnedDiag = pinned.header.diagnostics.find((d) => d.code === 'header.diagram.disabled');
    expect(pinnedDiag?.message).toContain('Change @coralVersion to "0.2.21"');
    expect(pinnedDiag?.message).not.toContain('Add @coralVersion');
  });

  it('distinguishes unpinned vs pinned @symbol edition diagnostics', () => {
    const unpinned = read('@diagram architecture\n@symbol badge {\n  name "Badge"\n}\na service\n');
    const uDiag = unpinned.header.diagnostics.find((d) => d.code === 'coral.symbol.local.edition');
    expect(uDiag?.message).toContain('add @coralVersion "0.2.21" after @diagram architecture');
    expect(uDiag?.message).toContain('"0.2.9"');

    const pinned = read('@diagram architecture\n@coralVersion "0.2.8"\n@symbol badge {\n  name "Badge"\n}\na service\n');
    const pDiag = pinned.header.diagnostics.find((d) => d.code === 'coral.symbol.local.edition');
    expect(pDiag?.message).toContain('change @coralVersion to "0.2.21"');
    expect(pDiag?.message).not.toContain('add @coralVersion');
  });

  it('suggests adding vs changing @coralVersion for post-0.2.8 node fields while leaving unknown fields untouched', () => {
    for (const [field, val] of [
      ['technology', '"Go"'],
      ['description', '"Primary API"'],
      ['provider', '"aws"'],
      ['style', '"blue"'],
    ] as const) {
      const unpinnedDiags = allDiagnostics(`@diagram architecture\na service [${field}: ${val}]\n`);
      const uDiag = unpinnedDiags.find((d) => d.code === 'coral.syntax.node.field.unknown');
      expect(uDiag?.message, field).toContain('add @coralVersion "0.2.21"');

      const pinnedDiags = allDiagnostics(`@diagram architecture\n@coralVersion "0.2.9"\na service [${field}: ${val}]\n`);
      const pDiag = pinnedDiags.find((d) => d.code === 'coral.syntax.node.field.unknown');
      expect(pDiag?.message, `pinned:${field}`).toContain('change @coralVersion to "0.2.21"');
      expect(pDiag?.message, `pinned:${field}`).not.toContain('add @coralVersion');
    }

    const unknown = allDiagnostics('@diagram architecture\na service [weight: "heavy"]\n');
    const unknownDiag = unknown.find((d) => d.code === 'coral.syntax.node.field.unknown');
    expect(unknownDiag?.message).toBe('Unknown node field: weight');
  });

  it('suggests adding vs changing @coralVersion for post-0.2.8 edge fields while leaving unknown fields like weight untouched', () => {
    for (const field of ['technology', 'description', 'firstLabel', 'secondLabel'] as const) {
      const uDiags = allDiagnostics(`@diagram architecture\na service\nb database\na -> b [${field}: "SQL"]\n`);
      const uDiag = uDiags.find((d) => d.code === 'coral.syntax.bracket.unknown-field');
      expect(uDiag?.message, field).toContain('add @coralVersion "0.2.21"');

      const pDiags = allDiagnostics(`@diagram architecture\n@coralVersion "0.2.8"\na service\nb database\na -> b [${field}: "SQL"]\n`);
      const pDiag = pDiags.find((d) => d.code === 'coral.syntax.bracket.unknown-field');
      expect(pDiag?.message, `pinned:${field}`).toContain('change @coralVersion to "0.2.21"');
      expect(pDiag?.message, `pinned:${field}`).not.toContain('add @coralVersion');
    }

    const unknown = allDiagnostics('@diagram architecture\na service\nb database\na -> b [weight: "heavy"]\n');
    const unknownDiag = unknown.find((d) => d.code === 'coral.syntax.bracket.unknown-field');
    expect(unknownDiag?.message).toBe('Unknown edge field: weight');
  });

  it('suggests changing @coralVersion to "0.2.21" for provider: "k8s" in 0.2.14 and 0.2.17 while keeping truly unknown providers generic', () => {
    for (const edition of ['0.2.14', '0.2.17'] as const) {
      const diags = allDiagnostics(`@diagram infrastructure\n@coralVersion "${edition}"\neks cluster [provider: "k8s"]\n`);
      const diag = diags.find((d) => d.code === 'coral.infrastructure.provider.unknown');
      expect(diag?.message, edition).toContain('change @coralVersion to "0.2.21"');
      expect(diag?.message, edition).not.toContain('add @coralVersion');
    }

    const bad = allDiagnostics('@diagram infrastructure\n@coralVersion "0.2.14"\neks cluster [provider: "oracle"]\n');
    const badDiag = bad.find((d) => d.code === 'coral.infrastructure.provider.unknown');
    expect(badDiag?.message).toBe('Unknown cloud provider: oracle (expected aws, azure, gcp, or generic)');
  });

  it('suggests @coralVersion "0.2.21" and @diagram erd for Crow\'s Foot connectors in non-erd editions before 0.2.14', () => {
    for (const connector of ['||--o{', '||-.-|{', '}o--||'] as const) {
      const uDiags = allDiagnostics(`@diagram architecture\na service\nb database\na ${connector} b\n`);
      const uDiag = uDiags.find((d) => d.code === 'coral.syntax.connector.invalid');
      expect(uDiag?.message, connector).toContain('add @coralVersion "0.2.21"');
      expect(uDiag?.message, connector).toContain('and use @diagram erd');

      const pDiags = allDiagnostics(`@diagram architecture\n@coralVersion "0.2.9"\na service\nb database\na ${connector} b\n`);
      const pDiag = pDiags.find((d) => d.code === 'coral.syntax.connector.invalid');
      expect(pDiag?.message, `pinned:${connector}`).toContain('change @coralVersion to "0.2.21"');
      expect(pDiag?.message, `pinned:${connector}`).toContain('and use @diagram erd');
      expect(pDiag?.message, `pinned:${connector}`).not.toContain('add @coralVersion');
    }
  });

  it('suggests @coralVersion "0.2.21" for uml-class classifier modifiers, enum literals, member modifiers, untyped attributes, and symmetric visibility', () => {
    // Classifier modifiers in uml-class: unpinned vs pinned
    for (const [editionLine, expectedHint, forbiddenHint] of [
      ['', 'add @coralVersion "0.2.21" after @diagram uml-class', 'change @coralVersion'],
      ['@coralVersion "0.2.14"\n', 'change @coralVersion to "0.2.21"', 'add @coralVersion'],
      ['@coralVersion "0.2.17"\n', 'change @coralVersion to "0.2.21"', 'add @coralVersion'],
    ] as const) {
      for (const mod of ['abstract', 'static'] as const) {
        const diags = allDiagnostics(`@diagram uml-class\n${editionLine}Base class [${mod}]\n`);
        const diag = diags.find((d) => d.code === 'coral.syntax.node.field.invalid');
        expect(diag?.message, `${editionLine}:${mod}`).toContain(expectedHint);
        expect(diag?.message, `${editionLine}:${mod}`).not.toContain(forbiddenHint);
      }

      const enumDiags = allDiagnostics(`@diagram uml-class\n${editionLine}Status enum {\n  literals {\n    OPEN\n  }\n}\n`);
      const enumDiag = enumDiags.find((d) => d.code === 'coral.syntax.node.body.invalid');
      expect(enumDiag?.message, `${editionLine}:enum`).toContain(expectedHint);
      expect(enumDiag?.message, `${editionLine}:enum`).not.toContain(forbiddenHint);

      // Trailing member modifiers on attributes and operations
      for (const mod of ['readonly', 'static', 'abstract', 'derived'] as const) {
        const attrMod = allDiagnostics(`@diagram uml-class\n${editionLine}E class {\n  attributes {\n    + x: Int [${mod}]\n  }\n}\n`);
        const attrDiag = attrMod.find((d) => d.code === 'coral.syntax.statement.trailing');
        expect(attrDiag?.message, `${editionLine}:attr:${mod}`).toContain(expectedHint);

        const opMod = allDiagnostics(`@diagram uml-class\n${editionLine}E class {\n  operations {\n    + run(): Void [${mod}]\n  }\n}\n`);
        const opDiag = opMod.find((d) => d.code === 'coral.syntax.statement.trailing');
        expect(opDiag?.message, `${editionLine}:op:${mod}`).toContain(expectedHint);
      }

      // Omitted attribute type (+ id)
      const untyped = allDiagnostics(`@diagram uml-class\n${editionLine}E class {\n  attributes {\n    + id\n  }\n}\n`);
      const untypedDiag = untyped.find((d) => d.code === 'coral.uml.member.invalid');
      expect(untypedDiag?.message, `${editionLine}:untyped`).toContain(expectedHint);
    }

    // Symmetric visibility (-, #, ~) in < 0.2.14
    for (const vis of ['-', '#', '~'] as const) {
      const uVis = allDiagnostics(`@diagram uml-class\nE class {\n  attributes {\n    ${vis} id: Int\n  }\n}\n`);
      const uVisDiag = uVis.find((d) => d.code === 'coral.uml.member.invalid');
      expect(uVisDiag?.message, `unpinned:${vis}`).toContain('add @coralVersion "0.2.21" after @diagram uml-class');

      const pVis = allDiagnostics(`@diagram uml-class\n@coralVersion "0.2.9"\nE class {\n  attributes {\n    ${vis} id: Int\n  }\n}\n`);
      const pVisDiag = pVis.find((d) => d.code === 'coral.uml.member.invalid');
      expect(pVisDiag?.message, `pinned:${vis}`).toContain('change @coralVersion to "0.2.21"');
      expect(pVisDiag?.message, `pinned:${vis}`).not.toContain('add @coralVersion');
    }

    // Negative checks: member-only modifiers ([readonly], [derived]) or non-uml-class profiles must NOT get misleading 0.2.21 classifier-modifier hint
    for (const src of [
      '@diagram uml-class\nE class [readonly]\n',
      '@diagram uml-class\nE class [derived]\n',
      '@diagram architecture\na service [abstract]\n',
      '@diagram flowchart\na process [static]\n',
    ]) {
      const diags = allDiagnostics(src);
      const diag = diags.find((d) => d.code === 'coral.syntax.node.field.invalid');
      expect(diag?.message, src).toBe('A node bracket field must be a keyed value');
    }
  });

  it('suggests adding vs changing @coralVersion for uml-sequence wildcard * lost/found messages before 0.2.21', () => {
    for (const [editionLine, expectedHint, forbiddenHint] of [
      ['', 'add @coralVersion "0.2.21" after @diagram uml-sequence', 'change @coralVersion'],
      ['@coralVersion "0.2.17"\n', 'change @coralVersion to "0.2.21"', 'add @coralVersion'],
    ] as const) {
      for (const msg of ['c -> * as "Dropped"', '* -> c as "External"'] as const) {
        const diags = allDiagnostics(`@diagram uml-sequence\n${editionLine}c participant\n${msg}\n`);
        const diag = diags.find((d) => d.code === 'coral.syntax.token.invalid');
        expect(diag?.message, `${editionLine}:${msg}`).toContain(expectedHint);
        expect(diag?.message, `${editionLine}:${msg}`).not.toContain(forbiddenHint);
      }
    }
  });

  it('suggests @coralVersion "0.2.21" with exact codes and scope hints for uml-state composite, region, and behaviors syntax', () => {
    const compositeDiags = allDiagnostics('@diagram uml-state\nActive composite as "Active" {\n  Idle state\n}\n');
    expect(compositeDiags.find((d) => d.code === 'coral.syntax.node.body.invalid')?.message)
      .toContain('add @coralVersion "0.2.21" after @diagram uml-state');

    for (const [editionLine, expectedHint, forbiddenHint] of [
      ['', 'add @coralVersion "0.2.21" after @diagram uml-state', 'change @coralVersion'],
      ['@coralVersion "0.2.17"\n', 'change @coralVersion to "0.2.21"', 'add @coralVersion'],
    ] as const) {
      const behaviorDiags = allDiagnostics(`@diagram uml-state\n${editionLine}Active state {\n  behaviors {\n    entry "start()"\n  }\n}\n`);
      const bDiag = behaviorDiags.find((d) => d.code === 'coral.syntax.node.body.invalid');
      expect(bDiag?.message, editionLine).toContain(expectedHint);
      expect(bDiag?.message, editionLine).not.toContain(forbiddenHint);

      const regionInGroup = allDiagnostics(`@diagram uml-state\n${editionLine}Super group {\n  region "Net" {\n    Idle state\n  }\n}\n`);
      const rgDiag = regionInGroup.find((d) => d.code === 'coral.state.region.scope');
      expect(rgDiag?.message, `${editionLine}:region`).toContain(expectedHint);
      expect(rgDiag?.message, `${editionLine}:region`).not.toContain(forbiddenHint);
    }

    const regionInComposite0217 = allDiagnostics('@diagram uml-state\n@coralVersion "0.2.17"\nSuper composite {\n  r1 = region "Net" {\n    Idle state\n  }\n}\n');
    const rcDiag = regionInComposite0217.find((d) => d.code === 'coral.state.region.scope');
    expect(rcDiag?.message).toContain('change @coralVersion to "0.2.21"');
    expect(rcDiag?.message).not.toContain('add @coralVersion');

    // Top-level behaviors/region hints also mention required container scope
    const topBehaviors = allDiagnostics('@diagram uml-state\nbehaviors {\n  entry "x"\n}\n');
    const tbDiag = topBehaviors.find((d) => d.code === 'coral.state.behaviors.scope');
    expect(tbDiag?.message).toContain('inside a state, composite, or group');
    expect(tbDiag?.message).toContain('add @coralVersion "0.2.21" after @diagram uml-state');

    const topRegion = allDiagnostics('@diagram uml-state\nregion "Net" {\n  Idle state\n}\n');
    const trDiag = topRegion.find((d) => d.code === 'coral.state.region.scope');
    expect(trDiag?.message).toContain('inside a composite or group');
    expect(trDiag?.message).toContain('add @coralVersion "0.2.21" after @diagram uml-state');
  });

  it('suggests adding vs changing @coralVersion for 0.2.9 port fields (label, maxConnections) in unpinned and 0.2.8 docs', () => {
    for (const portField of ['label: "HTTPS"', 'maxConnections: 4'] as const) {
      const uDiags = allDiagnostics(`@diagram architecture\na service {\n  p port [direction: out, ${portField}]\n}\n`);
      const uDiag = uDiags.find((d) => d.code === 'coral.syntax.port.field.invalid');
      expect(uDiag?.message, portField).toContain('add @coralVersion "0.2.21"');

      const pDiags = allDiagnostics(`@diagram architecture\n@coralVersion "0.2.8"\na service {\n  p port [direction: out, ${portField}]\n}\n`);
      const pDiag = pDiags.find((d) => d.code === 'coral.syntax.port.field.invalid');
      expect(pDiag?.message, `pinned:${portField}`).toContain('change @coralVersion to "0.2.21"');
      expect(pDiag?.message, `pinned:${portField}`).not.toContain('add @coralVersion');
    }

    const bareVal = allDiagnostics('@diagram architecture\na service {\n  p port [direction: out, label: HTTPS]\n}\n');
    const bareDiag = bareVal.find((d) => d.code === 'coral.syntax.port.field.unknown');
    expect(bareDiag?.message).toContain('add @coralVersion "0.2.21"');

    const unknownPortField = allDiagnostics('@diagram architecture\na service {\n  p port [direction: out, bogus: foo]\n}\n');
    const unknownDiag = unknownPortField.find((d) => d.code === 'coral.syntax.port.field.unknown');
    expect(unknownDiag?.message).toBe('Unknown port field: bogus');
  });
});
