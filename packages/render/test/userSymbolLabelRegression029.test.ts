import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSvg } from '../src/index.js';
import { successorSourceDisplayWithSemanticPorts028 } from '../src/successorSourceDisplay028.js';
import { projectInstalledSourceToSuccessor028 } from '../src/successorSourceProjection028.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';

// C4 revision 5 regression proof (c4-design.md "Reservation in layout", rule
// 8): documents without a reserved user-symbol label keep byte-identical SVG.
// The digests were recorded from the renderer before the reservation landed
// (sequence and ERD fixtures take other display paths and are covered elsewhere).

const fixtures = new URL('../../browser/test/fixtures/acceptance028/', import.meta.url);
const CENTER_ONLY = ['@diagram architecture', '@coralVersion "0.2.9"', '@symbol probe {', '  name "Probe"',
  '  size 60 x 40', '  label center', '  outline ellipse', '  artwork svg """',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path d="M0 0 L24 0 L24 16 Z" fill="#2f6f4f"/></svg>',
  '"""', '}', 'p service', 'a service [symbol: "local.probe"] as "Auth gateway"', 'q service', 'p -> a', 'a -> q',
  'p -> q', ''].join('\n');

const SOURCES029: ReadonlyArray<readonly [string, string]> = [
  ...readdirSync(fixtures).filter((name) => name.endsWith('.coral') && !name.startsWith('uml-sequence') && !name.startsWith('erd-'))
    .sort().map((name) => [name, readFileSync(new URL(name, fixtures), 'utf8')] as const),
  ['center-only-user-symbol', CENTER_ONLY],
];

async function digest029(source: string, direction: 'RIGHT' | 'DOWN'): Promise<string> {
  try {
    const graph = projectInstalledSourceToSuccessor028(source).graph!;
    const { display, semanticInterpretations } = successorSourceDisplayWithSemanticPorts028(graph);
    const laidOut = await layoutGraphForSvg(display, { direction, semanticInterpretations });
    const svg = renderSvg(laidOut, { edgeRoutes: laidOut.edgeRoutes, layoutDirection: direction,
      semanticGraph: display, successorSource: graph });
    return createHash('sha256').update(svg).digest('hex').slice(0, 16);
  } catch (error) {
    return `error: ${(error as Error).message.slice(0, 80)}`;
  }
}

const RECORDED: Record<string, string> = {
  // 0.2.11 ADR D1.1: deterministic BRANDES_KOEPF + compact hifi/DOWN side-captions + batchRouter0211 baseline.
  // 0.2.21 Slice 30: edge-label z-order layer + lowfi organic contours.
  // 0.2.21 review fix: renamed deferred label wrapper attr from data-coral-edge to data-coral-edge-label-owner.
  // 0.2.21 Slice 60: flowchart DOWN spine alignment + uml-class batch routing.
  'architecture-ports.coral RIGHT': '5839a1220b415591',
  'architecture-ports.coral DOWN': '4df7a007ea853250',
  'block-branch.coral RIGHT': '0806a8c6c4250435',
  'block-branch.coral DOWN': '16d2e6b8f06de6c7',
  'block-cycle.coral RIGHT': '892ea25837b5bddd',
  'block-cycle.coral DOWN': '8b4721eba06af7da',
  'block-idle-anchors.coral RIGHT': '610a38120cc3b865',
  'block-idle-anchors.coral DOWN': '610a38120cc3b865',
  'block-ports.coral RIGHT': '044d7cb595fccbdd',
  'block-ports.coral DOWN': 'd2d64a79cec7d251',
  'bpmn-branch.coral RIGHT': 'a5210c945fa7f43a',
  'bpmn-branch.coral DOWN': 'fd62f82731cdb2a8',
  'bpmn-event.coral RIGHT': '9b1e72be750799ca',
  'bpmn-event.coral DOWN': 'a895cc42eccc2fc3',
  'bpmn-loop.coral RIGHT': '6e054ca110e172f5',
  'bpmn-loop.coral DOWN': '7526ed74a6ca1658',
  'flowchart-branch.coral RIGHT': '3065a0f70799948e',
  'flowchart-branch.coral DOWN': '7a528b6a26f44b6d',
  'flowchart-cycle.coral RIGHT': '4311c78497b34648',
  'flowchart-cycle.coral DOWN': 'ed5670c7ca06f102',
  'flowchart-draft.coral RIGHT': 'cdf0842b4cf1a8ce',
  'flowchart-draft.coral DOWN': '7929c9f1bc405106',
  'flowchart-proximity.coral RIGHT': '8675d6570db39957',
  'flowchart-proximity.coral DOWN': '2eb9834ed8c3bc36',
  'uml-class-chain.coral RIGHT': '8c43e8ebe074a40e',
  'uml-class-chain.coral DOWN': '8679c3285d00fcaa',
  'uml-class-crowded.coral RIGHT': 'error: Classifier Document EAST side needs 140px for 6 open triangle heads; has 120px',
  'uml-class-crowded.coral DOWN': '265979e49621e938',
  'uml-class-fork.coral RIGHT': 'f029064b526faed3',
  'uml-class-fork.coral DOWN': '7a365a557ea66c5b',
  'uml-class-mixed-anchors.coral RIGHT': '7ffbc60236d37cc7',
  'uml-class-mixed-anchors.coral DOWN': '7f1f3d0a696f3c3c',
  'uml-class-named.coral RIGHT': '0f903df38fb9266d',
  'uml-class-named.coral DOWN': 'e6087f57e4504bbb',
  'center-only-user-symbol RIGHT': '69ee4e7f50610c5c',
  'center-only-user-symbol DOWN': '8e02ce3bcca29dd5',
};

describe('documents without a reserved user-symbol label are unchanged', () => {
  it.each(SOURCES029.flatMap(([name, source]) => (['RIGHT', 'DOWN'] as const)
    .map((direction) => [`${name} ${direction}`, source, direction] as const)))('%s', async (key, source, direction) => {
    expect(await digest029(source, direction)).toBe(RECORDED[key]);
  });
});
