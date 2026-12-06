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

export const CATALOG_EXAMPLES = [
  {
    id: 'order-service',
    notation: 'architecture',
    name: 'An order, from request to storage',
    description: 'Illustrative service architecture with pinned nodes, unpositioned worker, and commented DLQ scenario.',
    style: 'anemone',
    edition: '0.2.14',
    flagship: true,
    code: `@diagram architecture
@coralVersion "0.2.14"
layout [direction: RIGHT]
client service as "Web app" @ (0, 90) pinned
api service as "Orders API" @ (240, 90) pinned
orders database as "Orders" @ (480, 180) pinned
worker service as "Order worker"
request = client -> api [sync] as "request"
save = api -> orders [data] as "write"
work = api -> worker [async] as "dispatch"
update = worker -> orders [data] as "update"
// dlq queue as "Dead-letter queue"
// deadletter = worker -> dlq [async] as "retry"
// constraint keep_below: node dlq below node worker [gap: 40]`,
  },
  {
    id: 'aiml',
    notation: 'aiml',
    name: 'Model training',
    description: 'Compact AI/ML training and inference pipeline with captioned glyphs.',
    style: 'anemone',
    edition: '0.2.8',
    flagship: true,
    code: `@diagram aiml
dataset dataset [symbol: "aiml-dataset"] as "Dataset"
training training [symbol: "aiml-training"] as "Training"
model model [symbol: "aiml-model"] as "Model"
inference inference [symbol: "aiml-inference"] as "Inference"
datasetTraining = dataset -> training [training]
trainingModel = training -> model [training]
modelInference = model -> inference [inference]`,
  },
  {
    id: 'uml-sequence',
    notation: 'uml-sequence',
    name: 'Sign-in sequence',
    description: 'Ordered messages, scoped activation, alt/else fragment, and note.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: true,
    code: `@diagram uml-sequence
user actor as "User"
app participant as "App"
auth participant as "Auth"
signIn = user -#> app [sync] as "sign in"
verify = app -#> auth [sync] as "verify"
work = activation auth {
  choice = alt "valid" {
    granted = auth -.-> app [return] as "token"
  } else "invalid" {
    denied = auth -.-> app [return] as "denied"
  }
}
notify = app -> user [async] as "result"
note "Passwords are never logged" on auth`,
  },
  {
    id: 'user-symbol',
    notation: 'architecture',
    name: 'Document-local @symbol gateway',
    description: 'Self-contained 0.2.9 custom SVG artwork with typed semantic port.',
    style: 'anemone',
    edition: '0.2.9',
    flagship: true,
    code: `@diagram architecture
@coralVersion "0.2.9"

@symbol gateway {
  name "Gateway"
  size 48 x 48
  outline diamond
  out port [direction: out, anchor: E, label: "Out", maxConnections: 2]
  artwork svg """
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M24 4L44 24L24 44L4 24Z" fill="#157580"/></svg>
"""
}

ingress service [symbol: "local.gateway"] as "Gateway"
api service as "API"
ingress:out -> api`,
  },
  {
    id: 'architecture',
    notation: 'architecture',
    name: 'Service and database',
    description: 'Small application architecture with actor, service, and database.',
    style: 'anemone',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram architecture
user actor as "User"
service service [variant: "api"] as "API service"
database database as "Database"
serviceDatabase = service -> database [data]
userService = user -> service [sync]`,
  },
  {
    id: 'infrastructure',
    notation: 'infrastructure',
    name: 'Cloud infrastructure',
    description: 'Provider-tagged cloud edge, compute, and database topology.',
    style: 'anemone',
    edition: '0.2.14',
    flagship: false,
    code: `@diagram infrastructure
@coralVersion "0.2.14"
users users as "Users"
cdn cdn [provider: "aws", technology: "CloudFront"] as "Edge CDN"
vpc vpc [provider: "aws", technology: "10.0.0.0/16"] as "Production VPC" {
  alb loadBalancer [provider: "aws", technology: "ALB"] as "Load Balancer"
  api container [provider: "aws", technology: "ECS"] as "Orders API"
  db database [provider: "aws", technology: "Aurora"] as "Orders DB"
}
users -> cdn [technology: "HTTPS"] as "browse"
cdn -> vpc.alb as "origin"
vpc.alb -> vpc.api [technology: "HTTP"] as "route"
vpc.api -> vpc.db [data, technology: "SQL"] as "query"`,
  },
  {
    id: 'crows-foot-erd',
    notation: 'erd',
    name: 'Order store schema',
    description: "Customers and orders with typed columns, keys, and Crow's Foot cardinality.",
    style: 'anemone',
    edition: '0.2.14',
    flagship: false,
    code: `@diagram erd
@coralVersion "0.2.14"
customers entity as "Customers" {
  columns {
    id uuid [pk]
    email varchar(255) [uk, not null]
  }
}
orders entity as "Orders" {
  columns {
    id uuid [pk]
    customer_id uuid [fk, not null]
    total decimal(10, 2) [not null]
  }
}
customers ||--o{ orders [firstLabel: "1", secondLabel: "0..*"] as "places"`,
  },
  {
    id: 'flowchart',
    notation: 'flowchart',
    name: 'Request review',
    description: 'Decision flow with start/end terminals and feedback loop.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram flowchart
start terminal [variant: "start"] as "Start"
review process as "Review request"
decision decision as "Approved?"
revise process as "Revise request"
end terminal [variant: "end"] as "Done"
toReview = start -> review [flow]
toDecision = review -> decision [flow]
approved = decision -> end [flow] as "Yes"
changes = decision -> revise [flow] as "No"
resubmit = revise -> decision [flow]`,
  },
  {
    id: 'data-engineering',
    notation: 'data-engineering',
    name: 'Batch pipeline',
    description: 'Source-to-warehouse batch pipeline with quality gate and quarantine.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram data-engineering
source source [symbol: "data-source"] as "Source"
transform transform [symbol: "data-transform"] as "Transform"
quality quality [symbol: "data-quality"] as "Quality gate"
warehouse warehouse [symbol: "data-warehouse"] as "Warehouse"
sink sink [symbol: "data-sink"] as "Quarantine"
sourceTransform = source -> transform [batchFlow]
transformQuality = transform -> quality [batchFlow]
qualityWarehouse = quality -> warehouse [quality] as "Pass"
qualitySink = quality -> sink [quality] as "Fail"`,
  },
  {
    id: 'bpmn',
    notation: 'bpmn',
    name: 'Approve invoice',
    description: 'Compact BPMN approval workflow with events and exclusive gateway.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram bpmn
start startEvent as "Invoice received"
task task [variant: "user"] as "Approve invoice"
gateway exclusiveGateway as "Approved?"
revise task as "Request changes"
end endEvent as "Approved"
toTask = start -> task
toGateway = task -> gateway
toEnd = gateway -> end as "Yes"
toRevise = gateway -> revise as "No"
retry = revise -> gateway`,
  },
  {
    id: 'code',
    notation: 'code',
    name: 'Render call graph',
    description: 'Module, abstract class, function, and static variable containment.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram code
module module [symbol: "code-module"] as "renderer.ts"
renderer class [symbol: "code-class", variant: "abstract"] as "Renderer"
render function [symbol: "code-function"] as "render"
version variable [symbol: "code-variable", variant: "static"] as "version"
moduleClass = module -> renderer [contains]
classRender = renderer -> render [contains]
classVersion = renderer -> version [contains]`,
  },
  {
    id: 'block',
    notation: 'block',
    name: 'Signal path',
    description: 'Functional blocks connected by a directed signal.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram block
producer block as "Producer"
consumer block as "Consumer"
signal = producer -> consumer [flow]`,
  },
  {
    id: 'sketch',
    notation: 'sketch',
    name: 'Idea sketch',
    description: 'Structured planning sketch with cloud, decision, and next step.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram sketch
idea cloud [symbol: "sketch-cloud"] as "Idea"
decision decision [symbol: "sketch-decision"] as "Ready?"
next step [symbol: "sketch-step"] as "Next step"
ideaDecision = idea -> decision [flow]
decisionNext = decision -> next [flow] as "Yes"
decisionIdea = decision -> idea [flow] as "No"`,
  },
  {
    id: 'uml-class',
    notation: 'uml-class',
    name: 'Order model',
    description: 'UML class, interface, and enum with typed members and relationships.',
    style: 'hifi',
    edition: '0.2.8',
    flagship: false,
    code: `@diagram uml-class
order class as "Order" {
  attributes {
    orderId = private attribute id: UUID
  }
}
repository interface as "Repository" {
  operations {
    saveOp = public operation save(order: Order): Void
  }
}
state enum as "State"
orderRepository = order -- repository [realization]
orderState = order -- state [association]`,
  },
  {
    id: 'uml-state',
    notation: 'uml-state',
    name: 'Order lifecycle state',
    description: 'Order fulfillment lifecycle with initial, labeled states, and final transition.',
    style: 'anemone',
    edition: '0.2.17',
    flagship: false,
    code: `@diagram uml-state
@coralVersion "0.2.17"
layout [direction: RIGHT]
start initial
pending state [description: "Awaiting payment"] as "Pending"
paid state [description: "Payment captured"] as "Paid"
shipped state as "Shipped"
done final
start -> pending
pending -> paid as "capture"
paid -> shipped as "dispatch"
shipped -> done`,
  },
];
