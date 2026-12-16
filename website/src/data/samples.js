// Single source of truth for Section 01 (backed by diagram-sources.js + CLI outputs)
// and Section 03 (Mermaid -> CLI-generated .coral comparison).

import archAnemoneSvg from '../assets/diagrams/architecture-anemone.svg';
import flowchartLowfiSvg from '../assets/diagrams/flowchart-lowfi.svg';
import sequenceHifiSvg from '../assets/diagrams/sequence-hifi.svg';
import { SURFACE_TEXT_SOURCES } from './diagram-sources.js';
import { GENERATED_MERMAID_SAMPLES } from './generated-mermaid-samples.js';
import { GENERATED_TEXT_FIXTURES } from './generated-text-fixtures.js';

export const SURFACE_SOURCES = {
  arch: {
    code: SURFACE_TEXT_SOURCES.arch.code,
    image: archAnemoneSvg,
    alt: SURFACE_TEXT_SOURCES.arch.alt,
  },
  sequence: {
    code: SURFACE_TEXT_SOURCES.sequence.code,
    image: sequenceHifiSvg,
    alt: SURFACE_TEXT_SOURCES.sequence.alt,
  },
  flowchart: {
    code: SURFACE_TEXT_SOURCES.flowchart.code,
    image: flowchartLowfiSvg,
    alt: SURFACE_TEXT_SOURCES.flowchart.alt,
  },
  ascii: {
    code: `${SURFACE_TEXT_SOURCES.ascii.commentHeader}\n${SURFACE_TEXT_SOURCES.ascii.code}`,
    ascii: GENERATED_TEXT_FIXTURES.homeAsciiComment,
  },
};

export const MERMAID_SAMPLES = Object.fromEntries(
  Object.entries(GENERATED_MERMAID_SAMPLES).map(([key, sample]) => [
    key,
    {
      input: sample.input,
      output: sample.output,
      notation: sample.notation,
      targetLabel: sample.targetLabel,
      diagnosticSummary: sample.diagnosticSummary,
    },
  ]),
);
