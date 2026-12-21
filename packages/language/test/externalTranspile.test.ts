import { describe, expect, it } from 'vitest';
import {
  transpileDotToCoral,
  transpilePlantUmlToCoral,
  transpileStructurizrToCoral,
} from '../src/index.js';

describe('IMP-15: Deterministic editable Coral transpilers (DOT, PlantUML, Structurizr)', () => {
  it('transpiles Graphviz DOT into Stage 4A verified @diagram block (and flowchart/architecture)', () => {
    const dot = `digraph Pipeline {
  rankdir=LR;
  subgraph cluster_core {
    label="Core";
    api [shape=box, label="API"];
    db [shape=cylinder, label="Orders DB"];
  }
  client [shape=ellipse, label="Client"];
  client -> api [label="HTTPS"];
  api -> db [style=dashed, label="SQL"];
}`;

    const block = transpileDotToCoral(dot);
    expect(block.ok).toBe(true);
    expect(block.targetNotation).toBe('block');
    expect(block.targetEdition).toBe('0.2.21');
    expect(block.coral).toContain('@diagram block');
    expect(block.coral).toContain('layout [direction: RIGHT]');
    expect(block.coral).toContain('cluster_core group as "Core"');
    expect(block.coral).toContain('db cylinder as "Orders DB"');
    expect(block.coral).toContain('cluster_core.api -.-> cluster_core.db as "SQL"');

    const arch = transpileDotToCoral(dot, { dotTargetNotation: 'architecture' });
    expect(arch.ok).toBe(true);
    expect(arch.targetNotation).toBe('architecture');
    expect(arch.coral).toContain('@diagram architecture');
  });

  it('transpiles C4-PlantUML into verified @diagram architecture', () => {
    const res = transpilePlantUmlToCoral(`@startuml
Person(u, "User", "Customer")
System_Boundary(b, "Platform") {
  Container(api, "API", "Node.js", "REST")
  ContainerDb(db, "DB", "PostgreSQL", "Data")
}
Rel(u, api, "Calls", "HTTPS")
BiRel(api, db, "Syncs", "SQL")
@enduml`);

    expect(res.ok).toBe(true);
    expect(res.targetNotation).toBe('architecture');
    expect(res.coral).toContain('@diagram architecture');
    expect(res.coral).toContain('b systemBoundary');
    expect(res.coral).toContain('technology: "PostgreSQL"');
    expect(res.coral).toContain('<->');
  });

  it('transpiles PlantUML sequence (including 0.2.21 lost/found messages) into verified @diagram uml-sequence', () => {
    const res = transpilePlantUmlToCoral(`@startuml
actor User as u
participant "API" as api
[-> u : push notification
u -> api : POST /orders
api --> u : 201 Created
api ->] : audit event
@enduml`);

    expect(res.ok).toBe(true);
    expect(res.targetNotation).toBe('uml-sequence');
    expect(res.coral).toContain('@diagram uml-sequence');
    expect(res.coral).toContain('* -> u as "push notification"');
    expect(res.coral).toContain('api -> * as "audit event"');
  });

  it('transpiles PlantUML class into verified @diagram uml-class 0.2.21', () => {
    const res = transpilePlantUmlToCoral(`@startuml
abstract class Account {
  -id: string
  +{abstract} balance(): number
}
enum Status {
  OPEN
  CLOSED
}
class CheckingAccount
Account <|-- CheckingAccount
@enduml`);

    expect(res.ok).toBe(true);
    expect(res.targetNotation).toBe('uml-class');
    expect(res.coral).toContain('@diagram uml-class');
    expect(res.coral).toContain('Account class [abstract]');
    expect(res.coral).toContain('literals {');
    expect(res.coral).toContain('CheckingAccount --|> Account');
  });

  it('transpiles PlantUML state (with 0.2.21 behaviors & pseudostates) into verified @diagram uml-state', () => {
    const res = transpilePlantUmlToCoral(`@startuml
[*] --> Active
state Active {
  Active : entry / start()
  Active : exit / stop()
  state ep <<entryPoint>>
  [*] --> Working
}
Active --> [*]
@enduml`);

    expect(res.ok).toBe(true);
    expect(res.targetNotation).toBe('uml-state');
    expect(res.coral).toContain('@diagram uml-state');
    expect(res.coral).toContain('behaviors {');
    expect(res.coral).toContain('entry "start()"');
    expect(res.coral).toContain('ep entryPoint');
  });

  it('transpiles PlantUML ER into verified @diagram erd 0.2.21', () => {
    const res = transpilePlantUmlToCoral(`@startuml
entity User {
  *id : uuid <<PK>>
  --
  email : text
}
entity Order {
  *id : uuid <<PK>>
}
User ||--o{ Order : places
@enduml`);

    expect(res.ok).toBe(true);
    expect(res.targetNotation).toBe('erd');
    expect(res.coral).toContain('@diagram erd');
    expect(res.coral).toContain('columns {');
    expect(res.coral).toContain('User ||--o{ Order as "places"');
  });

  it('refuses postponed PlantUML activity/usecase diagrams cleanly', () => {
    const act = transpilePlantUmlToCoral('@startuml\nstart\n:Work;\nstop\n@enduml');
    expect(act.ok).toBe(false);
    expect(act.coral).toBeUndefined();

    const uc = transpilePlantUmlToCoral('@startuml\nusecase "Pay" as pay\n@enduml');
    expect(uc.ok).toBe(false);
  });

  it('transpiles Structurizr DSL into verified @diagram architecture 0.2.21', () => {
    const res = transpileStructurizrToCoral(`workspace "Shop" {
  model {
    u = person "Buyer" "Online shopper"
    sys = softwareSystem "Shop" {
      api = container "Order API" "Handles orders" "Go"
      db = container "Orders DB" "Stores orders" "PostgreSQL" "Database"
    }
    u -> api "Places order" "HTTPS"
    api -> db "Writes" "SQL"
  }
  views {
    container sys "Containers" {
      include *
      autoLayout lr
    }
  }
}`);

    expect(res.ok).toBe(true);
    expect(res.targetNotation).toBe('architecture');
    expect(res.coral).toContain('@diagram architecture');
    expect(res.coral).toContain('layout [direction: RIGHT]');
    expect(res.coral).toContain('sys systemBoundary as "Shop"');
    expect(res.coral).toContain('u -> sys.api');
  });
});
