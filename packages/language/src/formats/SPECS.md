# Format Specifications Tracking

This document tracks the external diagram formats and feature subsets supported
by Coral's importers and deterministic transpilers, maintained alongside the
[importers ongoing chore track](../../../../dev/chores/importers/README.md).

> **Last Updated:** 2026-12-21 (`chore/importers` — Lane B `IMP-11`–`IMP-16` complete on `dev/0.2.22` / `@graph-ir/core@0.2.5`)

---

## Mermaid

| Field | Value |
| --- | --- |
| **Spec Version** | 11.12.2 |
| **Spec Date** | November 2025 |
| **Reference** | [Mermaid Syntax Reference](https://mermaid.js.org/intro/syntax-reference.html) |
| **Changelog** | [Mermaid Changelog](https://github.com/mermaid-js/mermaid/blob/develop/CHANGELOG.md) |
| **Releases** | [Mermaid Releases](https://github.com/mermaid-js/mermaid/releases) |
| **Coral Surfaces** | GraphIR importer (`formats/mermaid.ts`) + 5-stage deterministic Coral transpiler (`transpile/mermaid/`) with `semantic`/`layout`/`cosmetic` loss accounting |

### Supported Mermaid Diagram Types

| Type | GraphIR Import | Editable Coral Transpile | Notes |
| --- | --- | --- | --- |
| Flowchart | Supported | Supported (`flowchart`, opt-in `block`/`architecture`) | `flowchart`, `graph` |
| Sequence | Supported | Supported (`uml-sequence`) | `sequenceDiagram`; recursive fragments, notes, activations |
| Class | Supported | Supported (`uml-class`) | `classDiagram`; `0.2.21` Slice 40 expands enum/modifiers/generics |
| State | Supported (`uml-state`) | Supported (`uml-state`, `0.2.17` default / `0.2.8` opt-in) | `stateDiagram`, `stateDiagram-v2`; native composites, pseudostates, `direction`, behaviors (`20/20` corpus pass) |
| ER | Supported (`erd`) | Supported (`erd`) | `erDiagram`; native `entity` + Crow's Foot `sourceEnd`/`targetEnd` markers (`20/20` corpus pass) |
| Block | Supported (`block`) | Not supported | `block`, `block-beta`; native `block` symbols & compound `block:id` groups (`20/20` corpus pass) |
| Architecture | Supported (`architecture`) | Supported (`architecture`, `0.2.21`, `IMP-13`) | `architecture-beta`; icon-mapped Coral `architecture` types, cloud/k8s `provider`, nested groups, directional ports (`20/20` GraphIR 3 + editable Coral transpile pass) |
| Mermaid C4 macros | Supported (`IMP-11`) | Supported (`architecture`, `0.2.21`) | `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment` (`13/13` GraphIR 3 + editable Coral transpile pass) |
| Timeline / Packet / Kanban / Gantt / Pie / Quadrant / Requirement / GitGraph / Mindmap / ZenUML / Sankey / XY Chart / Radar / Treemap | Refused cleanly (`mermaid.diagram.unsupported`) | Not supported | No matching native Coral notation yet; tracked in `dev/ROADMAP.md` Converter & Importer Notation Gaps |

### Mermaid Flowchart Features

| Feature | Status | Syntax |
| --- | --- | --- |
| Basic nodes | Supported | `A`, `A[text]` |
| Round / stadium / subroutine / DB / circle / diamond / hexagon / double circle | Supported | `A(text)`, `A([text])`, `A[[text]]`, `A[(text)]`, `A((text))`, `A{text}`, `A{{text}}`, `A(((text)))` |
| New shapes (v11.3+) | Supported (`IMP-12`) | `A@{ shape: ..., label: ... }` across both `formats/mermaid.ts` (`20/20` corpus pass) and `transpile/mermaid/` |
| Arrow / open / dotted / thick / circle / cross / invisible links | Supported | `-->`, `---`, `-.->`, `==>`, `--o`, `--x`, `~~~`, inline `-- text -->` / `-- text ---` / `== text ==>` |
| Edge labels | Supported | `--\|text\|`, `-- text -->`, `-- text ---` |
| Edge IDs | Supported (`IMP-12`) | `A e1@--> B`, `e1@{ curve: linear, step: 1, animate: true }` across both `formats/mermaid.ts` and `transpile/mermaid/` |
| Subgraphs and direction | Supported | `subgraph ... end`, `TB`, `TD`, `BT`, `LR`, `RL` |
| Styling (`style`, `classDef`) | Loss-reported | Classified as `cosmetic` / `layout` diagnostics in `transpile/mermaid/` |

---

## Graphviz DOT

| Field | Value |
| --- | --- |
| **Spec Version** | 14.1.2 |
| **Spec Date** | January 24, 2026 |
| **Reference** | [DOT Language Grammar](https://graphviz.org/doc/info/lang.html) |
| **Shapes Reference** | [Graphviz Node Shapes](https://graphviz.org/doc/info/shapes.html) |
| **Releases** | [Graphviz Releases](https://gitlab.com/graphviz/graphviz/-/releases) |
| **Coral Surface** | GraphIR 3 importer (`formats/dot.ts`) |

### Supported Graphviz DOT Features

| Feature | Status | Notes |
| --- | --- | --- |
| `digraph` and `graph` | Supported | Directed and undirected graphs |
| `subgraph` / `cluster_*` | Supported | Nested group nodes and subgraph `label` |
| Node and edge `label` | Supported | Quoted and unquoted values |
| Basic shapes | Supported | `box`, `rect`, `rectangle`, `square`, `ellipse`, `circle`, `doublecircle`, `diamond`, `cylinder`, `Mcylinder` |
| Edge styles (`dashed`, `dotted`) | Supported | Mapped to GraphIR `lineStyle` |
| `rankdir` | Supported | `TB`, `BT`, `LR`, `RL` |
| `strict` mode, chained edges, & scoped defaults | Supported (`IMP-01`) | `strict digraph`/`strict graph` (parallel-edge dedup + `dot.strict.duplicate-edge`), `#` comments, `A -> B -> C [attrs]`, subgraph edge endpoints (`A -> { B C }`), scoped `graph`/`node`/`edge` defaults, string `+` concatenation, `O(N)` tokenizer |
| Compass & named ports | Supported (`IMP-02`) | `node:ne`, `node:port:sw`, `tailport`/`headport` -> GraphIR `sourcePort`/`targetPort` + node `ports[]` + diagonal/center diagnostics |
| HTML `<table>` labels & `record` shapes | Supported (`IMP-03`) | Balanced `<...>` HTML tables/labels (`PORT`, entities, `dotHtmlRows`) and `record`/`Mrecord` `<port>` fields (`dotRecordFields`) with styling/layout loss diagnostics |
| Extended shape mappings | Supported (`IMP-04`) | `box3d`, `component`, `folder`, `note`, `plaintext`, `tab`, `parallelogram`, `hexagon`, `octagon`, `cds`, `oval`, etc. (`dotShape` preserved + `dot.shape.unmapped` diagnostic for custom shapes) |

---

## PlantUML

| Field | Value |
| --- | --- |
| **Reference** | [PlantUML Language Reference](https://plantuml.com/) |
| **Coral Surface** | GraphIR 3 structured diagnostic importer (`formats/plantuml.ts`) |

### Supported PlantUML Features

| Feature | Status | Notes |
| --- | --- | --- |
| Component and deployment elements | Supported | `component`, `node`, `rectangle`, `agent`, `artifact`, `file`, `folder`, `frame`, `package`, `card`, `cloud`, `database`, `storage`, `queue`, `stack`, `collections`, `actor`, `person`, `interface`, `boundary`, `control`, `entity` |
| Use-case diagrams (`usecase`, `(Use Case)`) | Refused (`plantuml.usecase.unsupported`) | Postponed until Coral has a native `uml-use-case` notation; tracked in `dev/ROADMAP.md` |
| Nested containers and arrows | Supported | Braced groups and typed/labeled arrows |
| Dropped directives (`skinparam`, `!include`, `note`, `legend`, `hide`/`show`, `scale`, `header`/`footer`) | Diagnostic-reported | Reported explicitly rather than silently ignored |
| C4-PlantUML architecture macros (`Person`, `System`, `Container`, `Component`, `*_Db`, `*_Queue`, `*_Ext`, `*_Boundary`, `Deployment_Node`, `Rel*`, `BiRel*`, `RelIndex*`) | Supported (`IMP-05`) | Lowered into Coral `architecture` GraphIR 3 (`metadata.notation = "architecture"`) with multi-line calls, named `$key` args, `AddProperty`, and explicit layout/styling diagnostics (`46/49` black-box corpus pass) |
| Sequence diagrams | Supported (`IMP-06`) | Lowered to GraphIR 3 `Interaction` (`uml-sequence` profile: participants, sync/async/return messages, activations, fragments, notes; `20/20` corpus pass) |
| Class diagrams | Supported (`IMP-07`) | Lowered to GraphIR 3 `Classifier` + `RelationshipEnd` (`uml-class` profile: classes, abstract classes, interfaces, enums, members, packages, inheritance/realization/composition/aggregation; `20/20` corpus pass) |
| State and ER diagrams | Supported (`IMP-08`) | Lowered to GraphIR 3 `uml-state` (`[*]`, composite states, pseudostates, history, behaviors, concurrent region diagnostics; `20/20` corpus pass) and `erd` (IE Crow's Foot `sourceEnd`/`targetEnd` markers + `@startchen`; `20/20` corpus pass) |
| Activity diagrams | Postponed (`IMP-09`, `blocked-on-language-spec`) | Refused by name (`plantuml.activity.unsupported`) until Coral has a native `uml-activity` notation (fork/join bars, swimlanes, activity/flow finals) rather than degrading to generic `flowchart` |

---

## External Architecture DSLs

| Format | Status | Target Coral Notation | Notes |
| --- | --- | --- | --- |
| C4-PlantUML macros | Supported (`IMP-05`) | `architecture` | Lowered via `formats/plantuml.ts` (`46/49` black-box corpus pass) |
| Structurizr DSL | Supported (`IMP-10`) | `architecture` | New additive importer `formats/structurizr.ts` (`workspace`, `model`, flat & hierarchical identifiers, `person`, `softwareSystem`, `container`, `component`, `group`, `deploymentEnvironment`/`deploymentNode`/`infrastructureNode`/instances, `->` & `this`, `views`/`autoLayout`; `38/38` black-box corpus pass) |
| Mermaid C4 macros | Queued (`IMP-11`) | `architecture` | Gated on `dev/0.2.21` Slice 40/70 rebase |

---

## Update Checklist

When landing an importer increment on `chore/importers`:

1. Verify latest syntax reference and edge cases for the targeted construct.
2. Add failing tests and realistic fixtures (including loss-diagnostic cases).
3. Implement the minimal additive change respecting GraphIR 3 / `0.2.5` rules.
4. Update the status tables and version history below.
5. Update `dev/chores/importers/README.md` with commit SHA and bundle delta.

---

## Version History

| Date | Mermaid | Graphviz | PlantUML / Other | Changes |
| --- | --- | --- | --- | --- |
| 2026-01-31 | 11.12.2 | 14.1.2 | — | Initial tracking, 10 Mermaid diagram types |
| 2026-12-20 | 11.12.2 | 14.1.2 | PlantUML bounded subset + external architecture DSLs tracked | Refreshed to `0.2.20` / `dev/0.2.21` baseline; added `transpile/mermaid/`, PlantUML, and `chore/importers` queue mapping |
| 2026-12-21 | 11.12.2 | 14.1.2 | — | `IMP-01`: DOT `strict` mode, `#` comments, chained edge attrs, subgraph edge endpoints, scoped `graph`/`node`/`edge` defaults, `O(N)` tokenizer (`150/152` black-box corpus pass) |
| 2026-12-21 | 11.12.2 | 14.1.2 | — | `IMP-02`: DOT compass/named ports (`node:port:compass`, `tailport`/`headport`) lowered to GraphIR `ports[]` & `sourcePort`/`targetPort` (`86` corpus port edges) |
| 2026-12-21 | 11.12.2 | 14.1.2 | — | `IMP-03`: DOT `record`/`Mrecord` shapes and HTML-like `<table>` labels (`151/152` corpus pass, `457` HTML nodes, `147` record nodes) |
| 2026-12-21 | 11.12.2 | 14.1.2 | — | `IMP-04`: DOT extended shape mapping (`dotShape` preservation, `dot.shape.unmapped` diagnostic, multi-idiom regression fixtures; all Lane A DOT items complete) |
| 2026-12-21 | 11.12.2 | 14.1.2 | C4-PlantUML macros supported (`IMP-05`) | `IMP-05`: C4-PlantUML architecture macros lowered into Coral `architecture` GraphIR 3 (`46/49` black-box C4-PlantUML corpus pass) |
| 2026-12-21 | 11.12.2 | 14.1.2 | PlantUML sequence supported (`IMP-06`) | `IMP-06`: PlantUML sequence diagrams lowered to GraphIR 3 `Interaction` (`20/20` sequence corpus pass, `77` participants, `74` messages) |
| 2026-12-21 | 11.12.2 | 14.1.2 | PlantUML class supported (`IMP-07`) | `IMP-07`: PlantUML class diagrams lowered to GraphIR 3 `Classifier` + `RelationshipEnd` (`20/20` class corpus pass, `159` classifiers/packages, `22` edges) |
| 2026-12-21 | 11.12.2 | 14.1.2 | PlantUML state & ER supported (`IMP-08`) | `IMP-08`: PlantUML `state` (`uml-state`, `20/20` corpus pass) and `er` (IE Crow's Foot + `@startchen`, `erd`, `20/20` corpus pass) |
| 2026-12-21 | 11.12.2 | 14.1.2 | PlantUML activity postponed (`IMP-09`) | `IMP-09` marked `blocked-on-language-spec` pending native Coral `uml-activity` notation (refused cleanly with `plantuml.activity.unsupported`) |
| 2026-12-21 | 11.12.2 | 14.1.2 | Structurizr DSL supported (`IMP-10`) | `IMP-10`: Additive `parseStructurizr` importer (`formats/structurizr.ts`) lowering Structurizr DSL workspaces to Coral `architecture` GraphIR 3 (`38/38` corpus pass, `0` warnings) |
| 2026-12-21 | 11.12.2 | 14.1.2 | Semantic-parity cleanup | Removed downgraded `timeline`/`packet-beta`/`kanban` and PlantUML `usecase` (logged as converter gaps in `dev/ROADMAP.md`); re-implemented Mermaid `stateDiagram` (`uml-state`), `erDiagram` (`erd`), `architecture-beta` (`architecture`), and `block-beta` (`block`) onto native Coral GraphIR 3 (`80/80` corpus pass) |
| 2026-12-21 | 11.12.2 | 14.1.2 | Lane B (`IMP-11`–`IMP-16`) | `IMP-11` Mermaid C4 → `architecture` (`13/13`); `IMP-12` Mermaid v11.3+ `@{ shape }` + `e1@` edge IDs (`20/20` GraphIR / `19/20` transpile); `IMP-13` editable `architecture-beta` transpile (`20/20`); `IMP-14` `0.2.5` `stateBehaviors0221` + `uml-state@1.2.0` pseudostates + `lost`/`found`; `IMP-15` `transpileDotToCoral`, `transpilePlantUmlToCoral`, `transpileStructurizrToCoral` (`317/319` Stage 4A pass); `IMP-16` ER Crow's Foot verified |
