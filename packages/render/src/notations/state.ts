import type { NotationDefinition } from '../types.js';

const stateTargets0221 = [
  'uml-state', 'uml-state-final', 'uml-state-choice', 'uml-state-fork', 'uml-state-join',
  'uml-state-composite', 'uml-state-history', 'uml-state-deep-history',
  'uml-state-entry-point', 'uml-state-exit-point', 'uml-state-terminate',
];

/** Installed source edition for bounded flat UML state character output. */
export const umlStateNotation: NotationDefinition = {
  id: 'uml-state', name: 'UML State', version: '1.0.0',
  description: 'Flat initial, simple state, final and directed transition source edition',
  layoutProfile: {
    algorithm: 'layered', direction: 'RIGHT',
    spacing: { nodeNode: 60, edgeNode: 24, layerSpacing: 90 }, edgeRouting: 'ORTHOGONAL',
  },
  symbols: [],
  symbols0217: [
    'uml-state-initial', 'uml-state', 'uml-state-final', 'uml-state-choice',
    'uml-state-fork', 'uml-state-join', 'uml-state-composite', 'uml-state-note',
  ],
  symbols0221: [
    'uml-state-history', 'uml-state-deep-history', 'uml-state-entry-point',
    'uml-state-exit-point', 'uml-state-terminate', 'uml-state-region',
  ],
  edgeStyles: {
    transition: { name: 'Transition', targetArrow: 'arrow', targetFill: 'open',
      lineStyle: 'solid', stroke: '#475569', strokeWidth: 1.5 },
  },
  edgeStyles0217: {
    annotation: { name: 'Annotation', targetArrow: 'none',
      lineStyle: 'dashed', stroke: '#94a3b8', strokeWidth: 1.2 },
  },
  defaultEdgeStyle: 'transition',
  connectionRules: [],
  connectionRules0221: [
    { from: 'uml-state-initial', to: stateTargets0221, edgeStyle: 'transition', constraints: { maxIncoming: 0, maxOutgoing: 1 } },
    { from: 'uml-state-final', to: [], constraints: { maxOutgoing: 0 } },
    { from: 'uml-state-terminate', to: [], constraints: { maxOutgoing: 0 } },
    ...[
      'uml-state', 'uml-state-choice', 'uml-state-fork', 'uml-state-join',
      'uml-state-composite', 'uml-state-history', 'uml-state-deep-history',
      'uml-state-entry-point', 'uml-state-exit-point',
    ].map((from) => ({ from, to: stateTargets0221, edgeStyle: 'transition' })),
    { from: 'uml-state-note', to: ['uml-state-initial', ...stateTargets0221, 'uml-state-region', 'uml-state-note'], edgeStyle: 'annotation' },
  ],
};
