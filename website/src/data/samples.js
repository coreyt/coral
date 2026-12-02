// Single source of truth for Section 01 (shared with scripts/generate-diagrams.mjs)
// and Section 03 (Mermaid -> headerless .coral comparison).

export const SURFACE_SOURCES = {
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
    image: './diagrams/architecture-anemone.svg',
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
    image: './diagrams/sequence-hifi.svg',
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
    image: './diagrams/flowchart-lowfi.svg',
    alt: 'Coral flowchart diagram rendered in lowfi style',
  },
  ascii: {
    code: `// Generated via: coral render --format ascii --comment //
@diagram architecture

client service as "Web App"
api service as "Orders API"
orders database as "Orders"
worker service as "Worker"

client -> api as "request"
api -> orders as "write"
api -> worker as "dispatch"`,
    ascii: `// ┌─────────┐  request  ┌────────────┐  write  ┌────────┐
// │ Web App │──────────▶│ Orders API │────────▶│ Orders │
// └─────────┘           └─────┬──────┘         └────────┘
//                             │ dispatch
//                             ▼
//                       ┌────────────┐
//                       │   Worker   │
//                       └────────────┘`,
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
