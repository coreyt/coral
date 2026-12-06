import aimlSvg from '../assets/diagrams/example-aiml.svg';
import architectureSvg from '../assets/diagrams/example-architecture.svg';
import blockSvg from '../assets/diagrams/example-block.svg';
import bpmnSvg from '../assets/diagrams/example-bpmn.svg';
import codeSvg from '../assets/diagrams/example-code.svg';
import crowsFootErdSvg from '../assets/diagrams/example-crows-foot-erd.svg';
import dataEngineeringSvg from '../assets/diagrams/example-data-engineering.svg';
import flowchartSvg from '../assets/diagrams/example-flowchart.svg';
import infrastructureSvg from '../assets/diagrams/example-infrastructure.svg';
import orderServiceSvg from '../assets/diagrams/example-order-service.svg';
import sketchSvg from '../assets/diagrams/example-sketch.svg';
import umlClassSvg from '../assets/diagrams/example-uml-class.svg';
import umlSequenceSvg from '../assets/diagrams/example-uml-sequence.svg';
import umlStateSvg from '../assets/diagrams/example-uml-state.svg';
import userSymbolSvg from '../assets/diagrams/example-user-symbol.svg';
import { CATALOG_EXAMPLES } from './diagram-sources.js';

const SVG_BY_ID = {
  'order-service': orderServiceSvg,
  aiml: aimlSvg,
  'uml-sequence': umlSequenceSvg,
  'user-symbol': userSymbolSvg,
  architecture: architectureSvg,
  infrastructure: infrastructureSvg,
  'crows-foot-erd': crowsFootErdSvg,
  flowchart: flowchartSvg,
  'data-engineering': dataEngineeringSvg,
  bpmn: bpmnSvg,
  code: codeSvg,
  block: blockSvg,
  sketch: sketchSvg,
  'uml-class': umlClassSvg,
  'uml-state': umlStateSvg,
};

export const EXAMPLE_CARDS = CATALOG_EXAMPLES.map((entry) => ({
  ...entry,
  image: SVG_BY_ID[entry.id],
}));
