# Coral 0.2.21 — HITL Gate 1: Source-Notation & Edition Review Packet (`ENG-06`)

Status: **Approved by Owner (2026-12-20)** — Items `1`–`7` approved with
simplifications `#1`, `#2`, and `#3` locked (`#4` kept as `behaviors { ... }`),
Spike S2 **Option B** (`@graph-ir/core@0.2.5`), and Spike S4 **Option B**
(Edition `0.2.21` icon-badged catalog cards + pre-layout 3-tier `architecture`
sizing alongside Option A legacy `anemone` transform). Per
[CLAUDE.md](../../../../CLAUDE.md),
[engineering-constraints.md](../../../requirements/engineering-constraints.md#eng-06-human-in-the-loop-hitl-source-notation-and-ir-governance),
and
[language-design-and-evolution.md](../../../designs/language-design-and-evolution.md).

Agent reviews do **not** satisfy `ENG-06`. Every item below uses additive
edition gating under `@coralVersion "0.2.21"` (with Language Specification
`1.3.0 -> 1.4.0` if Item 6 is approved) so saved `0.2.8`, `0.2.9`, `0.2.14`,
and `0.2.17` files retain byte-identical acceptance, diagnostics, and catalog
digests.

---

## Owner Decisions Locked at HITL Gate 1 (`2026-12-20`)

1. **Syntax & catalog approval (`Items 1–7`):** **Approved** with three
   simplifications applied (`#1` bracketed classifier modifiers in Item 2,
   `#2` inferred `lost`/`found` on `*` endpoints in Item 4, and `#3` bare
   `:port` identifiers only in Item 6); Item 3 keeps `behaviors { ... }` (`#4`)
   as drafted.
2. **Spike S2 — `@graph-ir/core` boundary (`Item 4` & `Item 3`):** **Option B
   selected** — coordinated `@graph-ir/core@0.2.5` bump adding optional
   `label?: string` on `lost`/`found` + typed state-behavior contract in GraphIR
   4 (GraphIR 3 untouched), published before Slice 40 locks.
3. **Spike S4 — Clipart modernization (`Item 7`):** **Option B selected** —
   Option A Parrotfish `anemone` card transform for legacy `0.2.14` docs, **plus**
   Edition `0.2.21` icon-badged catalog cards and pre-layout 3-tier
   `architecture` sizing (`0.2.8`–`0.2.17` digests remain frozen).

---

## Item 1 — `[provider: "k8s"]` in `@diagram infrastructure`

- **Before (`0.2.14` / `0.2.17`):**

  ```coral
  @diagram infrastructure
  @coralVersion "0.2.14"
  eks k8s [provider: "k8s"] as "EKS Cluster"
  ```

  Rejected with `coral.infrastructure.provider.unknown` (`VALID_PROVIDERS_0214`
  at `candidate028.ts:456` only lists `'aws'`, `'azure'`, `'gcp'`, `'generic'`),
  contradicting `0.2.20` Slice 50's `K8s` badge rendering in `parrotfishCore.ts`.
- **After (`0.2.21`):**

  ```coral
  @diagram infrastructure
  @coralVersion "0.2.21"
  eks k8s [provider: "k8s"] as "EKS Cluster"
  ```

- **Canonical Printed Output:** Unchanged authored token `[provider: "k8s"]`;
  `renderText` emits `[k8s]`, Anemone renders the `K8s` pill badge.
- **Diagnostics:** `0.2.14`/`0.2.17` keep `coral.infrastructure.provider.unknown`.
  `0.2.21` accepts exact lowercase `"k8s"` only; `"K8s"`, `"kubernetes"`, and
  other unknown strings reject with `coral.infrastructure.provider.unknown`.
- **6-Principle & Collision Check:**
  - *Orthogonality / Composability:* Extends existing `provider` enum set; no
    new syntax slot.
  - *Unambiguous parsing:* Quoted string inside existing `[provider: "..."]`.
  - *Expressiveness / Readability:* Eliminates mismatch with `0.2.20` badges.
  - *Backward compatibility:* `0.2.14`/`0.2.17` diagnostics unchanged.
  - *Keyword collisions:* None.

---

## Item 2 — UML `enum` `literals`, Generic/Optional Types, Modifiers & `uml-note`

- **Before (`0.2.8`–`0.2.17`):**

  ```coral
  @diagram uml-class
  @coralVersion "0.2.14"
  Status enum {
    literals { OPEN }
  }
  ```

  - `enum { ... }` enters `portOnlyScope` -> `coral.syntax.node.body.invalid`.
  - `List<Order>` / `String[]` fail `scan()` (`coral.syntax.token.invalid` on
    `<`/`>` at `candidate028.ts:367`) or `isBareId` (`coral.uml.member.invalid`,
    `coral.uml.operation.parameter.invalid`,
    `coral.uml.operation.return-type.invalid` at
    `candidate028.ts:1329,1377,1406`). (The Mermaid transpiler separately maps
    sanitized types to loss code `mermaid.class.member-type.sanitized`.)
  - Omitting `: Type` fails; `abstract`/`static` are rejected; `uml-class` has
    no `uml-note` symbol or `annotation` edge style (`notations/uml.ts:3–22`).
- **After (`0.2.21`):**

  ```coral
  @diagram uml-class
  @coralVersion "0.2.21"
  Status enum {
    literals {
      OPEN
      CLOSED = "closed"
    }
  }
  Entity class [abstract] {
    attributes {
      - items: List<OrderItem> [static, readonly]
      + rawTag
    }
    operations {
      + snapshot(keys: String[], raw): Map<String, Object> [abstract]
    }
  }
  n1 note as "Immutable status values"
  n1 -> Status [annotation]
  ```

- **Exact Grammar & Scanner Rules (`0.2.21`):**
  - **Classifier bracket modifier (Simplification #1):**
    `id [=] class|interface|enum [abstract | static]` inside the existing node
    bracket list (keeping `id [=] kind [...]` uniform across all 13 notations;
    no two-token prefix modifier before `node_kind`). `abstract`/`static` match
    `Classifier.modifiers` in `graph-ir-4.0.candidate.schema.json:1415–1418`,
    where `readonly`/`derived` are disallowed on classifiers. Duplicates,
    `readonly`/`derived`, or classifier modifiers on non-classifier kinds emit
    located errors.
  - **Member modifiers:** Attributes and operations accept `[...]` containing
    distinct tokens from `abstract | static | readonly | derived` (matching
    `graph-ir-4.0.candidate.schema.json:1216–1220,1268–1272`); duplicates or
    unknown tokens emit a located diagnostic.
  - **Lexer (`scan()` in `candidate028.ts`):** Emit `<` and `>` as single
    delimiter tokens only inside UML type spans without perturbing connector
    tokens (`<-`, `->`, `<>`, `#|>`), so operator scanning remains unambiguous.
  - **Enum compartments:** `enum { literals { ... } }` maps to `Classifier`
    `kind: 'enum'` (`literals` required; empty `literals {}` emits an empty
    compartment error or accepts empty array only if approved — **proposed:**
    accept `literals {}` with `items: []`, matching `attributes {}`);
    `attributes { ... }` inside `enum` is rejected with a located error
    (`graph-ir-4.0.candidate.schema.json:1556–1570`); optional `operations {}`
    is allowed.
  - **`uml-note` catalog addition (`uml-class@1.1.0`):** Adds `uml-note`
    (`symbols0221` in `packages/render/src/symbols/uml.ts` and
    `notations/uml.ts`) + `annotation` edge style (`edgeStyles0221` /
    `connectionRules0221`), stored as a non-classifier `GraphNode` in GraphIR 4.
    Disambiguated from `uml-sequence`'s `note "..." on ...` statement keyword
    (`candidate028.ts:1844`) by diagram type and grammar position; `note` is
    added to `tree-sitter-coral/grammar.js` contextual `identifier` rescue.
- **Canonical Printed Output:** Preserves `literals { ... }` in authored order
  (optional `= "value"`), preserves generic/array type spellings verbatim,
  omits `: Type` when absent, emits modifiers alphabetically inside `[...]`
  when rewritten by the source writer, and emits `note` + `[annotation]`.
- **Diagnostics:** `0.2.8`–`0.2.17` unchanged. `0.2.21` reports located
  diagnostics for invalid modifier placement/duplicates, malformed `<...>`
  generic brackets, `attributes` inside `enum`, and unmapped member syntax.
- **6-Principle & Collision Check:**
  - *Orthogonality:* Reuses `attributes`/`operations` compartment grammar and
    bracket modifiers; `uml-note` matches `block`/`erd`/`infrastructure` notes.
  - *Composability:* Composes cleanly with Mermaid `classDiagram` transpilation
    (closing `enum-literals`, `member-type`, `modifier.abstract`, and
    `type.defaulted` loss codes).
  - *Unambiguous parsing:* Classifier modifiers reuse the existing node bracket
    list (`id [=] kind [...]`) with no two-token prefix lookahead; `literals`,
    `abstract`, `static`, `readonly`, `derived`, and `note` remain contextual
    (never globally reserved); `tree-sitter-coral` updates
    `[$.compartment, $.identifier]` and `identifier` rescue.
  - *Expressiveness / Readability:* Familiar UML syntax aligned with
    `@graph-ir/core@0.2.4`.
  - *Backward compatibility:* `0.2.8`–`0.2.17` unchanged; `uml-class@1.0.0`
    digest stays frozen while `0.2.21` pins `uml-class@1.1.0`.

---

## Item 3 — `uml-state` (`0.2.21`) Behaviors, Pseudostates & Orthogonal `region`

- **Before (`0.2.17`):**

  ```coral
  @diagram uml-state
  @coralVersion "0.2.17"
  Active state as "Active"
  ```

  Opening `{` on `state` fails with `coral.syntax.node.body.invalid`; no
  `history`, `deepHistory`, `entryPoint`, `exitPoint`, `terminate`, or
  orthogonal `region` exists (`mermaid.state.concurrency.dropped`).
- **After (`0.2.21`):**

  ```coral
  @diagram uml-state
  @coralVersion "0.2.21"
  Active state as "Active" {
    behaviors {
      entry "startTimer()"
      do "pollQueue()"
      exit "stopTimer()"
    }
  }
  Super composite as "Processing" {
    h history
    hs deepHistory
    ep entryPoint
    xp exitPoint
    term terminate
    r1 = region "Network" {
      Connected state as "Connected"
    }
    region {
      Flushing state as "Flushing"
    }
  }
  ```

- **Rationale for `behaviors { entry "..." }` instead of `entry / ...`:** `/`
  collides visually and lexically with `//` comments and edge-label action
  separators; Coral's keyword + quoted-string line syntax matches `uml-sequence`
  notes and `@symbol` metadata.
- **Scoping & Lookahead Rules:**
  - `behaviors { ... }` is permitted inside `state`, `composite`, and the
    `group` alias (matching UML 2.5 composite entry/do/exit semantics).
  - Both named (`r1 = region "Label" {`) and unlabeled (`region {`) blocks are
    permitted inside `composite` / `group`, matching `uml-sequence`.
  - **Lookahead disambiguation (`region`):** Because `region` is also an
    `infrastructure` container kind (`candidate028.ts:1530`), in `uml-state` a
    `region` block header matches only when `tokens[0]` is `region` followed by
    a quoted string or `{` (or `id = region ...`); `region state as "US-East"`
    continues to parse as a node named `region`.
  - **`tree-sitter-coral` updates:** Add `literals` and `behaviors` to
    `[$.compartment, $.identifier]` conflicts (`grammar.js:32`) and add
    `literals`, `behaviors`, `entry`, `do`, `exit`, `history`, `deepHistory`,
    `entryPoint`, `exitPoint`, `terminate`, `region`, `abstract`, `static`,
    `readonly`, `derived`, and `note` to `identifier` rescue
    (`grammar.js:275–290`).
- **Canonical Printed Output:** Emits `behaviors { ... }` in order `entry`,
  `do`, `exit` (preserving multiples in authored order), `region` blocks inside
  `composite`, and pseudostate kinds `history`, `deepHistory`, `entryPoint`,
  `exitPoint`, `terminate`.
- **Diagnostics:** `0.2.8`–`0.2.17` unchanged (`uml-state@1.1.0` digest stays
  frozen via Spike S1's `!editionAdmits0221` filter). `0.2.21` uses
  `uml-state@1.2.0`; `behaviors` outside `state`/`composite`/`group`, unknown
  behavior keys, or `region` outside `composite`/`group` emit located errors.
- **GraphIR Boundary (Spike S2 — Option B locked):** `@graph-ir/core@0.2.5`
  adds a typed optional state-behavior contract in GraphIR 4 (GraphIR 3
  unchanged), coordinated before Slice 40 locks. `behaviors { ... }` (`#4`) is
  kept as drafted.
- **6-Principle & Collision Check:** Reuses compartment and `region` block
  patterns; pseudostate words stay profile-local to `uml-state`; strictly gated
  to `@coralVersion "0.2.21"`.

---

## Item 4 — `uml-sequence` `lost` / `found` Single-Endpoint Messages

- **Before (`0.2.8`–`0.2.17`):**

  ```coral
  @diagram uml-sequence
  @coralVersion "0.2.14"
  client participant as "Client"
  // No single-endpoint authoring form exists; [lost]/[found] are rejected.
  ```

  `successorSourceProjection028.ts:222` emits
  `render.capability.sequence-message-kind`, and `scan()` rejects `*` as
  `coral.syntax.token.invalid` (`candidate028.ts:367`).
- **After (`0.2.21`):**

  ```coral
  @diagram uml-sequence
  @coralVersion "0.2.21"
  client participant as "Client"
  m1 = client -> * as "dropped"
  m2 = * -> client as "external event"
  // Optional explicit annotations remain accepted:
  // m1 = client -> * [lost] as "dropped"
  // m2 = * -> client [found] as "external event"
  ```

- **Scanner, Port & Connector Edge Cases (Simplification #2):**
  - `scan()` emits `*` as a standalone punctuation token (used strictly as a
    wildcard endpoint in `uml-sequence` `0.2.21`; illegal elsewhere).
  - Wildcard endpoints reject `:port` qualifiers (`*:p -> client` and
    `client:p -> *` emit located errors — missing endpoints have no port
    owner; port on the real participant side is also rejected unless explicitly
    scoped in a future edition).
  - Only forward solid `->` arrows are admitted with `*`; reverse arrows
    (`client <- *`), dashed/bidirectional/Crow's Foot connectors, and `* -> *`
    emit located errors.
  - `client -> *` infers `lost` automatically; `* -> client` infers `found`
    automatically. `[lost]` on `client -> *` and `[found]` on `* -> client` are
    optional explicit annotations. Mismatched `client -> * [found]` and
    `* -> client [lost]` emit located errors.
- **Canonical Printed Output:** Preserves `client -> *` / `* -> client` (and
  optional `[lost]`/`[found]`) with optional `as "..."` label. Under locked
  **Spike S2 Option B** (`@graph-ir/core@0.2.5`), GraphIR 4 carries optional
  `label?: string` on `lost`/`found`.
- **Diagnostics:** `0.2.8`–`0.2.17` reject `*` and `[lost]`/`[found]`.
  Slice 40 checks `packages/language/src/sequence.ts`
  (`validateSequenceInteraction`) for single-endpoint integrity.
- **6-Principle & Collision Check:** Reuses `[lost]`/`[found]` already listed
  in `KNOWN_RELATIONS_0214['uml-sequence']`; `*` cannot collide with Coral
  identifiers; strictly gated to `@coralVersion "0.2.21"`.

---

## Item 5 — Optional ERD Column Comments (`columns { ... }`)

- **Before (`0.2.14` / `0.2.17`):**

  ```coral
  @diagram erd
  @coralVersion "0.2.14"
  orders entity {
    columns {
      id uuid [pk]
    }
  }
  ```

  Mermaid `erDiagram` column comments are dropped
  (`mermaid.er.column-comment.dropped`).
- **After (`0.2.21`):**

  ```coral
  @diagram erd
  @coralVersion "0.2.21"
  orders entity {
    columns {
      id uuid [pk] as "Immutable surrogate key"
    }
  }
  ```

- **Storage, Rendering & Grammar Notes:**
  - Stored as optional `comment?: string` on entries in
    `node.properties.erdColumns0214`, emitted as secondary/tooltip text in
    `renderText` and SVG `<title>` / structured cell tooltip (never inflating
    required column box width unless configured).
  - `candidate028.ts:1229–1305` already accepts non-numeric type args such as
    `varchar(max)` (only `tree-sitter-coral/grammar.js:201` needs updating).
- **Canonical Printed Output:** Appends `as "..."` after optional column bracket
  flags; omits when absent.
- **Diagnostics:** `0.2.14`/`0.2.17` reject trailing `as "..."` in `columns`;
  `0.2.21` accepts quoted strings only — unquoted tokens after `as` emit a
  located error. `as` remains valid as a bare column name or type word.
- **6-Principle & Collision Check:** Reuses Coral's universal `as "..."` clause;
  zero ambiguity after optional `[...]`; additive under `0.2.21` with zero
  catalog digest impact.

---

## Item 6 — Graph-Interchange `:port` Shorthand (`Language 1.4.0`)

- **Before (Graph-Interchange `@graph` reader, `Language 1.3.0`):**

  ```coral
  api -> db data {"sourcePort":"out","targetPort":"access"}
  ```

  Canonical output (default):

  ```coral
  api -> db data {"sourcePort":"out","targetPort":"access"}
  ```

- **After (Graph-Interchange additive opt-in, `Language 1.4.0`):**

  ```coral
  api:out -> db:access
  ```

  Canonical printed output — default (`portShorthand` omitted/`false`):

  ```coral
  api -> db data {"sourcePort":"out","targetPort":"access"}
  ```

  Canonical printed output — opt-in (`portShorthand: true`, matching
  `edition: '0.2.8-preview'` behavior already in `printer/index.ts:569–603`):

  ```coral
  api:out -> db:access
  ```

- **Real `scanEdgePrefix` (`compactEnd.ts:108–196`) Collision Cases:**
  - Quoted IDs containing colons (`"api:1" -> "db:2"`): colons inside quotes
    stay part of the node ID, never parsed as ports.
  - Whitespace-free arrows (`api:out->db:access`): `:` binds tightly to the
    preceding identifier and stops before `-`, `<`, `>`, `(`, or whitespace.
  - Compact relationship ends (`api:out(1..* "role") -> db:access`): port
    attaches strictly before `(` multiplicity/role clauses.
  - **Bare identifiers only (Simplification #3):** `:port` shorthand in
    Graph-Interchange accepts **bare identifiers** only (`api:out ->
    db:access`), matching saved-source `@diagram` (`candidate028.ts:1004`
    `isBareId`). Quoted port shorthand (`api:"out:1"`) is excluded so both
    dialects stay identical; exotic port IDs keep
    `data {"sourcePort":"out:1"}`.
- **Diagnostics:** Supplying both `api:p1` and `data {"sourcePort":"p2"}` emits
  a located conflict error (`coral.edge.port.conflict`); empty port after `:`
  emits a located syntax error.
- **Specification Scope:** Bumping `CORAL_LANGUAGE_VERSION` from `'1.3.0'` to
  `'1.4.0'` in `packages/language/src/spellings.ts:24`, `SPEC.md` §1.1, and
  `check:language-spec` is scoped explicitly in Slice 40 (or deferred if the
  owner prefers holding Item 6 out of `0.2.21`).
- **6-Principle & Collision Check:** Aligns Graph-Interchange with saved-source
  `@diagram` `:port`; backward-compatible with `data {"sourcePort":...}`.

---

## Item 7 — Edition `0.2.21` Routing Defaults, `validation.rules`, Crow's Foot Strict & Clipart Cards

- **Before (`0.2.14` / `0.2.17`):**
  - `spatial.ts:5532–5541` overrides `block`, `architecture`, and `erd`
    `POLYLINE` profiles to `'orthogonal'`; `routeGeometry.ts:17` and
    `validateFinalRoutes028` omit `'splines'`, orthogonalizing `sketch` curves.
  - Catalog `validation.rules` (`15` rules across `7` notations: `flowchart` 2,
    `aiml` 3, `code` 1, `bpmn` 1, `architecture` 3, `data-engineering` 3,
    `erd` 2) are never executed; `erd` always returns Chen `partialCard('erd')`.
  - `14` clipart silhouettes (`aiml`, `data-engineering`, `infrastructure`)
    block icon badges and native `infrastructure` provider pills.
- **After (`0.2.21`):**
  - `@coralVersion "0.2.21"` honors `layoutProfile.edgeRouting` natively
    (`POLYLINE` on `block`/`architecture`/`erd`, `SPLINES` on `sketch`,
    overridable via `layout [edgeRouting: ...]`) with native Coral slot
    spreading, anti-hairpin (`< 30°`), and self-loop coordination (Spike S3
    confirmed `libavoided-js@0.1.3` ignores `'polyline'`). Legacy
    `0.2.14`/`0.2.17` docs keep prior effective routing defaults.
  - Under `@coralVersion "0.2.21"` + `@conformanceLevel strict`, U2 evaluates
    the **`13` active catalog rules across `6` notations** (`flowchart`, `aiml`,
    `code`, `bpmn`, `architecture`, `data-engineering`). The **`2` Chen-only
    rules** in `packages/render/src/notations/erd.ts:113–128`
    (`relationship-binary` on `erd-relationship` and `attributes-connected` on
    `erd-attribute`) are explicitly excluded/superseded by `validation0221` and
    the new Crow's Foot `erd` strict U2 rule card (`connectionRules0221` permits
    `entity -> entity`, `0.2.14` `block`/`architecture`, `uml-state`, and
    `uml-note`). Slice 50 audits existing strict `architecture` fixtures for
    single-target load balancers and direct `actor -> database` edges.
  - Clipart modernization follows the locked **Spike S4 Option B** ruling:
    Option A Parrotfish `anemone` card transform for legacy `0.2.14` docs,
    **plus** Edition `0.2.21` icon-badged catalog cards and pre-layout 3-tier
    `architecture` card sizing (verified against the Light/Dark mockup
    [clipart-vs-card-comparison.html](clipart-vs-card-comparison.html)).
- **Diagnostics:** Legacy `0.2.8`–`0.2.17` conformance reports and catalog
  digests remain unchanged. `0.2.21` strict findings emit located U2 rule IDs
  (`actor-entry`, `database-internal`, `load-balancer-targets`, etc.).
- **6-Principle & Collision Check:** Zero new syntax keywords; reconciles
  documented contracts (`supported-diagram-types.md`, `DRQ-12`,
  `notations/*.ts`) with runtime behavior while preserving backward
  compatibility via edition gating.
