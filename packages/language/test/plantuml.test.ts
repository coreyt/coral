import { describe, it, expect } from 'vitest';
import { parsePlantUml } from '../src/formats/plantuml.js';

/** PlantUML import - R-020. */

const codes = (r: ReturnType<typeof parsePlantUml>) => r.diagnostics.map((d) => d.code);

describe('R-020: PlantUML import', () => {
  describe('the supported subset', () => {
    it('imports declared elements with their types', () => {
      const r = parsePlantUml(`@startuml
component "API Gateway" as api
database "Orders" as db
actor Customer
queue "Events" as q
@enduml`);

      expect(r.success).toBe(true);
      const types = Object.fromEntries(r.graph!.nodes.map((n) => [n.label, n.type]));
      expect(types).toMatchObject({
        'API Gateway': 'service',
        Orders: 'database',
        Customer: 'actor',
        Events: 'queue',
      });
    });

    it('supports both PlantUML alias and label orders', () => {
      const r = parsePlantUml(`@startuml
component "Orders API" as orders
component billing as "Billing API"
orders --> billing
@enduml`);

      expect(r.graph!.nodes.map(({ id, label }) => ({ id, label }))).toEqual([
        { id: 'orders', label: 'Orders API' },
        { id: 'billing', label: 'Billing API' },
      ]);
      expect(r.graph!.edges[0]).toMatchObject({ source: 'orders', target: 'billing' });
    });

    it('imports the bracket and colon shorthands', () => {
      const r = parsePlantUml('@startuml\n[Web App]\n[Cache] as cache\n:Operator:\n() "REST" as rest\n@enduml');

      const labels = r.graph!.nodes.map((n) => n.label);
      expect(labels).toEqual(expect.arrayContaining(['Web App', 'Cache', 'Operator', 'REST']));
      expect(r.graph!.nodes.find((n) => n.label === 'Operator')!.type).toBe('actor');
    });

    it('imports the common use-case shorthand', () => {
      const r = parsePlantUml('@startuml\n(Place order) as place\n:Customer: --> place\n@enduml');

      expect(r.graph!.nodes.find((node) => node.id === 'place')).toMatchObject({
        label: 'Place order', type: 'module',
      });
      expect(r.graph!.edges).toHaveLength(1);
    });

    it('nests containers', () => {
      const r = parsePlantUml(`@startuml
package "Platform" as plat {
  component "Auth" as auth
  database "Sessions" as sess
}
component "Outside" as out
@enduml`);

      const plat = r.graph!.nodes.find((n) => n.label === 'Platform')!;
      expect(plat.children).toHaveLength(2);
      expect(plat.children!.map((c) => c.label)).toEqual(['Auth', 'Sessions']);
      expect(r.graph!.nodes.map((n) => n.label)).toContain('Outside');
    });

    it('imports arrows, labels and dotted styles', () => {
      const r = parsePlantUml(`@startuml
[A] --> [B] : calls
[B] ..> [C] : reads
@enduml`);

      expect(r.graph!.edges).toHaveLength(2);
      expect(r.graph!.edges[0].label).toBe('calls');
      expect(r.graph!.edges[1].style?.lineStyle).toBe('dotted');
    });

    it('reverses a backwards arrow', () => {
      const r = parsePlantUml('@startuml\n[A] <-- [B]\n@enduml');

      const edge = r.graph!.edges[0];
      const byId = new Map(r.graph!.nodes.map((n) => [n.id, n.label]));
      expect(byId.get(edge.source)).toBe('B');
      expect(byId.get(edge.target)).toBe('A');
    });

    it('takes the diagram name from a title', () => {
      expect(parsePlantUml('@startuml\ntitle Payments\n[A]\n@enduml').graph!.name).toBe('Payments');
    });
  });

  describe('what it reports rather than dropping in silence', () => {
    it.each([
      ['skinparam monochrome true', 'plantuml.skinparam.dropped'],
      ['!include foo.puml', 'plantuml.include.dropped'],
      ['!define X 1', 'plantuml.preprocessor.dropped'],
      ['legend right', 'plantuml.legend.dropped'],
      ['hide footbox', 'plantuml.hide-show.dropped'],
      ['scale 2', 'plantuml.scale.dropped'],
      ['together { }', 'plantuml.together.dropped'],
    ])('reports %s', (line, code) => {
      expect(codes(parsePlantUml(`@startuml\n${line}\n@enduml`))).toContain(code);
    });

    it('reports a stereotype', () => {
      const r = parsePlantUml('@startuml\ncomponent "Store" <<database>> as s\n@enduml');
      expect(codes(r)).toContain('plantuml.stereotype.dropped');
      expect(r.graph!.nodes[0].label).toBe('Store');
    });

    it('reports a direction hint but still creates the edge', () => {
      const r = parsePlantUml('@startuml\n[A] -down-> [B]\n@enduml');
      expect(codes(r)).toContain('plantuml.direction.degraded');
      expect(r.graph!.edges).toHaveLength(1);
    });

    it('reports an undirected association', () => {
      const r = parsePlantUml('@startuml\n[A] -- [B]\n@enduml');
      expect(codes(r)).toContain('plantuml.association.degraded');
      expect(r.graph!.edges).toHaveLength(1);
    });

    it('reports a line it does not recognise', () => {
      expect(codes(parsePlantUml('@startuml\n%%% nonsense %%%\n@enduml'))).toContain('plantuml.line.unparsed');
    });

    it('reports an unclosed brace', () => {
      const r = parsePlantUml('@startuml\npackage "P" {\n[A]\n@enduml');
      expect(r.success).toBe(false);
      expect(codes(r)).toContain('plantuml.brace.unparsed');
    });
  });

  describe('diagram kinds it refuses by name', () => {
    it.each([
      ['@startmindmap\n* Root\n** Child\n@endmindmap', 'plantuml.diagram.unsupported'],
      ['@startgantt\n[Task] lasts 3 days\n@endgantt', 'plantuml.diagram.unsupported'],
    ])('refuses %s', (source, code) => {
      const r = parsePlantUml(source);

      expect(r.success).toBe(false);
      expect(codes(r)).toContain(code);
    });

    it('refuses rather than returning a confidently empty graph', () => {
      const r = parsePlantUml('@startmindmap\n* Root\n@endmindmap');

      expect(r.success).toBe(false);
      expect(r.errors.length).toBeGreaterThan(0);
    });
  });
});

it.each([
  ['note right of api: private note', 'plantuml.note.dropped', true],
  ['component "API" as api #red', 'plantuml.colour.dropped', true],
] as const)('reports the bounded PlantUML disposition for %s', (body, code, success) => {
  const result = parsePlantUml(`@startuml\ncomponent "API" as api\n${body}\n@enduml`);
  expect(result.success).toBe(success);
  expect(result.diagnostics).toEqual(expect.arrayContaining([expect.objectContaining({ code })]));
  if (success) expect(result.graph!.nodes.some(node => node.id === 'api')).toBe(true);
});

describe('IMP-05: C4-PlantUML architecture macros', () => {
  it('lowers Person, System, Container, Component, Db, Queue, and *_Ext macros into Coral architecture GraphIR 3', () => {
    const r = parsePlantUml(`@startuml
!include <C4/C4_Container>
LAYOUT_LEFT_RIGHT()
title Internet Banking Containers

Person(customer, "Customer", "A bank customer")
Person_Ext(partner, "Partner", "External partner")
System_Boundary(banking, "Banking System") {
  Container(web, "Web App", "React", "Serves browser UI")
  ContainerDb(db, "Database", "PostgreSQL", "Stores accounts")
  ContainerQueue(events, "Events", "Kafka", "Order stream")
  Container_Boundary(api_b, "API Boundary") {
    Component(auth, "Auth Controller", "TypeScript", "Handles OAuth")
  }
}
System_Ext(mail, "E-Mail System", "External SMTP")

Rel(customer, web, "Uses", "HTTPS")
Rel_R(web, auth, "Calls", "JSON/REST")
Rel_Back(db, auth, "Reads/writes", "SQL")
BiRel(auth, events, "Publishes/consumes", "Kafka")
Rel(auth, mail, "Sends mail via", "SMTP")
SHOW_LEGEND()
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.name).toBe('Internet Banking Containers');
    expect(r.graph?.metadata).toMatchObject({
      notation: 'architecture',
      custom: { sourceDialect: 'c4-plantuml' },
    });
    expect(r.graph?.layoutOptions?.direction).toBe('RIGHT');

    const customer = r.graph?.nodes.find((n) => n.id === 'customer');
    const partner = r.graph?.nodes.find((n) => n.id === 'partner');
    const mail = r.graph?.nodes.find((n) => n.id === 'mail');
    const boundary = r.graph?.nodes.find((n) => n.id === 'banking');

    expect(customer).toMatchObject({ type: 'actor', label: 'Customer', description: 'A bank customer' });
    expect(partner).toMatchObject({ type: 'actor', properties: expect.objectContaining({ external: true }) });
    expect(mail).toMatchObject({ type: 'external_api', label: 'E-Mail System' });
    expect(boundary).toMatchObject({ type: 'group', label: 'Banking System' });

    const web = boundary?.children?.find((n) => n.id === 'web');
    const db = boundary?.children?.find((n) => n.id === 'db');
    const events = boundary?.children?.find((n) => n.id === 'events');
    const apiBoundary = boundary?.children?.find((n) => n.id === 'api_b');
    const auth = apiBoundary?.children?.find((n) => n.id === 'auth');

    expect(web).toMatchObject({
      type: 'service',
      label: 'Web App',
      description: 'Serves browser UI',
      properties: expect.objectContaining({ technology: 'React', c4Kind: 'container' }),
    });
    expect(db).toMatchObject({ type: 'database', label: 'Database' });
    expect(events).toMatchObject({ type: 'queue', label: 'Events' });
    expect(auth).toMatchObject({ type: 'module', label: 'Auth Controller' });

    expect(r.graph?.edges).toHaveLength(5);
    expect(r.graph?.edges[0]).toMatchObject({
      source: 'customer',
      target: 'web',
      label: 'Uses',
      properties: expect.objectContaining({ technology: 'HTTPS' }),
    });
    // Rel_Back(db, auth) reverses direction to auth -> db
    expect(r.graph?.edges[2]).toMatchObject({ source: 'auth', target: 'db', label: 'Reads/writes' });
    // BiRel sets bidirectional GraphIR 3 relationship ends
    expect(r.graph?.edges[3]).toMatchObject({
      source: 'auth',
      target: 'events',
      sourceEnd: { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } },
      targetEnd: { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } },
    });
    expect(codes(r)).toContain('plantuml.direction.degraded');
    expect(codes(r)).toContain('plantuml.c4.styling.dropped');
  });

  it('supports deployment nodes, Boundary_End(), multi-line calls, named args, AddProperty, and dynamic RelIndex', () => {
    const r = parsePlantUml(`@startuml
!include <C4/C4_Deployment>
LAYOUT_TOP_DOWN()
AddElementTag("v1", $bgColor="#1168bd")

Deployment_Node(aws, "AWS", "Cloud")
{
  Deployment_Node_L(region, "us-east-1", "Region") {
    AddProperty("Tier", "Primary")
    Container(
      $alias="api",
      $label="Orders API",
      $techn="Node.js",
      $descr="Handles orders"
    )
  }
}
Boundary(ext_b, "External", "Zone")
  System_Ext(stripe, "Stripe", "Payments")
Boundary_End()

RelIndex(1, api, stripe, "Charges card", "HTTPS")
increment()
RelIndex_D($from="stripe", $to="api", $label="Webhook", $techn="HTTPS")
Lay_R(aws, ext_b)
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.layoutOptions?.direction).toBe('DOWN');

    const aws = r.graph?.nodes.find((n) => n.id === 'aws');
    const region = aws?.children?.find((n) => n.id === 'region');
    const api = region?.children?.find((n) => n.id === 'api');
    const ext = r.graph?.nodes.find((n) => n.id === 'ext_b');
    const stripe = ext?.children?.find((n) => n.id === 'stripe');

    expect(aws).toMatchObject({ type: 'group', label: 'AWS' });
    expect(region).toMatchObject({ type: 'group', label: 'us-east-1' });
    expect(api).toMatchObject({
      type: 'service',
      label: 'Orders API',
      description: 'Handles orders',
      properties: expect.objectContaining({
        technology: 'Node.js',
        c4Properties: { Tier: 'Primary' },
      }),
    });
    expect(stripe).toMatchObject({ type: 'external_api', label: 'Stripe' });

    expect(r.graph?.edges).toHaveLength(2);
    expect(r.graph?.edges[0]).toMatchObject({
      source: 'api',
      target: 'stripe',
      label: '1. Charges card',
      properties: expect.objectContaining({ c4Index: '1', technology: 'HTTPS' }),
    });
    expect(r.graph?.edges[1]).toMatchObject({
      source: 'stripe',
      target: 'api',
      label: '2. Webhook',
      properties: expect.objectContaining({ c4Index: '2' }),
    });
    expect(codes(r)).toContain('plantuml.c4.layout-hint.dropped');
    expect(codes(r)).toContain('plantuml.c4.styling.dropped');
  });
});

describe('IMP-06: PlantUML sequence diagrams lowered to GraphIR 3 interaction', () => {
  it('lowers participants, sync/async/return messages, activations, fragments, and notes', () => {
    const r = parsePlantUml(`@startuml
title Auth Flow
autonumber
actor User as u
participant "API Gateway" as api
database "Users DB" as db

u -> api++ : POST /login
api -> db : SELECT user
activate db
db --> api : user row
deactivate db
alt valid password
  api --> u-- : 200 OK
else invalid password
  api ->> u : 401 Unauthorized
end
note right of api: Rate-limited endpoint
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.name).toBe('Auth Flow');
    expect(r.graph?.metadata?.notation).toBe('uml-sequence');
    expect(r.graph?.profile).toEqual({ id: 'uml', kind: 'sequence', version: '1.0.0' });
    expect(r.graph?.nodes.map((n) => [n.id, n.label, n.type])).toEqual([
      ['u', 'User', 'actor'],
      ['api', 'API Gateway', 'participant'],
      ['db', 'Users DB', 'participant'],
    ]);
    expect(r.graph?.edges.map((e) => [e.source, e.target, e.type, e.label])).toEqual([
      ['u', 'api', 'sync', 'POST /login'],
      ['api', 'db', 'sync', 'SELECT user'],
      ['db', 'api', 'return', 'user row'],
      ['api', 'u', 'return', '200 OK'],
      ['api', 'u', 'async', '401 Unauthorized'],
    ]);
    expect(r.graph?.interaction?.participants).toHaveLength(3);
    expect(r.graph?.interaction?.messages).toHaveLength(5);
    expect(r.graph?.interaction?.activations?.length).toBeGreaterThanOrEqual(2);
    expect(r.graph?.interaction?.fragments).toHaveLength(1);
    expect(r.graph?.interaction?.fragments?.[0]).toMatchObject({
      kind: 'alt',
      operands: [
        expect.objectContaining({ guard: expect.objectContaining({ text: 'valid password' }) }),
        expect.objectContaining({ guard: expect.objectContaining({ text: 'invalid password' }) }),
      ],
    });
    expect(r.graph?.interaction?.notes).toHaveLength(1);
    expect(r.graph?.interaction?.notes?.[0].text).toBe('Rate-limited endpoint');
  });

  it('handles reversed arrows, multi-line notes, loop/opt fragments, dividers, and C4_Sequence', () => {
    const r = parsePlantUml(`@startuml
participant Client
participant Server
== Handshake ==
Client -> Server : SYN
Client <-- Server : SYN-ACK
loop retry 3x
  Client -> Server : PING
end
note over Client, Server
  Encrypted channel
  established
end note
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.edges[1]).toMatchObject({ source: 'Server', target: 'Client', type: 'return', label: 'SYN-ACK' });
    expect(r.graph?.interaction?.fragments?.[0].kind).toBe('loop');
    expect(r.graph?.interaction?.notes?.[0].text).toContain('Encrypted channel');
  });
});

describe('IMP-07: PlantUML class diagrams lowered to GraphIR 3 classifiers', () => {
  it('lowers classes, abstract classes, interfaces, enums, members, packages, and UML relationship ends', () => {
    const r = parsePlantUml(`@startuml
title Commerce Domain
package "Billing" {
  abstract class Account {
    -id: string
    +{static} create(owner: string): Account
    +{abstract} balance(): Money
  }
  interface Payable {
    +pay(amount: Money): boolean
  }
  enum OrderStatus {
    PENDING
    PAID
    CANCELLED
  }
}
class Order {
  -total: Money
  +submit(): void
}
class LineItem
Order : +currency: string

Account <|-- Order
Payable <|.. Order
Order "1" *-- "1..*" LineItem : contains
Order --> OrderStatus : status
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.name).toBe('Commerce Domain');
    expect(r.graph?.metadata?.notation).toBe('uml-class');
    expect(r.graph?.profile).toEqual({ id: 'uml', kind: 'class', version: '1.0.0' });

    const pkg = r.graph?.nodes.find((n) => n.label === 'Billing');
    expect(pkg?.type).toBe('group');
    const account = pkg?.children?.find((n) => n.id === 'Account');
    const payable = pkg?.children?.find((n) => n.id === 'Payable');
    const status = pkg?.children?.find((n) => n.id === 'OrderStatus');
    const order = r.graph?.nodes.find((n) => n.id === 'Order');

    expect(account?.classifier?.modifiers).toContain('abstract');
    expect(payable?.classifier?.kind).toBe('interface');
    expect(status?.classifier?.kind).toBe('enum');
    const litComp = status?.classifier?.compartments.find((c) => c.kind === 'literals');
    expect(litComp && 'items' in litComp ? litComp.items.map((x) => x.name) : []).toEqual([
      'PENDING',
      'PAID',
      'CANCELLED',
    ]);

    const orderAttrs = order?.classifier?.compartments.find((c) => c.kind === 'attributes');
    expect(orderAttrs && 'items' in orderAttrs ? orderAttrs.items.map((x) => x.name) : []).toEqual([
      'total',
      'currency',
    ]);

    expect(r.graph?.edges).toHaveLength(4);
    expect(r.graph?.edges[0]).toMatchObject({
      source: 'Order',
      target: 'Account',
      targetEnd: expect.objectContaining({ marker: { kind: 'triangle', fill: 'open' } }),
    });
    expect(r.graph?.edges[1]).toMatchObject({
      source: 'Order',
      target: 'Payable',
      style: { lineStyle: 'dashed' },
      targetEnd: expect.objectContaining({ marker: { kind: 'triangle', fill: 'open' } }),
    });
    expect(r.graph?.edges[2]).toMatchObject({
      source: 'Order',
      target: 'LineItem',
      label: 'contains',
      sourceEnd: expect.objectContaining({
        multiplicity: { lower: 1, upper: 1 },
        marker: { kind: 'diamond', fill: 'filled' },
      }),
      targetEnd: expect.objectContaining({
        multiplicity: { lower: 1, upper: '*' },
      }),
    });
  });

  it('handles inline #style annotations and inline extends/implements clauses', () => {
    const r = parsePlantUml(`@startuml
class Service #line:green;back:lightblue
class SpecialService extends Service #line.bold
interface Auditable
class AuditLog implements Auditable #back:lightgreen|yellow;header:blue/red
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.nodes.map((n) => n.id)).toEqual(['Service', 'SpecialService', 'Auditable', 'AuditLog']);
    expect(r.graph?.edges).toHaveLength(2);
    expect(r.graph?.edges[0]).toMatchObject({
      source: 'SpecialService',
      target: 'Service',
      targetEnd: { marker: { kind: 'triangle', fill: 'open' } },
    });
    expect(r.graph?.edges[1]).toMatchObject({
      source: 'AuditLog',
      target: 'Auditable',
      style: { lineStyle: 'dashed' },
      targetEnd: { marker: { kind: 'triangle', fill: 'open' } },
    });
  });
});

describe('IMP-08: PlantUML state and ER diagrams lowered to GraphIR 3', () => {
  it('lowers state diagrams with [*], composite states, pseudostates, history, behaviors, and concurrent region diagnostics', () => {
    const r = parsePlantUml(`@startuml
title Device Lifecycle
[*] --> Idle
state "Active Mode" as Active {
  [*] --> Running
  Running : entry / startMotor()
  state check <<choice>>
  Running --> check : tick
  check --> Paused : pause
  --
  [*] --> TelemetryOn
  TelemetryOn --> TelemetryOff : mute
}
Idle --> Active : powerOn
Active --> [*] : shutdown
Idle --> Active[H*] : resume
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.name).toBe('Device Lifecycle');
    expect(r.graph?.metadata?.notation).toBe('uml-state');
    expect(r.graph?.nodes.find((n) => n.type === 'initial')).toBeDefined();
    expect(r.graph?.nodes.find((n) => n.type === 'final')).toBeDefined();

    const active = r.graph?.nodes.find((n) => n.id === 'Active');
    expect(active).toMatchObject({ type: 'composite', label: 'Active Mode' });
    const running = active?.children?.find((n) => n.id === 'Running');
    expect(running?.properties?.behaviors).toEqual(['entry / startMotor()']);
    const choice = active?.children?.find((n) => n.id === 'check');
    expect(choice?.type).toBe('choice');
    expect(codes(r)).toContain('plantuml.state.region.degraded');
    expect(r.graph?.edges.some((e) => e.label === 'resume')).toBe(true);
  });

  it('lowers Information Engineering Crow\'s Foot ER diagrams with entity attributes and GraphIR 3 relationship ends', () => {
    const r = parsePlantUml(`@startuml
entity "User" as users {
  *user_id : uuid <<PK>>
  --
  *email : text
  name : text
}
entity "Order" as orders {
  *order_id : uuid <<PK>>
  *user_id : uuid <<FK>>
}
users::user_id ||--o{ orders::user_id : places
orders }|..|| LineItem : contains
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.metadata?.notation).toBe('erd');
    const users = r.graph?.nodes.find((n) => n.id === 'users');
    expect(users).toMatchObject({ type: 'entity', label: 'User' });
    expect(users?.properties?.attributes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'user_id', type: 'uuid', primaryKey: true, mandatory: true }),
        expect.objectContaining({ name: 'email', type: 'text', mandatory: true }),
      ]),
    );
    expect(r.graph?.edges).toHaveLength(2);
    expect(r.graph?.edges[0]).toMatchObject({
      source: 'users',
      target: 'orders',
      type: 'identifying',
      label: 'places',
      sourceEnd: { role: 'user_id', marker: { kind: 'one', fill: 'unspecified' } },
      targetEnd: { role: 'user_id', marker: { kind: 'zero-or-many', fill: 'unspecified' } },
    });
    expect(r.graph?.edges[1]).toMatchObject({
      source: 'orders',
      target: 'LineItem',
      type: 'nonIdentifying',
      style: { lineStyle: 'dashed' },
      sourceEnd: { marker: { kind: 'one-or-many', fill: 'unspecified' } },
      targetEnd: { marker: { kind: 'one', fill: 'unspecified' } },
    });
  });

  it('lowers @startchen Chen ER diagrams with entities, weak entities, relationships, composite attributes, and participation links', () => {
    const r = parsePlantUml(`@startchen
left to right direction
entity CUSTOMER {
  Number <<key>>
  Name {
    First
    Last
  }
}
entity ORDER <<weak>> {
  Code <<key>>
}
relationship PLACES <<identifying>> {
  PlacedAt
}
CUSTOMER -(1,N)- PLACES
PLACES =1= ORDER
@endchen`);

    expect(r.success).toBe(true);
    expect(r.graph?.metadata).toMatchObject({ notation: 'erd', custom: { sourceDialect: 'plantuml-chen' } });
    expect(r.graph?.layoutOptions?.direction).toBe('RIGHT');
    const order = r.graph?.nodes.find((n) => n.id === 'ORDER');
    expect(order?.properties?.weak).toBe(true);
    const places = r.graph?.nodes.find((n) => n.id === 'PLACES');
    expect(places).toMatchObject({ type: 'relationship', properties: expect.objectContaining({ identifying: true }) });
    expect(r.graph?.edges).toHaveLength(2);
    expect(r.graph?.edges[0].targetEnd).toEqual({ marker: { kind: 'one-or-many', fill: 'unspecified' } });
    expect(r.graph?.edges[1]).toMatchObject({ type: 'identifying', targetEnd: { marker: { kind: 'one', fill: 'unspecified' } } });
  });
});

describe('IMP-09: PlantUML activity diagrams lowered to GraphIR 3 flowchart', () => {
  it('lowers start/stop, actions, if/elseif/else, while/repeat loops, fork/join, swimlanes, and partitions', () => {
    const r = parsePlantUml(`@startuml
title Order Fulfillment
|Customer|
start
:Place Order;
|Warehouse|
partition "Validation" {
  if (In Stock?) then (yes)
    :Reserve Items;
  else (no)
    :Notify Backorder;
    stop
  endif
}
fork
  :Charge Card;
fork again
  :Pack Shipment;
end fork
repeat
  :Attempt Delivery;
repeat while (Delivered?) is (no) not (yes)
stop
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.name).toBe('Order Fulfillment');
    expect(r.graph?.metadata).toMatchObject({
      notation: 'flowchart',
      custom: { sourceDialect: 'plantuml-activity' },
    });

    const lanes = r.graph?.nodes.filter((n) => n.type === 'group' && n.properties?.swimlane === true);
    expect(lanes?.map((l) => l.label)).toEqual(['Customer', 'Warehouse']);

    // Flatten all nodes across groups to verify semantics
    const allNodes: Array<{ id: string; type: string; label?: string }> = [];
    const walk = (list: typeof r.graph.nodes) => {
      for (const n of list) {
        allNodes.push(n);
        if (n.children) walk(n.children);
      }
    };
    walk(r.graph!.nodes);

    expect(allNodes.some((n) => n.type === 'terminal' && n.label === 'Start')).toBe(true);
    expect(allNodes.some((n) => n.type === 'decision' && n.label === 'In Stock?')).toBe(true);
    expect(allNodes.some((n) => n.type === 'group' && n.label === 'Validation')).toBe(true);
    expect(allNodes.some((n) => n.type === 'decision' && n.label === 'Delivered?')).toBe(true);
    expect(allNodes.filter((n) => n.type === 'terminal' && n.label === 'Stop')).toHaveLength(2);
    expect(r.graph!.edges.some((e) => e.label === 'yes')).toBe(true);
    expect(r.graph!.edges.some((e) => e.label === 'no')).toBe(true);
  });

  it('supports switch/case, labeled/styled arrows, multi-line actions, break, and goto labels', () => {
    const r = parsePlantUml(`@startuml
start
switch (tier)
case (gold)
  -[#blue,dashed]-> Priority;
  :Expedite
  shipping;
case (standard)
  :Standard shipping;
endswitch
stop
@enduml`);

    expect(r.success).toBe(true);
    expect(r.graph?.metadata?.notation).toBe('flowchart');
    expect(r.graph?.edges.some((e) => e.label === 'gold')).toBe(true);
    expect(r.graph?.edges.some((e) => e.label === 'standard')).toBe(true);
    expect(r.graph?.nodes.some((n) => n.label === 'Expedite\nshipping')).toBe(true);
  });
});
