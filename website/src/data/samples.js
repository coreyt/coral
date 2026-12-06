// Single source of truth for Section 01 (backed by diagram-sources.js + CLI outputs)
// and Section 03 (Mermaid -> headerless .coral comparison).

import archAnemoneSvg from '../assets/diagrams/architecture-anemone.svg';
import flowchartLowfiSvg from '../assets/diagrams/flowchart-lowfi.svg';
import sequenceHifiSvg from '../assets/diagrams/sequence-hifi.svg';
import { SURFACE_TEXT_SOURCES } from './diagram-sources.js';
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

export const MERMAID_SAMPLES = {
  flowchart: {
    input: `flowchart LR
  A[API Gateway] --> B{Valid token?}
  B -->|Yes| C[(Orders DB)]
  B -->|No| D[401 Unauthorized]`,
    output: `a process as "API Gateway"
b decision as "Valid token?"
c database as "Orders DB"
d terminal as "401 Unauthorized"

a -> b
b -> c as "Yes"
b -> d as "No"`,
  },
  sequence: {
    input: `sequenceDiagram
  Client->>API: POST /orders
  API->>DB: INSERT order
  DB-->>API: 201 Created`,
    output: `client participant as "Client"
api participant as "API"
db participant as "DB"

client -#> api [sync] as "POST /orders"
api -#> db [sync] as "INSERT order"
db -.-> api [return] as "201 Created"`,
  },
  erd: {
    input: `erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ LINE_ITEM : contains`,
    output: `customer entity as "CUSTOMER"
order entity as "ORDER"
line_item entity as "LINE_ITEM"

customer ||--o{ order as "places"
order ||--|{ line_item as "contains"`,
  },
  state: {
    input: `stateDiagram-v2
  [*] --> Draft
  Draft --> Published: approve
  Published --> [*]`,
    output: `start initial
draft state as "Draft"
published state as "Published"
done final

start -> draft
draft -> published as "approve"
published -> done`,
  },
};
