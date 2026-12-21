# Importers Ongoing Chore Track

This ongoing chore track incrementally expands and hardens Coral's external
format importers (open-source Mermaid.js, Graphviz DOT, PlantUML, and external
architecture DSLs such as C4-PlantUML and Structurizr) alongside active `0.2.x`
releases.

## 1. Track Identity, Acceptance Criteria, and Hybrid Execution Model

- **Acceptance criterion — semantic correctness in Coral:** Importer increments
  are evaluated on producing a **semantically correct diagram in Coral**
  (preserving nodes, containers, relationships, roles, cardinalities, control
  flow, and honest conversion-loss diagnostics), **not** on generating an image
  visually identical to the native renderer. The gitignored harvest corpus under
  `data/importer-harvest/` provides paired native text and renders solely as
  structural and semantic ground truth.
- **Mermaid scope — open `mermaid.js` only:** Mermaid importer work targets
  open-source **Mermaid.js** (`mermaid-js/mermaid` / `mermaid.js.org`)
  exclusively, and does not chase proprietary Mermaid Chart or `mermaid.ai`
  diagram types or extensions.

| Field | Value |
| --- | --- |
| **Branch** | `chore/importers` |
| **Worktree** | `/mnt/data/worktrees/chore-importers` |
| **Base commit** | `6afbf1cf` (`dev/0.2.21` tip, after Slices 10–30) |
| **Delivery model** | Atomic, cherry-pickable commits; never mutate `main` or frozen `release/0.2.x` |
| **Execution mode** | Hybrid: run 1–2 manual passes via [PLAYBOOK.md](PLAYBOOK.md), then attach a recurring `/automation` schedule |

Each run lands one small, self-contained increment (implementation, fixtures,
tests, [SPECS.md](../../../packages/language/src/formats/SPECS.md) update, and
ledger update here). Any open `dev/0.2.x` branch can cherry-pick green commits
selectively without absorbing unfinished work.

## 2. Coordination With `0.2.21`, `graph-ir`, and `graph-ir-tools`

Coral `0.2.21` is in active pre-candidate development on `dev/0.2.21`
([0.2.21 release plan](../../releases/0.2.21/plan.md)) and introduces
coordinated upstream GraphIR changes ahead of Slice 40.

### Upstream `0.2.5` Changes in `graph-ir` and `graph-ir-tools`

Owner HITL Gate 1 locked Spike S2 **Option B** (`@graph-ir/core@0.2.5`), being
prepared in sibling release worktrees:

- `graph-ir` (`release/0.2.5`, `/mnt/data/worktrees/graph-ir-0.2.5`): adds
  optional `label?: string` on `lost`/`found` sequence edges, adds typed
  `GraphNode.stateBehaviors` for `uml-state` (`entry`/`do`/`exit`), tightens
  whitespace text/label validation, and relaxes container boundary scope for
  non-`group` containers (`vpc`, `composite`, `systemBoundary`) in GraphIR 4
  while leaving GraphIR 3 (`3.0.0`) untouched.
- `graph-ir-tools` (`release/0.2.5`, `/mnt/data/worktrees/graph-ir-tools-0.2.5`):
  updates validator and tooling for missing-end labels, `interactionCapabilities`,
  `stateBehaviors`, and relaxed container boundary scope.

### Active `dev/0.2.21` Slices Touching Importer Surfaces

- **Slice 40 (`dev/0.2.21`):** consumes `@graph-ir/core@0.2.5`, introduces
  `@coralVersion "0.2.21"` / Language Spec `1.4.0`, and updates
  `packages/language/src/transpile/mermaid/*` (`AC-40.4`).
- **Slice 70 (`dev/0.2.21`):** unifies CLI (`cliMain.ts`) and MCP
  (`convert.ts`) Mermaid `--to json` onto modern ER/State (`AC-70.3`, touching
  `packages/language/src/formats/mermaid.ts`).

### Rebase and Lane Rules

1. **Never bump `@graph-ir/core` unilaterally on `chore/importers`.** Inherit
   the `@graph-ir/core@0.2.5` lockfile bump and `graph-ir-tools` contract by
   rebasing `chore/importers` onto `dev/0.2.21` after Slice 40 (and again after
   Slice 70) lands.
2. **Run `npm run api-compat` immediately after every rebase** so
   `test:api-compat`, `test:graphir-adoption`, and `typecheck` stay green
   against the active GraphIR contract.
3. **Work Lane A now; hold Lane B until post-rebase:**
   - **Lane A (Unblocked Now):** GraphIR 3 (`3.0.0`) importer work on files
     untouched by `dev/0.2.21` Slices 40–70 (`dot.ts`, `plantuml.ts`, external
     architecture DSL importers lowering to Coral `architecture`, and fixture
     corpora).
   - **Lane B (Post-`0.2.21` / `@graph-ir/core@0.2.5` Rebase):** GraphIR 4
     `0.2.5` targets (`lost`/`found` labels, typed `stateBehaviors`, relaxed
     non-`group` container boundaries, `uml-class` `enum` literals/modifiers/
     generics/`uml-note`, `provider: "k8s"`), plus post-Slice 40/70
     `transpile/mermaid/*` and `formats/mermaid.ts` expansions.

## 3. Hard Guardrails

1. **Strict clean-room implementation.** Do **not** read, copy, port, translate,
   or adapt parser, lexer, AST, grammar, macro, or renderer source code from
   Mermaid.js, PlantUML, Graphviz, Structurizr, C4-PlantUML, or any other
   external diagram project. Build every Coral importer solely from public
   format syntax specifications and black-box diagram input/render test cases
   (such as the purged-source fixture corpus under `data/importer-harvest/`).
2. **No Coral source-notation changes without HITL (`ENG-06`).** Do not alter
   Coral grammar, parser acceptance, or canonical printer spellings in this
   chore. When an external construct has no Coral representation, emit an
   explicit positioned loss diagnostic and record a `blocked-on-language-spec`
   note in the ledger.
3. **Zero frozen catalog or digest changes.** Keep `packages/render/src/symbols/*`
   untouched (`0 B` diff); target existing canonical GraphIR 3 or post-rebase
   `0.2.21` structures.
4. **Browser bundle budget discipline.** Verify
   `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` stays within
   the `900 KiB` cap (and `<= 855 KiB` `0.2.21` target, keeping `0.2.22`'s
   `816 KiB` goal in sight). Keep non-Mermaid importer expansions tree-shakeable
   so they do not inflate the browser IIFE bundle.
5. **Strictly additive public APIs.** Every increment must pass
   `npm run api-compat` and `npm run build:public`.
6. **Honest conversion-loss diagnostics.** Never silently drop unsupported
   syntax; report explicit diagnostic codes with source positions.
7. **Terminology discipline.** Refer to Coral's target diagram type as
   **architecture** / **architecture diagrams** (`@diagram architecture`);
   mention "C4" only when naming specific external input formats (`C4-PlantUML`,
   `Mermaid C4`) being imported.
8. **Coordinated corpus integrity.** Any change that alters output for existing
   Mermaid/DOT/PlantUML corpus fixtures must update affected tests explicitly
   and note the downstream corpus impact in the commit message.
9. **Semantic-notation parity before import.** If Coral does not yet have a
   matching semantic diagram notation (for example `uml-activity`), postpone the
   importer as `blocked-on-language-spec` and keep the external format cleanly
   refused by name rather than degrading it into a lowest-common-denominator
   notation like generic `flowchart`.

## 4. Prioritized Backlog Ledger

Statuses: `queued` | `in-progress` | `ready-for-release` | `merged` |
`blocked-on-0221-rebase` | `blocked-on-language-spec`.

### Lane A — Ready Now (GraphIR 3, Zero Conflict With `dev/0.2.21` Slices 40–70)

| ID | Format | Scope | Primary Files | Target IR / Notation | Status | Commit |
| --- | --- | --- | --- | --- | --- | --- |
| `IMP-01` | DOT | Support `strict digraph` / `strict graph`, `#` comments, chained edge attrs (`A -> B -> C [attrs]`), subgraph edge endpoints (`A -> { B C }`), scoped `graph`/`node`/`edge` defaults, string `+` concat, and `O(N)` tokenization | `packages/language/src/formats/dot.ts` | GraphIR 3 | `ready-for-release` | `chore/importers` |
| `IMP-02` | DOT | Support compass ports (`node:ne`, `node:port:sw`) and `tailport`/`headport` mapped to GraphIR `ports[]` and `sourcePort`/`targetPort` with honest diagnostics | `packages/language/src/formats/dot.ts` | GraphIR 3 | `ready-for-release` | `chore/importers` |
| `IMP-03` | DOT | Support `record` / `Mrecord` shapes and HTML-like `<table>` labels lowered into structured labels / fields and ports with loss diagnostics for unsupported styling | `packages/language/src/formats/dot.ts` | GraphIR 3 | `ready-for-release` | `chore/importers` |
| `IMP-04` | DOT | Expand Graphviz shape mapping (`box3d`, `component`, `folder`, `note`, `tab`, `cylinder`, `parallelogram`, `hexagon`, `doublecircle`, `diamond`) + DOT corpus fixture suite | `packages/language/src/formats/dot.ts` | GraphIR 3 | `ready-for-release` | `chore/importers` |
| `IMP-05` | PlantUML | Lower C4-PlantUML architecture macros (`Person`, `System`, `System_Ext`, `Container`, `ContainerDb`, `Component`, `System_Boundary`, `Container_Boundary`, `Deployment_Node`, `Rel*`, `BiRel*`, `RelIndex*`) into Coral `architecture` GraphIR 3 | `packages/language/src/formats/plantuml.ts` | GraphIR 3 (`architecture`) | `ready-for-release` | `chore/importers` |
| `IMP-06` | PlantUML | Lower PlantUML `sequence` diagrams (`participant`, `actor`, arrows, `alt`/`opt`/`loop`, `activate`/`deactivate`, `note`) into GraphIR 3 `interaction` | `packages/language/src/formats/plantumlSequence.ts` | GraphIR 3 (`uml-sequence`) | `ready-for-release` | `chore/importers` |
| `IMP-07` | PlantUML | Lower PlantUML `class` diagrams (`class`, `interface`, `abstract class`, `enum`, fields/methods, inheritance/composition/aggregation/dependency) into GraphIR 3 | `packages/language/src/formats/plantumlClass.ts` | GraphIR 3 (`uml-class`) | `ready-for-release` | `chore/importers` |
| `IMP-08` | PlantUML | Lower PlantUML `state` (`[*]`, `state`, composite blocks, transitions) and `er` (`entity`, Crow's Foot links, `@startchen`) diagrams into GraphIR 3 | `packages/language/src/formats/plantumlStateEr.ts` | GraphIR 3 (`uml-state` / `erd`) | `ready-for-release` | `chore/importers` |
| `IMP-09` | PlantUML | Lower PlantUML `activity` diagrams (`start`, `stop`, `:action;`, `if`/`else`/`endif`, `fork`/`end fork`, swimlanes, partitions) into native Coral `uml-activity` | `packages/language/src/formats/plantuml.ts` | Native `uml-activity` (not yet in Coral) | `blocked-on-language-spec` | — |
| `IMP-10` | External Architecture DSL | Add Structurizr DSL architecture importer (`workspace`, `model`, `person`, `softwareSystem`, `container`, `component`, `->` relationships) lowered into Coral `architecture` GraphIR 3 | `packages/language/src/formats/structurizr.ts` (new, additive export) | GraphIR 3 (`architecture`) | `ready-for-release` | `chore/importers` |

### Lane B — Gated on `dev/0.2.21` Rebase (`@graph-ir/core@0.2.5` + Slices 40 & 70)

| ID | Format | Scope | Primary Files | Gate / Prerequisite | Status | Commit |
| --- | --- | --- | --- | --- | --- | --- |
| `IMP-11` | Mermaid | Support Mermaid C4 input macros (`C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment`, `Person`, `System`, `Container`, `Component`, `Rel*`, `BiRel*`, `RelIndex`, boundaries) lowered to Coral `architecture` GraphIR 3 and editable `@diagram architecture` | `packages/language/src/formats/mermaidC4.ts`, `packages/language/src/formats/mermaid.ts`, `packages/language/src/transpile/mermaid/*` | Rebased on `dev/0.2.22` (`@graph-ir/core@0.2.5`) | `ready-for-release` | `chore/importers` |
| `IMP-12` | Mermaid | Support Mermaid v11.3+ `A@{ shape: ... }` node shape catalog, `e1@-->` edge IDs, `e1@{ curve/step/animate }`, and tight inline link labels across parser and transpiler | `packages/language/src/formats/mermaid.ts`, `packages/language/src/transpile/mermaid/parsers/flowchart.ts` | Rebased on `dev/0.2.22` (`20/20` GraphIR 3 + `19/20` transpile flowchart pass) | `ready-for-release` | `chore/importers` |
| `IMP-13` | Mermaid | Expand `architecture-beta` (including `provider: "k8s"` / cloud icons and nested groups) and emit editable `@diagram architecture` source | `packages/language/src/formats/mermaidSemantic.ts`, `packages/language/src/transpile/mermaid/*` | Rebased on `dev/0.2.22` (`@coralVersion "0.2.21"`, `20/20` transpile pass) | `ready-for-release` | `chore/importers` |
| `IMP-14` | PlantUML / Mermaid | Upgrade state and sequence lowering for GraphIR 4 `0.2.5` typed `stateBehaviors0221` (`entry`/`do`/`exit`), `uml-state@1.2.0` pseudostates (`history`/`deepHistory`/`entryPoint`/`exitPoint`/`terminate`), labeled `lost`/`found`, and non-`group` boundaries | `packages/language/src/formats/plantumlStateEr.ts`, `packages/language/src/formats/plantumlSequence.ts`, `packages/language/src/formats/mermaidSemantic.ts` | Rebased on `dev/0.2.22` (`@graph-ir/core@0.2.5`) | `ready-for-release` | `chore/importers` |
| `IMP-15` | DOT / PlantUML / Structurizr | Deterministic editable Coral source transpilation (`transpileDotToCoral`, `transpilePlantUmlToCoral`, `transpileStructurizrToCoral`) with Stage 4A `parseDocument028` verification and loss categories | `packages/language/src/transpile/external.ts`, `packages/language/src/index.ts` | Rebased on `dev/0.2.22` (`317/319` black-box corpus Stage 4A pass) | `ready-for-release` | `chore/importers` |
| `IMP-16` | Mermaid | Legacy `formats/mermaid.ts` `erDiagram` cardinality migration onto canonical GraphIR 3 Crow's Foot markers (`sourceEnd`/`targetEnd`) with `corpus-source-028` verification | `packages/language/src/formats/mermaidSemantic.ts`, `packages/language/src/formats/mermaid.ts` | Verified on `dev/0.2.22` (`20/20` ER corpus + `31/31` `corpus-source-028`) | `ready-for-release` | `chore/importers` |

## 5. Cherry-Pick Ready Log

Commits landed on `chore/importers` that have passed all checks and are ready
to cherry-pick into an open `dev/0.2.x` release branch:

| Date | Item ID | Commit | Summary | Bundle Delta (IIFE gzip-9) | Target Release |
| --- | --- | --- | --- | --- | --- |
| 2026-12-21 | `IMP-01` | `725b8908` | DOT `strict` dedup, `#` comments, chain-wide edge attrs, subgraph endpoints, scoped `graph`/`node`/`edge` defaults, `O(N)` tokenizer (`150/152` black-box corpus pass, `0` bogus brace nodes) | `0 B` (`832.08 KiB`, tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-02` | `45bcf169` | DOT compass & named ports (`node:port:compass`, `tailport`/`headport`) mapped to GraphIR `ports[]` & `sourcePort`/`targetPort` (`86` corpus port edges) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-03` | `4449ce6c` | DOT `record`/`Mrecord` shapes and HTML-like `<table>` labels (`151/152` corpus pass, `457` HTML nodes, `147` record nodes) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-04` | `df270985` | DOT extended shape mapping (`dotShape` preserved, `dot.shape.unmapped` diagnostic, multi-idiom regression fixtures) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-05` | `7a32d22d` | C4-PlantUML architecture macros lowered into Coral `architecture` GraphIR 3 (`46/49` black-box C4-PlantUML corpus pass, `510` nodes, `366` edges) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-06` | `49bc05ee` | PlantUML sequence diagrams lowered to GraphIR 3 `Interaction` (`20/20` corpus pass, `77` participants, `74` messages) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-07` | `788fee0c` | PlantUML class diagrams lowered to GraphIR 3 `Classifier` + `RelationshipEnd` (`20/20` corpus pass, `159` classifiers/packages, `22` edges) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-08` | `0eaaed87` | PlantUML `state` (`uml-state`, `20/20` corpus pass) and `er` (IE Crow's Foot + `@startchen`, `erd`, `20/20` corpus pass) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | `IMP-10` | `9648fb6d` | Structurizr DSL architecture importer (`parseStructurizr`, additive export) lowered to Coral `architecture` GraphIR 3 (`38/38` corpus pass, `0` warnings) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
| 2026-12-21 | Semantic parity | `chore/importers` | Removed downgraded `timeline`/`packet-beta`/`kanban` & PlantUML `usecase` (logged in `dev/ROADMAP.md`); re-implemented Mermaid `state`/`er`/`architecture`/`block` onto native Coral GraphIR 3 (`80/80` corpus pass) | `0 B` (tree-shaken) | `dev/0.2.21` / `0.2.22` |
