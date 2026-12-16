// Node-safe pure .coral diagram sources (zero .svg imports)
// Shared between scripts/generate-diagrams.mjs and browser modules.

export const HERO_ORDER_SERVICE_BASELINE = `@diagram architecture

client service as "Web App" @ (12, 74) pinned
api service as "Orders API" @ (178, 74) pinned
db database as "Orders DB" @ (376, 18) pinned
worker service as "Worker" @ (376, 118) pinned

client -> api as "POST /orders"
api -> db as "writes"
api -> worker as "enqueues"
worker -> db as "updates"`;

export const HERO_ORDER_SERVICE_REFLOW = `@diagram architecture

client service as "Web App" @ (12, 74) pinned
api service as "Orders API" @ (178, 74) pinned
db database as "Orders DB" @ (376, 18) pinned
worker service as "Worker" @ (376, 118) pinned
dlq queue as "Dead-Letter Queue"

client -> api as "POST /orders"
api -> db as "writes"
api -> worker as "enqueues"
worker -> db as "updates"
worker -> dlq as "max retries"
constraint dlq_below: node dlq below node worker`;

export const SURFACE_TEXT_SOURCES = {
  arch: {
    code: `@diagram architecture
@coralVersion "0.2.14"
layout [direction: RIGHT]

client person as "Customer"
platform systemBoundary as "Order Platform" {
  api container [technology: "Go"] as "Orders API"
  orders database [technology: "Postgres"] as "Orders DB"
  worker container [technology: "Go"] as "Worker"
}

client -> platform.api as "HTTPS"
platform.api -> platform.orders [data] as "writes"
platform.api -> platform.worker as "enqueues"`,
    alt: 'Coral architecture diagram rendered in Anemone style',
  },
  sequence: {
    code: `@diagram uml-sequence

client participant as "Web App"
api participant as "Orders API"
db participant as "Orders DB"

client -#> api [sync] as "POST /orders"
api -#> db [sync] as "INSERT order"
db -.-> api [return] as "201 Created"
api -.-> client [return] as "order_id"`,
    alt: 'Coral UML sequence diagram rendered in hifi style',
  },
  flowchart: {
    code: `@diagram flowchart
layout [direction: RIGHT]

start terminal as "Request"
auth decision as "Valid token?"
route process as "Orders API"
deny terminal as "401 Denied"

start -> auth
auth -> route as "Yes"
auth -> deny as "No"`,
    alt: 'Coral flowchart diagram rendered in lowfi style',
  },
  ascii: {
    code: `@diagram architecture

client service as "Web App"
api service as "Orders API"
orders database as "Orders"
worker service as "Worker"

client -> api as "request"
api -> orders as "write"
api -> worker as "dispatch"`,
    commentHeader: '// Generated via: coral render --format ascii --profile comment --comment slash',
  },
};

export const MCP_STAGE3_SOURCE = `@diagram architecture
layout [algorithm: layered, direction: RIGHT, nodeNode: 48, layerSpacing: 72]

client service as "Web App" @ (24, 96) pinned
api service as "Orders API" @ (220, 96) pinned
orders database as "Orders DB" @ (460, 16) pinned
worker service as "Order Worker"
idempotency database as "Idempotency Cache"

client -> api [sync] as "POST /orders"
api -> orders [data] as "writes"
api -> worker as "enqueues"
worker -> orders [data] as "updates"
api -> idempotency [data] as "check key"
worker -> idempotency [data] as "record"`;

export const LEARN_PENETRATION_SOURCE = `@diagram architecture
a service as "A" @ (0, 0) pinned
c service as "C" @ (220, 0) pinned
b service as "B" @ (440, 0) pinned
e1 = a -> b
route edge e1 {
  w1 = waypoint at (260, 26)
}`;

export const MERMAID_SAMPLE_INPUTS = {
  flowchart: {
    input: `flowchart LR
  A[API Gateway] --> B{Valid token?}
  B -->|Yes| C[(Orders DB)]
  B -->|No| D[401 Unauthorized]`,
    convertArgs: ['--flowchart-target', 'block', '--strict'],
    notation: 'block',
  },
  sequence: {
    input: `sequenceDiagram
  Client->>API: POST /orders
  API->>DB: INSERT order
  DB-->>API: 201 Created`,
    convertArgs: ['--strict'],
    notation: 'uml-sequence',
  },
  erd: {
    input: `erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ LINE_ITEM : contains`,
    convertArgs: ['--strict'],
    notation: 'erd',
  },
  state: {
    input: `stateDiagram-v2
  [*] --> Draft
  Draft --> Published: approve
  Published --> [*]`,
    convertArgs: ['--strict'],
    notation: 'uml-state',
  },
};

export { CATALOG_EXAMPLES } from './generated-catalog.js';
