import type { NotationDefinition } from '../types.js';

const leafSymbols0221 = [
  'block-unit', 'block-rounded', 'block-circle', 'block-oval',
  'block-triangle', 'block-diamond', 'block-cylinder', 'block-pill', 'block-note',
];

/** Source-first functional block diagram; canonical rules are still unreviewed. */
export const blockNotation: NotationDefinition = {
  id: 'block', name: 'Block Diagram',
  description: 'Functional blocks and directed connections',
  version: '1.0.0',
  layoutProfile: {
    algorithm: 'layered', direction: 'RIGHT',
    spacing: { nodeNode: 70, edgeNode: 25, layerSpacing: 90 },
    edgeRouting: 'POLYLINE',
    elkOptions: { 'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES' },
  },
  symbols: ['block-unit'],
  symbols0214: [
    'block-rounded', 'block-circle', 'block-oval', 'block-triangle',
    'block-diamond', 'block-cylinder', 'block-pill', 'block-note', 'block-group',
  ],
  edgeStyles: {
    flow: { name: 'Directed connection', targetArrow: 'arrow',
      lineStyle: 'solid', stroke: '#425466', strokeWidth: 1.5 },
  },
  defaultEdgeStyle: 'flow',
  connectionRules: [{ from: 'block-unit', to: ['block-unit'] }],
  connectionRules0221: [
    ...leafSymbols0221.map((from) => ({ from, to: leafSymbols0221, edgeStyle: 'flow' })),
    { from: 'block-group', to: leafSymbols0221, isContainment: true },
  ],
};
