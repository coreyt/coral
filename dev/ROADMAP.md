# Coral Roadmap

## Shipped in 0.2.3

0.2.2 was an unpublished engineering baseline. The following capabilities were
first supported and published in 0.2.3:

- manual positions and edge waypoints in the text DSL, through
  `@ (x, y)`, `pinned` and `via (x, y)` clauses;
- live port-compatibility colours during connection gestures — and connection
  gestures at all, which did not previously exist: dragging off a handle never
  created an edge, because no `onConnect` handler was wired anywhere;
- PlantUML import as a structured, diagnostic line importer with an explicitly
  claimed subset, and conversion-loss reporting across every importer;
- SVG, PNG, JPEG and HTML export from one serializer shared by the editor and
  the MCP server, with deterministic text measurement;
- spatial feedback, one shared retry budget, and output-format control in the
  optional LLM generation;
- accessible semantics for the graph, keyboard operability, focus management,
  and the shortcuts the command palette advertised but never mounted;
- the reference shell composed from its extracted panes;
- browser-level Playwright coverage for format switching, save and export,
  recovery, keyboard focus, and the lazy speech worker;
- `@coral-viz/viz` and `@coral-viz/mcp-server` at 80% statements, lines and functions
  and 75% branches, enforced in CI;
- recorded and enforced large-graph performance budgets;
- a decision on Tree-sitter as the runtime parser, and a design for opt-in
  collaboration and hosting.

## 0.2.3 post-release completion

The published artifact is immutable. These tasks close implementation or
evidence gaps in work already attributed to 0.2.3; changed packages ship in
0.2.4 or later. See the archived
0.2.3 completion plan.

- Completed: the end-to-end font path behind issue #33 now covers the document,
  canvas and layout, recovery, shared editor/MCP exports, portable assets,
  real-browser behavior, and packed React 18.3/19 consumers.
- Completed: canvas precision interactions
  now have complete node/waypoint gestures, exact history and persistence,
  36 passing Chromium cases, and first-failure artifact retention.
- Completed issues #60 and #61 beyond R-025's narrower spatial-context and
  shared-budget contract: spatial outcomes, distinct retry strategies,
  backoff, and opt-in telemetry.
- Completed the #58 AI/data/sketch library and #62 Mermaid-generation evidence
  closure with current render/editor browser boundaries and the exact release
  gate; all 0.2.3 post-release completion slices are accepted.

## 0.2.4 released

Published as `v0.2.4` on 2026-09-11. All planned slices and required release
closure gates are complete.

- **Coral DSL fidelity.** Give every valid JSON-safe GraphIR field currently
  reported by `printWithDiagnostics` a lossless Coral spelling, except derived
  source information, internal reserved properties, and invalid runtime values;
  migrate the remaining silent or hand-written in-repo Coral emitters to that
  shared diagnostic printer.
- **The 0.2.x compatibility gate.** Permit additive public API changes only;
  compare against the published 0.2.3 declarations and exports, execute packed
  consumers on React 18.3 and 19, and retain `@graph-ir/core@0.2.0`.
- **The shell's state.** Completed in Slice 40: the live coordinator and
  presentational shell are extracted, `App.tsx` is a 12-line composition root,
  and revision-owned transitions protect text, layout, recovery, LLM, and
  undo/redo state. The editor keeps one private
  font-aware adapter while cross-package ELK consolidation and budgets remain
  in Slice 60.
- **Editor coverage.** Slice 35 gates `@coral-viz/diagram-editor` at 80%
  statements, lines, and functions and 75% branches after removing unreachable
  code. Slice 40 completed the same floor per new critical state owner.
- **Pointer-free creation.** Slice 50 implementation, design review, code
  review, and automated gates are complete for keyboard node/edge creation,
  structural history, focus, and live feedback. NVDA/Windows and
  VoiceOver/Safari compatibility are experimental, untested targets in 0.2.4;
  their optional manual records do not block verification or release.
- **Browser interaction and ELK budgets.** Slice 60 consolidates one
  compatibility-focused shared ELK engine, enforces cold/warm layout budgets at
  100, 500, and 2000 nodes, and adds one serial 500-node drag/zoom gate on the
  attributable controlled release machine. GitHub-hosted shared runners do not
  enforce hard timing budgets. Broader
  interaction timing remains functional evidence rather than a release budget.
- **Notation-aware reflow (#51).** Slice 60 adds conservative opt-in layout
  profiles with sparse explicit document overrides taking precedence. Only the
  reference editor's initial/reflow path moves ELK to a worker; public viz,
  Node, and MCP calls retain their direct execution contracts.
- **Structured text editing (#63 and #64).** Add range-based parse-error
  decorations first, then optional deterministic entity highlighting on the
  same editor foundation.

## 0.2.5 scope (historical / shipped baseline)

Historical planning record; 0.2.5 through 0.2.17 have shipped (with PWA later
retired in favor of online-only delivery). 0.2.5 productized Coral as a static
desktop web application while preserving the public package contracts. The
release ladder delivered the Node 26/npm 12 foundation and governance
prerequisites; credential persistence remediation; online/fallback behavior;
canonical Pages and integrity checks; Welcome, examples, Help/About;
audience-separated documentation; package embedding and compatibility evidence;
archive cleanup; and exact external release closure. Node 24 remains the public
minimum-runtime consumer control.

The UX collaboration allocated Slice 45 to design/assessment, Slice 46 to the
visual system, Slice 47 to text-first editing, AI transactions, robust undo and
layout reconciliation, and Slice 48 to internal semantic-lint assessment/future
handoff. Semantic lint does not ship or notify users. Syntax findings
offer notification → full error → explicit Fix, with no autocorrect/autocomplete;
Slice 47 owned manual HITL retry/Fix UX validation. End-user documentation moved
to Slice 60 (formerly 50); library documentation moved to Slice 65 (formerly
60). Slice 49's LLM accuracy/corpus/repair work completed at its bounded scope.
Slice 50 owned spatial-intent architecture reconciliation and the versioned
handoff, not the entire proposed spatial implementation. Slice 51 completed the
packaged Coral Language Specification 1.0.0 authority, total GraphIR 2.0
disposition, and conformance boundary. Slice 52 owned the named implementation
deltas and minimum coordinated GraphIR/Coral spatial-intent vertical slice;
Slices 53–59 remained unallocated. See the release plan and integration task
list.

## Assigned to 0.2.7

These allocations are earlier planning records, not automatic 0.2.8 release
gates. The 0.2.8 working plan controls that release's
proposed scope.

- **Port-reference shorthand.** Directed by the user on 2026-09-27: naming a
  port through `data {"sourcePort":"interact","targetPort":"in"}` is too
  clumsy. Coral source gains a concise endpoint spelling (candidates
  `user:interact -> api:in` or `user.interact -> api.in`), chosen at a
  before/after HITL notation review. See 027-R4 in the
  0.2.7 requirements and Slice 5 of the
  0.2.7 plan.

- **Map Mermaid ER cardinality into relationship ends.** Deferred from Slice
  52 (D52-3) by the user on 2026-09-23. The importer
  (`packages/language/src/formats/mermaid.ts` `parseER`) still stores
  `sourceCardinality`/`targetCardinality` strings in edge properties, so
  imported ER diagrams render no cardinality, and about 270 LLM corpus files
  under `packages/diagram-editor/test/llm/fixtures/corpus` inherit that
  spelling. Scope, measured in the Slice 52 analysis:
  - map `||`, `|o`/`o|`, `}o`/`o{`, `}|`/`|{` to the fixed GraphIR markers
    (`one`, `zero-or-one`, `zero-or-many`, `one-or-many`), marker only
    (recommended), or record a decision to add multiplicity;
  - teach the syntax-defect injector's edge pattern compact ends, so the
    corpus keeps its 570 defects;
  - regenerate `coral/`, `defects/syntax/`, and `manifest.json` in the same
    commit as the importer change (corpus-integrity compares them);
  - rewrite the 9 hand-authored semantic defects and 5 explanations, and the
    `semantic-defect-taxonomy.ts` cardinality text;
  - record offline `accuracy-scoring` and `verify-corpus-repairs` baselines
    before and after (no live LLM run is needed);
  - note in `CHANGELOG.md` that Mermaid ER JSON output gains
    `sourceEnd`/`targetEnd` instead of the properties, and decide whether the
    `..` non-identifying lines and word aliases join the supported subset.

- **Restrict runtime spacing to space and tab.** This earlier 0.2.7 assignment
  is implemented on the 0.2.8 branch. Header, body, and graph-only interchange
  readers locate illegal Unicode token separators at exact UTF-16 ranges;
  runtime/native Tree-sitter parity and editor/MCP propagation are recorded in
  the D5 closure checkpoint.
  The `runtime-unicode-spacing` implementation delta now records the resolved
  branch state.

- Explicit context-menu **Show in diagram** and **Show in source** navigation.
  Slice 45 records behavior stubs only for 0.2.5. Text editing must remain quiet:
  no automatic diagram highlighting or navigation from typing/caret movement.
  See D05.

- **Spatial-intent remainder.** Connector/edge-referencing constraints,
  label-placement execution/gestures, general reference expansion, and raw
  solver controls require coordinated GraphIR/DSL, routing, validation,
  migration, and round-trip evidence. See the
  [Visual Rendering Specification](designs/visual-rendering-specification.md).

- **Remove the 0.2.6 sunset worker.** Delete
  `packages/diagram-editor/public/sw.js`, forbid `sw.js` again in
  `scripts/online-delivery.mjs`, drop `delivery.sunsetWorker` from the release
  policy, and restore the e2e absence assertion.

- **Re-evaluate the gitleaks gate.** In 0.2.6 the scanner tests skip when no
  binary is present, detection uses a fixture-only configuration rather than
  `.gitleaks.toml`, and the pinned version is not tied to the CI install.
  Decide whether to fail in CI, scan the fixture with the repository
  configuration, and verify the installed version.

- **Enforce declared notation validation rules.** Architecture
  `mustConnectTo`/`notDirectlyConnectedTo` and rule-level `variant` are
  declared but not enforced by `validateNotation`; Slice 50 verified only
  their catalog references.

- **Unify symbol and variant resolution.** Render `validateNotation`
  `effective()`, viz `extractNodeInfo`, and editor `effectiveSymbolId` /
  `buildNodeConnectionInfo` hand-copy the legacy symbol/variant rules, and
  render `renderSymbolId` resolves legacy symbol-ID types differently. In
  particular, the editor canvas projects a legacy symbol-ID `type`, while the
  SVG render scene currently leaves that legacy node without a symbol.

## Outside 0.2.8 — future allocation

- **Animated GIF export.** Pursue in a future release, not as a 0.2.8 gate.
  Export authored connector motion—including its resolved `animated`
  direction, line treatment, and end decoration—as an animated GIF after
  the portable animation model and shared scene behavior are established.
  Define frame timing/looping, deterministic capture, output size and quality,
  static fallback, and capability/accessibility notices before assigning a
  release. The 0.2.8 static-export policy is recorded in the
  connector operator/style review.
- **UML sequence lost/found rendering.** In 0.2.8, the recursive GraphIR
  successor reserves a portable message representation with one known and
  one explicitly missing endpoint; this does not make lost/found renderable.
  A later release must lay out and render the missing-end black dot in the
  shared sequence scene, then verify canvas, SVG, browser, accessibility,
  and export behavior without inventing a participant or silently treating
  the message as ordinary. Decide the corresponding Coral source and import
  authoring contract as part of that work. See the
  0.2.8 plan and
  sequence appearance review.
- **Explicit port override/subtraction.** A future language and resolver
  design may let an author deliberately replace or remove a catalog port,
  with unmistakable source syntax and diagnostics. In 0.2.8, authored ports
  are additive and same-ID collisions are errors; ordinary port declarations
  must never silently override a bundled symbol's ports. This is distinct
  from the 0.2.8 conformance-exception mechanism.
- **Opt-in generated relation captions.** Reserve this as a future
  language/render extension, not 0.2.8 grammar. A setting (candidate name
  `common_notation`) would be off by default. When enabled, a selected
  notation profile could display generated captions such as `«calls»` and
  `«reads»` (U+00AB/U+00BB) on rendered connectors only; the guillemets are
  not Coral source syntax. An explicitly authored connector label must
  override the generated caption. Before implementation, decide whether the
  caption comes from an authored relation or profile-specific inference,
  define its provenance and diagnostics, and test default-off behavior and
  override precedence. Do not silently invent graph relationship meaning.
- **AI/LLM language reliability and preservation-first editing.** The
  LLM–language reliability scope
  is the primary proposal. The
  diagram-editing scope is its
  companion for bounded, source-preserving modification of existing diagrams;
  the [research synthesis](designs/llm-coral-language-reliability.md) provides
  supporting evidence. All need further review, including interaction and
  transaction granularity. Neither a new AI edit protocol nor review/accept/
  discard UI is a 0.2.8 gate; the 0.2.8 transaction authority must still handle
  the existing AI path correctly.
- **Full Mermaid 12 sequence compatibility.** The 0.2.8 recursive sequence
  import is a frozen, named subset with explicit unsupported-form diagnostics.
  Complete Mermaid 12 construct, configuration, safe-action, and cross-surface
  parity need a separate importer matrix and release allocation.
- **Mermaid ER cardinality mapping.** Move ER end tokens into GraphIR markers,
  regenerate the affected corpus, and review JSON compatibility. The earlier
  detailed allocation remains above; it is not a 0.2.8 gate.
- **Show in diagram / Show in source.** Add explicit source/canvas navigation
  commands later; do not make typing trigger navigation. The earlier behavior
  notes remain above.
- **Gitleaks hardening.** Decide scanner availability, repository rules, and
  pinned CI version in separate security work. Existing release-security gates
  still apply; the earlier audit notes remain above.

## Undecided Release

- **UML enum literal bodies.** Define bounded Coral syntax and portable mapping
  for enum members such as `OPEN` and `CLOSED` , with source preservation and
  located diagnostics. Verify parsing, rendering, save/reopen and export before
  restoring those members to the Welcome example; the author explicitly deferred
  them beyond 0.2.8.

- **Broader spatial references.** Design portable reference kinds beyond the
  approved node/group, named-edge/label and route-anchor boundary, including any
  cross-document or visual-part references. Define identity, geometry, cycle
  handling and source syntax before release allocation.
- **Raw solver controls in saved source.** Review whether any raw engine/solver
  setting deserves a portable authored contract rather than transient API
  options. Define validation, deterministic behavior and cross-engine meaning
  before adding such syntax.
- **Flowchart canonical rule expansion.** Audit remaining ISO 5807 obligations
  and any proposed branch-label policy beyond the two bounded 0.2.8 decision
  rules. Distinguish provable graph conditions from logical branch exclusivity
  and report unavailable evidence honestly.
- **BPMN canonical rule expansion.** Review event refinements, gateways and
  broader canonical obligations beyond the eight bounded 0.2.8 rules. Keep
  semantic process, participant, lane and Message Flow scope explicit until a
  typed ownership model and tests exist.
- **UML class canonical rule expansion.** Review classifier and relationship
  obligations beyond the bounded open-triangle inheritance rule, including
  ownership, multiplicity, realization and generalization-set checks. Approve
  provenance, severity and evidence before enforcement.
- **UML sequence canonical rule expansion.** Review additional kind/operator
  compatibility and broader UML obligations beyond the two bounded 0.2.8 rules.
  Do not infer unrepresented lifetime or interaction semantics from
  character/SVG appearance.
- **Block profile rules.** Decide any profile-specific constraints beyond shared
  0.2.8 symbol/port/integrity checks. Do not infer SysML semantics from the
  profile name.
- **Architecture profile rules.** Define a bounded architectural notation
  contract before adding profile-specific rules. Generic service/boundary
  artwork does not establish external architecture-framework or UML component semantics.
- **AI/ML profile rules.** Decide which diagram-specific rules can be supported
  by portable model evidence. Rendering a training or model glyph does not prove
  executable ML semantics.
- **Code profile rules.** Define a bounded code-diagram rule contract before
  enforcement. Do not turn the notation into source-code analysis or a language
  type checker.
- **Data-engineering profile rules.** Approve any domain rules beyond shared
  checks and explicitly registered relations. Do not infer batch/stream or
  data-platform behavior from line styling.
- **Sketch profile rules.** Decide whether a future sketch profile promises
  formal constraints beyond shared checks. Do not silently apply full flowchart
  standards to informal artwork.
- **Bind bundled-symbol ports to anchors by layout.** Directed by the user on
  2026-09-28; rewritten 2026-10-31 by author decision. Bundled symbol ports
  are fixed to one side: the flowchart decision's `yes` output is always
  SOUTH, and nothing rebinds a port to another anchor by layout, so a
  left-to-right workflow forces an awkward route or reflow. 0.2.9 Slice 60
  delivered separate anchors and ports for document-local user symbols
  ([REQ-D2](requirements/system-requirements.md#req-d2-self-contained-document-local-user-symbols),
  legacy `R-065`); bundled symbols
  are unchanged. Binding a bundled port to the anchor that suits the layout
  changes symbol definitions, handle rendering, connection checks and layout
  port constraints. It needs design and user review, and any Coral source
  change needs the before/after HITL notation review. History: 027-R5 in the
  0.2.7 requirements.
- **Sunset-worker removal.** Remove the retained retirement worker only after
  hosted-client upgrade and rollback evidence proves supported old clients reach
  the successor online application. Keep the byte-exact worker and
  delivery-policy exception through 0.2.8 until that audit passes.

## Assigned to 0.2.8 website completion

- **Slice 80: website rework.** Deliver the Diagram Library launch using the
  retained structure and visual identity drafts on the `website` branch.
  Implement and verify real examples, navigation, editor handoff, responsive
  and accessible presentation, and release delivery. See the
  Slice 80 plan. Prototype preservation is not
  implementation or deployment; later Studio/Handbook phases remain separate.

## Released in 0.2.9

Published on 2026-11-01 as immutable
[`v0.2.9`](https://github.com/coreyt/coral/releases/tag/v0.2.9), from
`56c6c0b5`. All six npm packages, Pages and exact-source final CI are verified;
Slice 70 records the execution.
The development plan completed:

| Slice | Status | Outcome |
| --- | --- | --- |
| 0–9: prework | Slices 0–7 reviewed; Slice 8 reserved; Slice 9 complete | Assess environment/infra, libraries, cruft, draft product/architecture changes, verification, stale documentation and release friction; score proposals and obtain HITL decisions. |
| 10: approved prework implementation | Complete (2026-10-18) | Approved baseline, identity/security, compute and current acceptance corrections implemented and reviewed; controlled performance passed. |
| 12: incorporate MonoTrue updates | Complete (2026-10-18) | Adopt and verify selected MonoTrue updates in the existing character-rendering integration. |
| 20: topology and layout | Implementation complete | Readable node placement, contour contacts and connector routing, protected by shared and consumer checks. |
| 30: language reconciliation and evolution | Complete (2026-10-18) | Establish Specification 1.2.0 and join normative artifacts, conformance, consumers, packages and reference routes; resolve the older version and authority mismatch. |
| 40: shared example catalog | Complete (2026-10-19) | One versioned editor/website catalog with supported source, stable identities, previews and editor handoff. |
| 50: aligned public documentation | Complete (2026-10-19) | Public guides, API/package references and capability/example claims agree with the supported release and shared catalog. |
| 60: custom icons, ports and anchors | Complete; published (2026-11-01) | Portable reusable user symbols with SVG artwork, boundary and interior anchors, closed outlines, port labels and limits, and GraphIR 4 interchange through an updated `@graph-ir/core`. |
| 70: release hardening | Complete; final CI and publication verified (2026-11-01) | Integrated parsing, rendering, editing, export, website and consumer acceptance, including Slice 60; reconcile and fix omissions. |

## 0.2.10 scope (shipped)

Historical milestone summary (`0.2.10`–`0.2.12` completed/superseded ahead of
`0.2.17`). AI integration and renderer robustness shipped within bounded scope.
The AI design and implementation plan defined a compact diagram snapshot,
versioned bounded instructions, deterministic source/GraphIR construction,
staged review, and atomic commit. The model receives the original human query.

Before product work, the hypotheses and experiment protocol tested actual model
behavior, native effort sensitivity, and operating limits. Offline experimental
infrastructure exists, verified with scripted responses. No external provider
configuration is qualified, and no paid qualification campaign is authorized.

- **Renderer robustness (approved 2026-11-15, completed).** Phases 1–3 shipped,
  fixing the caption-stencil growth, generated-route rejections, unclear route
  errors, and unwritable hyphenated relations found while drawing the
  coralsmol diagram.
- **Independent symbol and caption sizing (assigned 2026-11-22, shipped).**
  Long captions wrap within their own area while the symbol keeps its size
  using shared Coral geometry.

The first executable profile shipped as flowchart, with explicit capability
coverage for generation, bounded editing, explanations, and spatial
operations.

The `coralsmol` on-device model shipped in `0.2.10` as an opt-in experimental
feature for power users, never enabled by default, under the LFM Open License
v1.0 and with no model-quality gate (owner decisions, 2026-11-15). The design
and rollout plan for upgrading the browser artifact to the verified
`v3.12-inline` Q4 candidate (`wise-bal-v2-v4`, 30/30 evaluation gates and 6/6
pilot checks) lives in
[on-device-model-v312-inline-q4.md](designs/on-device-model-v312-inline-q4.md).

### Historical proposals outside 0.2.10

These older 0.2.10 exclusions are preserved as historical context (superseded
where noted below):

- MonoTrue v0.2.1 adoption: retained historical proposal, not an AI
  prerequisite.
- Main protection: retained unapplied proposal; neither review nor activation
  was allocated in 0.2.10.
- Deterministic Mermaid-to-editable Coral conversion (G-42): *superseded —
  shipped in `0.2.17`* via the verified five-family Mermaid transpiler (`0.2.10`
  retained `llm/s70-mermaid-coral` unmerged at the time).
- Full structured visual sequence editing (U3): deferred; the AI operation
  contract did not implement visual mutation parity.
- Composer voice input: disabled outside typed-query AI integration.

## 0.2.11 historical allocation (AI-edit canvas keeping)

- **Revisit AI-edit canvas keeping (owner, 2026-11-16).** `0.2.10` shipped H3
  on every AI edit: before an edit is reviewed, Coral writes the canvas place of
  each node a fresh layout would move, so neither Apply nor reopening moves
  it. Evaluating diff size, edit latency, inserted nodes among kept ones, and
  whether H3 on placements only is preferable remains follow-up review work.

## 0.2.12 scope (superseded / historical)

The document-local custom-symbol assignment moved to `0.2.9` Slice 60 by
author direction on 2026-10-21; `0.2.12` served as the clean public open-source
launch milestone with no remaining custom-symbol implementation.

## Early-market priorities

The current feature train follows the market research, ranked priorities, and
`0.8.0` public beta direction committed in
[01-market-research-chasm-report.md](designs/early-market-strategy/01-market-research-chasm-report.md),
[04-top-10-missing-features-early-market.md](designs/early-market-strategy/04-top-10-missing-features-early-market.md),
[07-mermaid-replacement-readiness.md](designs/early-market-strategy/07-mermaid-replacement-readiness.md),
and
[08-mermaid-launch-acceptance.md](designs/early-market-strategy/08-mermaid-launch-acceptance.md).

Coral is positioned as a **local-first, programmable diagramming workbench for
engineers and their AI agents**, serving three equally legitimate starting
points: native authoring of living architecture/infrastructure/data-model
diagrams, honest on-ramp migration from existing Mermaid diagrams, and
agent-assisted diagram maintenance where human layout adjustments survive.
Architecture and infrastructure diagrams serve as the flagship demonstration.
Mermaid compatibility follows a deliberate stopping point: make it easy to
bring existing diagrams into Coral, disclose every semantic, layout, or styling
limitation accurately, and continue natively (retaining and tightening the
60-diagram corpus organically from field failures rather than chasing
speculative compatibility inventories).

The feature ranks below preserve the top-ten assessment alongside `0.2.18`
readiness audit findings. Release targets are planning allocations. Each
release still needs an approved implementation plan and verification against
its own exit criteria. Odd patch versions are reserved for hotfixes and
interaction fixes.

| Rank | Capability | Target | Exit evidence |
| --- | --- | --- | --- |
| 1 | Deterministic Mermaid to editable Coral | 0.2.17 released | Flowchart, Sequence, Class, ER and State convert, parse back, render, and report conversion loss (`60/60` corpus pass); semantic/layout/info disclosure tightened in `0.2.20`. |
| 2 | Standalone CLI and verified MCP install | 0.2.17 released | Validate, render and convert work through installed executables with reconciled docs. |
| — | Website V1 bootstrap (in-repo, fork-ready) & Editor pane/zoom overhaul (Step 1) | 0.2.18 released | 5-route Vite 8 MPA with self-hosted fonts and 16th `website` CI job; bottom panel collapsed by default, source pane collapsible (`26%`), `44px` header, and `fitView` capped at `100%`. |
| 3 | Loaded example links and lightweight cue | 0.2.18 released | `15`-entry catalog (`13` notations) with `?example=` / `?entry=mermaid-paste` deep links, `recoverySettled` arbitration, and dismissible `<DeepLinkCue />`. |
| 7 | Curated starter packs in My Icons | 0.2.18 released | `74` Apache-2.0/CC0 icons across `3` lazy-loaded Vite chunks (`0` B browser impact), 3-way conflict resolution, and `16 MiB` quota recovery ready for `0.2.20`'s stencil dock. |
| — | Primary `.coral` Save, CLI `.coral.json` diagnostics & executable website samples | 0.2.20 released | `Ctrl/Cmd+S` saves raw `.coral` (FS Access + Blob fallback; `Save Workspace` keeps `.coral.json`, plus `Copy CLI Render Command`), CLI diagnoses `.coral.json` inputs, website samples generate from `@coral-viz/render@^0.2.20`, and comparison/loss copy is verified accurate. |
| — | Notation-scoped drag-and-drop stencil palette (Step 2) & Craft Hardening | 0.2.20 released | Edition-aware (`0.2.8`/`0.2.14`/`0.2.17` + `My Icons`/`@symbol`) `StencilDock` commits exact `@ (x, y)` in one Undo step; Slice 50/60 visual, routing, and self-loop hardening shipped (`318/318` Chromium E2E). |
| 8a | Lightweight Firefox/Safari smoke & `<800px` read-only view | 0.2.20 released | Desktop Firefox + WebKit authoring smoke passes (`10/10`) and `<800px` `NarrowReadOnlyView0220` cleanly inspects rendered SVGs and `.coral` source. |
| — | Core Diagram Craft & Anti-Forking (`0.2.21`) | 0.2.21 released | Full Track 1 anti-forking backbone & visual craft plus additive `@coralVersion "0.2.21"` edition (`@graph-ir/core@0.2.5`, Language Spec `1.4.0`, MCP Registry `io.github.coreyt/coral@0.2.21`). |
| 5 | Render Action, Markdown/docs integration, anchor-aligned PR diffs, payload budgeting, shared mutation design & initial usability loop | 0.2.22 released | Official Render GitHub Action, `coral publish`/`diff`/`render --out`, pure-XML anchor-aligned diffs, Remark/VitePress/Astro plugins, internal dogfooding, split `@coral-viz/browser` bundles (`./iife <= 855 KiB`, `./iife-modern <= 816 KiB`, `./viewer <= 15 KiB`, eager ESM `<= 280 KiB`), shared mutation-kernel design + joint fixtures, GraphIR `4.0.0` optional-`profile` guards, `@coralVersion "0.2.21"` scaffolding + unpinned fix diagnostics, uncoached `V1`/`V2`/`V4` kit, and upgraded DOT/PlantUML/Structurizr/Mermaid importers (`13`-notation freeze intact). |
| 10 | Local `coral serve` offline workbench, forgiving authoring hints & CLI/MCP polish | 0.2.23 | `#10` offline `coral serve` local workbench (live reload, zero external network requests), actionable "did you mean" diagnostics + notation-aware editor autocomplete, short `coral` CLI polish (`render`, `guide`, `from-mermaid`) + Mermaid-in -> Anemone-out editor deep link, and low-overhead `@coral-viz/mcp-server` hygiene (`anemone` default + compact/file/`txt` output, `coral_generate` cleanup, opt-in `repairCoralDsl`). Multi-host AI/LLM harness packaging (1-click plugin bundle, interactive MCP App UI, 13-notation Skill overhaul, `tectra + coral`) deferred to `0.8.x` after `0.2.24` syntax and `coral_apply_plan` settle. |
| 4, 9a | MCP preservation-first semantic edits, additive human-markup ergonomics & source/diagram navigation | 0.2.24 | Typed operations (`coral_apply_plan`) powered by the promoted `@coral-viz/language` mutation kernel preserve unrelated bytes/comments/pins/routes over stdio with stale-revision rejection; additive human-markup edition eliminates boilerplate (optional/inferred UML sequence/class IDs, concise node shorthand, streamlined default-edition authoring without breaking frozen `0.2.8`–`0.2.21` files); and `#9` bidirectional `Show in Diagram` / `Show in Source` navigation works on large diagrams. |
| 6, 8b, 9b | Canvas bends, visual sequence editing, Edge + a11y catch-up, dense routing & primary `Show HN` launch | 0.2.26 | `#6` canvas bend gestures and `#9` visual sequence edits compile through the shared mutation kernel and survive save/reopen; `#8b` full Edge + keyboard (`UN-12`/`REQ-C3`) + NVDA/VoiceOver audit passes; dense `25–40+` node cross-group routing (`T5`) is tuned; full uncoached `V1`–`V4` + 8-step human+agent flagship test pass ahead of the primary `Show HN` launch. |

The 0.2.17 text renderer adds paginated document and code-comment workflows to
the first two priorities. All 13 notation adapters are included in 0.2.17.
Unallocated odd patch versions (`0.2.19`, `0.2.25`) remain reserved exclusively
for hotfixes and interaction patches.

## Released in 0.2.17

The [closure record](releases/0.2.17/closure.md) links all publication evidence.

- **Plain-Text and ASCII Diagram Renderer.** Replace the hard-deprecated
  `0.2.8` character preview (no longer supported) with a clean plain-text and
  ASCII renderer supporting two first-class profiles: regulated plain-text
  documents (US Letter `72x55` and A4 `72x60` with mandatory `\f` page breaks,
  non-splitting boxes, and paired off-page continuation markers in strict 7-bit
  ASCII) and compact source-code comments (default `utf8-box`, comment-prefix
  width budgeting, and closing delimiter safety), retaining `monotrue-v1` as an
  opt-in third charset. Phase 1 covers `architecture`, `infrastructure`,
  `flowchart`, `erd`, `uml-sequence`, `uml-state` (`0.2.17`), and `uml-class`
  across all five surfaces (`@coral-viz/render`, CLI, MCP, `@coral-viz/browser`,
  and `@coral-viz/diagram-editor`). Phase 2 adds block, BPMN, AI/ML, data
  engineering, code, and sketch.
  See [text-renderer-spec.md](designs/text-renderer-spec.md).

## Released in 0.2.18

The [closure record](releases/0.2.18/closure.md) binds immutable tag `v0.2.18`
(`f14edd1f40a8267353264662cc739710c76dfb75`), all six npm packages, production
Pages, and the `16`-job / `20`-cell hosted CI proof:

- **Toolchain & dependency hygiene (Slice 10):** Upgraded `elkjs@0.12.1`
  (owner-approved `900 KiB` browser IIFE gzip-9 ceiling exemption), rolled up
  `20` npm packages including `markdownlint-cli2@0.24.2`, cleared all
  high/critical audit advisories (`0`), and added the 16th `website` CI job.
- **Standalone `website/` 5-route Vite 8 MPA (Slices 20 & 52):** Built `/`,
  `/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, and `/examples/` with
  self-hosted `@fontsource-variable/*` fonts, single-source `15`-example
  catalog sync across `13` notations, and WCAG 2.1 AA audits, decoupled from
  root workspaces for clean `git subtree split` forking.
- **Editor pane, chrome, and default zoom overhaul (Step 1, Slices 30 & 52):**
  Collapsed `BottomPanel` by default (`ResizeObserver`-measured `>= 30px` strip
  with live error/warning badge), made `EditorPane` collapsible at `26%`
  default width (`Ctrl/Cmd+B`), merged `.coral-document-summary` into the
  bottom strip, trimmed `AppHeader` to `44px`, and added `StrictMode`-safe
  `<CanvasViewportController />` (`padding: 0.08`, `maxZoom: 1.0`, 4-overlay
  `controlSafeFitPadding`, and one-shot re-fit on `<DeepLinkCue />` dismissal).
  See
  [editor-stencil-palette-and-layout.md](designs/editor-stencil-palette-and-layout.md).
- **Deep-linked preloaded examples (`#3`) & curated `My Icons` starter packs
  (`#7`, Slices 40, 50 & 52):** Added `?example=<id>&catalog=1.0.0` and
  `?entry=mermaid-paste` deep links with `recoverySettled` arbitration and
  `<DeepLinkCue />` (`Escape` + focus restoration), expanded `catalog.json` to
  `15` entries across all `13` notations, and shipped `74` Apache-2.0/CC0
  starter icons across `3` lazy-loaded Vite chunks (`0` B impact on
  `@coral-viz/render`/`@coral-viz/browser`) with `Ctrl/Cmd+K` `My Icons`
  access, dark-mode SVG preview parity, 3-way conflict resolution, and `16 MiB`
  IndexedDB quota recovery.

## Standing Per-Release Pillar: Core Diagram Craft & Language Evolution

Every Coral release (`0.2.20` and onward) MUST allocate dedicated scope to
Coral's core value proposition: **diagram layout, routing/flow, visual
rendering across all 13 notations, `.coral` processing, and backward-compatible
language-spec improvements**. All work in this pillar MUST preserve backward
compatibility with frozen saved-source editions (`0.2.8`, `0.2.9`, `0.2.14`,
`0.2.17`) and their SHA-256 catalog digests, gating additive syntax, symbol, or
layout-default changes behind a new `@coralVersion` edition or opt-in option
(with mandatory HITL before/after review for any `.coral` syntax, canonical
printing, or diagnostic change).

> [!NOTE]
> **0.2.20 Allocation & 0.2.21 Revisit Note (Owner Decision, 2026-12-15):**
> Coral `0.2.20` delivers a combined targeted set of zero-syntax-change,
> zero-digest-impact quick wins across **Visual Rendering Craft** and
> **Layout, Routing & Plain-Text Craft** (Slice 50). Deeper Core Diagram Craft
> and Language Evolution items MUST be revisited explicitly in **`0.2.21`** / the
> next planning cycle before `0.2.22` freezes.

## Pending Core Craft Opportunities (Backlog for Every Release)

Audited against released `0.2.18` (`main`). Pull high-leverage items into
dedicated feature slice(s) during each release's Slice 8 prework audit and
mod-10 slice allocation.

### A. Layout, Routing & Flow (Pending)

- **Unify `POLYLINE`/`SPLINES` routing dispatch & post-layout coordination
  (`medium`):** `architecture`, `erd`, and `block` declare `POLYLINE` and
  `sketch` declares `SPLINES`, yet `spatial.ts` overrides `0.2.14+`
  `block`/`architecture`/`erd` to `orthogonal`, drops `POLYLINE`/`SPLINES` from
  `coordinateBatchRoutes0211`, and omits `'splines'` in `validateFinalRoutes028`
  so `orthogonalizeGeneratedRoute029` alters spline curves. Gate default
  changes behind a new edition while giving polyline/spline routes slot
  spreading and contour clearance.
- **Expand `LAYOUT_CORPUS_0211` & `routeCorpus0210` to all 13 notations and
  generalize cyclic/vertical flow alignment (`medium`):** Add `infrastructure`,
  `erd`, `uml-state`, and `uml-sequence` to `LAYOUT_CORPUS_0211` (currently 9
  notations) and expand `routeCorpus0210` beyond 4 notations; fix cyclic/skip
  aborts in `visualFlowAlign0210.ts` and extend `flowchartSpineAlign0211.ts`
  feedback banding to `DOWN`/`UP` layouts.
- **Eliminate hard scale cliffs (`>120` routes / `>80` nodes / `uml-class`
  exclusion) in `batchRouter0211` & `spatial.ts` (`medium`):** Replace `O(N^2)`
  pairwise segment checks with spatial-grid neighbor lookups so larger graphs
  and `uml-class` diagrams receive Stage 3/4 coordination (`E3`/`E4`) without
  regressing `test:performance` budgets.
- **Dedicated self-loop (`source === target`) routing & `labelPlacement`-aware
  corridor coordination (`medium`):** Handle self-loops and edges carrying
  authored `labelPlacement` inside `coordinateBatchRoutes0211` and
  `terminalElbowCandidates` without disturbing standard two-node routes or
  authored `routeIntent` checkpoints.
- **Close `textRenderer` fidelity, `compactLayout` gating & GraphIR sequence
  nesting gaps (`medium`):** Separate flow `direction` hints from pixel
  `position`/`route` when emitting `text.geometry.ignored` (which currently
  disables `compactLayout`), enrich `block`/`aiml`/`data-engineering`/`code`
  beyond generic `[type]` tags, and preserve nested fragments/activations when
  `renderTextGraph(graph)` runs without `InstalledDocument028`.

### B. Visual Rendering & Cross-Notation Craft (Pending)

- **Complete Anemone v2 icon kit, container chrome & `k8s`/cloud provider
  badges (`medium`):** Expand `parrotfishCore.ts` from `12` `ICON_PATHS` toward
  the planned `48`-icon duotone kit, lift the rectangle-only icon-badge gate,
  style `infrastructure` (`vpc`/`public`/`private`/`region`/`cluster`),
  `architecture`, and `bpmn` swimlane containers, and render `aws`/`gcp`/
  `azure`/`k8s` provider badge pills (purely presentation-layer; `0` digest
  impact).
- **Restore Sketch's handwritten aesthetic under `anemone` & broaden `lowfi`
  organic contours (`small`–`medium`):** Pair `@diagram sketch` under `anemone`
  with organic `lowfi` strokes/handwritten register + pastel palettes, and add
  hand-drawn `visualContour028` paths for `cloud`, `note`, and `cylinder`.
- **Bring `uml-sequence` (`anemone`/`parrotfish`) to visual parity & render
  `lost`/`found` endpoints (`medium`):** Upgrade `SequenceTheme` and
  `sequencePrimitives` with rounded activation bars, shadowed participant
  cards, styled notes, and single-endpoint `lost`/`found` black-dot rendering
  while keeping `lowfi`/`hifi` monochrome output identical.
- **Eliminate clipart-over-text collisions in `aiml`, `data-engineering` &
  `infrastructure` (`medium`–`large`):** Replace intricate background clipart
  under centered labels (`brain`, `neural-net`, `funnel`, `lake`, `warehouse`,
  `wave`, `chip`, `dashboard`) with icon-badged cards via Parrotfish decorative
  transforms or edition-gated symbol updates preserving `0.2.8`/`0.2.14`
  digests.
- **Structured `erd`/`uml-class` cell columns (`PK`/`FK`/`UK` pills) & native
  3-tier `architecture` card sizing (`medium`):** Add structured badge/type
  sub-runs and zebra striping inside `classifierPrimitives028` and edition-gate
  pre-layout 3-tier `[technology]`/`description` sizing for `architecture`
  cards.
- **Deepen `uml-state` (`0.2.17+`) visual primitives (`medium`):** Add internal
  behavior compartments (`entry / do / exit`), shallow/deep history `(H)`/
  `(H*)`, entry/exit points, terminate `×`, and orthogonal submachine/region
  partitions via `addedInEdition`-tagged symbols preserving `0.2.8`–`0.2.17`
  catalog digests.

### C. `.coral` Processing & Backward-Compatible Language Spec (Pending)

- **Execute catalog-declared `validation.rules` & unify symbol/variant
  resolution (`medium`):** Wire `mustConnectTo`, `notDirectlyConnectedTo`,
  `minOutgoing`, and `mustBeConnected` into `@conformanceLevel strict` (or a
  new edition gate) and consolidate duplicated legacy symbol/variant resolution
  across `render`, `viz`, and `diagram-editor`.
- **Admit bounded UML `enum` literal bodies, nested sequence fragments &
  `lost`/`found` edges in saved source (`medium`):** Gate admission behind a
  new `@coralVersion` edition across `candidate028.ts` and `printer/index.ts`
  so `0.2.8`–`0.2.17` diagnostics remain unchanged while Mermaid class `enum`
  transpilation and nested sequence fragments stop losing fidelity.
- **Migrate legacy `formats/mermaid.ts` (`erDiagram`, `stateDiagram`) onto
  canonical GraphIR 3 markers & `transpile/mermaid/` (`medium`–`large`):** Move
  `parseER` cardinalities to `sourceEnd`/`targetEnd` Crow's Foot markers and
  `parseState` to hierarchical `0.2.17` `uml-state` under an opt-in/edition
  option with coordinated LLM corpus regeneration.
- **Expand `PlantUML` & `DOT` importers across Coral's canonical notations
  (`medium`–`large`):** Lower PlantUML sequence, class, activity, state, ER,
  and external architecture macros plus DOT HTML `<table>` labels, `record`
  shapes, and compass ports into existing GraphIR 3 structures additively.
- **Reconcile `grammar-028.ebnf` / `implementation-deltas.json`, add
  `provider: "k8s"` & add `:port` shorthand to Graph-Interchange (`medium`):**
  Document shipped `0.2.14`–`0.2.17` grammar productions, additively admit
  `provider: "k8s"` under a new edition, accept optional `id:port` alongside
  `data.sourcePort` in `compactEnd.ts`/`parser/index.ts`, and update
  `tree-sitter-subset`/`llm-reference`/`mcp-explain` deltas.
- **Expand deterministic `repairCoralDsl` coverage & close `printer/index.ts`
  loss paths (`small`–`medium`):** Extend `repairDiagnostic` beyond its current
  `3/16` defect categories (preserving reparse verification and byte-identity
  on valid files) and add opt-in `0.2.14`/`0.2.17` edition printing for
  `description`, `properties`, `routeIntent`, `labelPlacement`, and UML
  compartments.

## Released in 0.2.20

The [closure record](releases/0.2.20/closure.md) binds immutable tag `v0.2.20`
(`3403aeba96ee883a9f559d0d9a4e0815375e9795`), all six npm packages, production
Pages, and the `16`-job / `20`-cell hosted CI proof (`21/21` job entries,
`318/318` Chromium E2E, `10/10` Firefox + WebKit `#8a` smoke, `205/205` route
robustness, and `0` high/critical audit advisories after patching `vite` to
`8.3.7` / `6.4.6` for `GHSA-p4f5-76q4-ffq7`):

- **Primary `.coral` Save, CLI diagnostics & honest Mermaid loss accounting
  (Slice 20, `REQ-F4`):** Made `Ctrl/Cmd+S` save authored `.coral` source on
  source-owned documents (with File System Access write-back and Blob
  fallback), retained **Save Workspace** for `.coral.json`, added **Save As
  (`.coral`)** and **Copy CLI Render Command**, added explicit CLI `.coral.json`
  diagnostics, separated semantic/layout/cosmetic-info Mermaid loss accounting,
  and updated [save-open-and-recover.md](../docs/use/how-to/save-open-and-recover.md)
  and E2E save/recovery specs.
- **Notation-scoped drag-and-drop stencil palette (Slice 30, Step 2):** Shipped
  edition-aware `StencilDock` across `0.2.8`, `0.2.14`, and `0.2.17` notations
  plus `My Icons` and document `@symbol` entries with atomic `@ (x, y)`
  drag-drop and keyboard insertion parity.
- **Executable website samples, grounded copy & `#8a` gate (Slice 40):**
  Generated all website Mermaid samples and `19` SVGs directly from
  `@coral-viz/render@^0.2.20`, removed unqualified `"Verified · 0 loss"`
  claims, grounded `/compare/` copy and scripted-hero illustration framing, and
  shipped `<800px` `NarrowReadOnlyView0220` plus Firefox + WebKit `#8a` smoke
  coverage.
- **Core Diagram Craft quick wins & self-loop hardening (Slices 50 & 60):**
  Shipped `anemone` Parrotfish washes, `k8s` provider badges, sequence theme
  parity, `renderText` `direction` support, 13-notation `LAYOUT_CORPUS_0211`
  coverage, spatial-grid neighbor lookup, and self-loop routing fixes while
  preserving frozen `0.2.8`–`0.2.17` catalogs (`0 B` diff on
  `packages/render/src/symbols/*`).

## Released in 0.2.21

The [closure record](releases/0.2.21/closure.md) binds immutable tag `v0.2.21`
(`51bb93c71b1cdf21a30f4b2dfb48a99c6e588f19`) to product commit
`5c22a7258db006d7e230c08a4a1d8b92c1c0ebeb` (`21/21` CI jobs, 6 npm packages,
production Pages, and MCP Registry `io.github.coreyt/coral@0.2.21`):

- **Full Track 1 (Zero-Edition Craft & Anti-Forking Backbone):** Digest-isolation
  guardrail (`snapshotFor0217`), single symbol-geometry adapter, unified
  edition-aware symbol/variant/container/relation resolution (retiring stale
  `notationSemantics.ts` drift and unblocking `infrastructure`/`erd`/`uml-state`
  in AI + Command Palette), live-canvas `<defs>` & Anemone parity, WCAG AA/UI
  contrast fixes, edge-label z-order, 48-glyph duotone kit, native
  `infrastructure` provider pills, tactile `sketch` register + `lowfi` organic
  contours, structured `erd`/`uml-class` cells, `uml-sequence` Anemone polish,
  declarative `layoutPolicies`, `'splines'` preservation, Slice 60 single-edge
  free `samePort` relocation, `textRenderer` parity, `repairCoralDsl` for
  `@diagram` source, `SPEC.md`/`grammar-028.ebnf`/`tree-sitter-coral` sync,
  `routeCorpus0210` 12-notation expansion, and Mermaid `--to json` / MCP tool
  parity.
- **Full Track 2 (Additive `@coralVersion "0.2.21"` Edition — HITL Gate 1
  approved `2026-12-20`):** `provider: "k8s"`, UML `enum` `literals` + bracketed
  modifiers + generic/optional types + `uml-note`, `uml-state@1.2.0`
  (`behaviors { entry / do / exit }`, `(H)`/`(H*)`, entry/exit points, terminate
  `×`, orthogonal `region`), inferred `lost`/`found` sequence syntax & rendering
  (Spike S2 Option B: coordinated `@graph-ir/core@0.2.5`), optional ERD column
  comments, Graph-Interchange bare `:port` shorthand, reconciled
  `POLYLINE`/`SPLINES` defaults, catalog `validation.rules` execution + Crow's
  Foot `erd` strict U2 rule card + `connectionRules0221`, and Spike S4 Option B
  icon-badged catalog cards + pre-layout 3-tier `architecture` card sizing.
- **Official MCP Registry metadata (`registry.modelcontextprotocol.io`):** Added
  `"mcpName": "io.github.coreyt/coral"` to
  `packages/mcp-server/package.json` and a companion `server.json` manifest;
  published `io.github.coreyt/coral@0.2.21` via `mcp-publisher 1.8.41`.

## Released in 0.2.22

The [closure record](releases/0.2.22/closure.md) binds immutable tag `v0.2.22`
(`4a02f1a7478d11f676a90ec64118a652f86b4dff`) to product commit
`f068abd3c6a1fb9769778d58fef00a0e2ab30aa5` (`21/21` CI jobs, 6 npm packages,
production Pages, and MCP Registry `io.github.coreyt/coral@0.2.22`):

- **Render Action, Markdown/docs integration & anchor-aligned PR review
  (`#5`, `REQ-F5`):** Shipped the official composite Render GitHub Action at
  root `action.yml` (`action/runner.mjs`), `coral publish`, `coral diff`, and
  `coral render --out` CLI commands, pure-XML (`saxes`) anchor-aligned SVG
  diffs (`@coral-viz/render/diff`), zero-extra-dependency Remark, VitePress,
  and Astro plugins (`@coral-viz/render/{remark,vitepress,astro}`), documented
  example repo (`examples/repo-publishing/`), and internal dogfooding on
  Coral's own `dev/diagrams/` and `docs/figures/`.
- **Browser payload budgeting (`@coral-viz/browser`):** Added bundle
  attribution (`build/bundle-attribution.json`), lazy ESM code-splitting
  (eager graph `249.78 KiB <= 280 KiB`), retired the `900 KiB` exemption down
  to `./iife` `845.70 KiB <= 855 KiB` (`2` WOFF2 faces), shipped slim
  `./iife-modern` (`757.97 KiB <= 816 KiB`), and added XSS-hardened
  `./viewer` (`5.87 KiB <= 15 KiB`).
- **Shared mutation-kernel design (`0.2.24` + `0.2.26` prework):** Authored
  [shared-mutation-kernel.md](designs/shared-mutation-kernel.md) and executable
  joint human+agent acceptance fixtures for promoting `coral-plan/1` into
  `@coral-viz/language`.
- **MCP GraphIR `4.0.0` optional-`profile` hardening & `@coralVersion`
  scaffolding:** Guarded optional `profile` accesses across
  `@coral-viz/mcp-server` and `@coral-viz/render`, defaulted new-file templates
  to `@coralVersion "0.2.21"`, and added single-line `add`/`change`
  `@coralVersion "0.2.21"` fix diagnostics while preserving frozen `0.2.8`
  documents.
- **Initial uncoached human usability cohort kit (`V1`, `V2`, `V4`):** Added
  the ready-to-run uncoached kit and Tier 1 recording sheets under
  `dev/releases/0.2.22/usability/`.
- **Foreign diagram importers & editable `.coral` transpilers:** Upgraded
  Graphviz DOT, PlantUML, Mermaid v11.3+ / `architecture-beta`, and additive
  Structurizr importers plus `transpileDotToCoral`,
  `transpilePlantUmlToCoral`, and `transpileStructurizrToCoral`.

## Shipped in 0.2.23

Published as `v0.2.23` on 2026-12-24
([closure record](releases/0.2.23/closure.md),
[retrospective](releases/0.2.23/retrospective.md)). All five planned `0.2.23`
items and `0.2.22` carry-forwards shipped while keeping total notations frozen
at `13`, published packages at `6`, and frozen saved-source editions
(`0.2.8`–`0.2.21`) bit-identical:

- **Local offline workbench (`#10`, `coral serve`):** Shipped a loopback-only
  zero-network local browser authoring server in `@coral-viz/render` with Host
  and per-session CSRF token guards, canonical directory jail, SSE live reload,
  ETag `409 Conflict` safe save, strict CSP (`0` external requests), and `0 B`
  impact on `@coral-viz/browser`.
- **Actionable vocabulary hints & editor autocomplete:** Added edition-aware
  `notationRegistry.getVocabulary`, actionable `"Did you mean"` diagnostics for
  unknown node types, symbols, variants, and relation kinds across parser,
  render, CLI, MCP, and editor, plus configurable hybrid notation-aware editor
  autocomplete (`Ctrl+Space` and quiet contextual popup with Preferences
  toggle).
- **Short `coral` CLI polish & Mermaid-in -> Anemone-out editor deep link:**
  Added short flags (`-f`/`-s`/`-t`/`-d`/`-o`), `--out` extension inference,
  `coral guide <notation>`, `coral from-mermaid`, and `#coral=v1.` deflate-raw
  base64url editor deep links (`8 KiB` encoded / `64 KiB` streaming-inflate
  caps) plus `"Copy share link"` in `@coral-viz/diagram-editor`.
- **Low-overhead `@coral-viz/mcp-server` hygiene:** Defaulted `coral_render`
  style to `anemone` with `compact`, cwd-jailed `outputPath`, and `txt`
  support; added structured `spec` compilation and tightened multi-word
  heuristics on `coral_generate`; and exposed opt-in `repairCoralDsl` on
  `coral_validate` and `coral_render` while keeping the exact `7`-tool
  inventory.
- **Release-engineering carry-forwards & OIDC MCP Registry automation:** Kept
  atomic per-slice commits, executed local `test:online-delivery:integration`
  and Slice 70 Windows/macOS path-safety probes (`almost-escape-hunt`), and
  shipped `.github/workflows/mcp-registry.yml` (`mcp-publisher login
  github-oidc`) for automated MCP Registry publication.

> Deferred out of `0.2.23` to post-`0.2.26` (`0.8.x`): multi-host AI/LLM
> harness packaging (1-click plugin bundles across `.claude-plugin`,
> Antigravity, and Codex/Cursor, interactive MCP App viewer UI, full
> 13-notation `skills/coral/` progressive-disclosure overhaul, MCP `resources`
> curriculum packaging, and optional `tectra + coral` governed-track
> integration). Wait until `0.2.24` stabilizes `coral_apply_plan` and
> human-markup ergonomics and cross-host plugin/MCP-App contracts mature.

## Shipped in 0.2.24

Published as `v0.2.24` on 2026-12-30
([closure record](releases/0.2.24/closure.md),
[retrospective](releases/0.2.24/retrospective.md)). All four planned `0.2.24`
workstreams and `0.2.23` retrospective carry-forwards shipped with `1-shot
21/21` green hosted CI while keeping total notations frozen at `13`, published
packages at `6`, `@coral-viz/language`'s DAG strictly `@graph-ir/core`-only,
and frozen saved-source editions (`0.2.8`–`0.2.21`) bit-identical:

- **Shared mutation kernel (`@coral-viz/language/plan`) & preservation-first
  MCP edits (`#4`, `T4`):** Promoted the pure `coral-plan/1` protocol, decoder,
  snapshot engine, semantic executor, byte-preserving source splices, spatial
  solver, and structural diffing out of `@coral-viz/diagram-editor` into
  `@coral-viz/language/plan` (with `@coral-viz/render/plan-runtime` owning lazy
  ELK layout preview and `0 B` browser impact); exposed pure source-in /
  source-out `coral_plan_snapshot` and `coral_apply_plan` in
  `@coral-viz/mcp-server` (`7 -> 9` bounded tools, zero filesystem-mutation
  tools, stale-revision `coral.plan.stale` rejection, and `T4-1`–`T4-5` +
  `T4-8` human+agent merge parity).
- **Additive human-markup ergonomics edition (`@coralVersion "0.2.24"`, Spec
  `1.5.0`, HITL-approved):** Shipped concise node shorthand (`vpc` instead of
  `vpc vpc`), inferred-ID collision avoidance and derived-ID elision across
  `uml-sequence` and `uml-class`, anonymous word-visibility and tight/omitted
  UML member visibility, unguarded `} else {` in `uml-sequence` `alt`,
  new-file/CLI/generator defaults to `0.2.24` while preserving `0.2.8` for
  unpinned `@diagram` headers, and zero-conflict `tree-sitter-coral` parity.
- **Bidirectional source <-> diagram navigation (`#9a`):** Added deterministic
  `Show in Diagram` and `Show in Source` navigation across `@coral-viz/viz` and
  `@coral-viz/diagram-editor` (context menus, Inspector/Editor buttons, Command
  Palette, `Alt+Shift+D`/`S`, overlay-safe viewport reveal, and quiet-editing
  invariant).
- **`0.2.23` retrospective hardening:** Cleared `website/` transitive
  `domutils` high advisories, reclaimed `@coral-viz/browser` `./iife` headroom
  (`850.76 KiB -> 847.70 KiB <= 855 KiB`), enforced the local Pre-Push CI
  Parity Gate (`1-shot 21/21` hosted CI), and completed Slice 70
  `almost-escape-hunt` plus dual cross-model `FIN-1`–`FIN-2` review.

## Planned for 0.2.26

- **Saved-source canvas edge waypoints (`#6`) & primary `Show HN` launch:**
  Compile canvas bend/waypoint gestures through the shared `@coral-viz/language`
  mutation kernel into saved `route` blocks with obstacle awareness and atomic
  Undo/Redo; verify the 8-step flagship human+agent acceptance journey
  ([08-mermaid-launch-acceptance.md](designs/early-market-strategy/08-mermaid-launch-acceptance.md));
  and anchor the primary `Show HN` integrated workflow launch demonstrating
  developers and AI agents editing the same architecture diagrams without
  losing manual layout.
- **Visual sequence diagram editing (`#9b`, pulled forward from `0.2.28+`):**
  Add direct visual participant, message, and fragment edits on sequence
  diagrams compiling through the shared `@coral-viz/language` mutation kernel
  and surviving save/reopen cleanly.
- **Full Microsoft Edge & keyboard/screen-reader accessibility catch-up (`#8b`,
  `UN-12` / `REQ-C3`, pulled forward from `0.2.28+`):** Complete the scheduled
  P4 Catch-Up Release covering full Microsoft Edge browser verification,
  mouse-unplugged keyboard workflows (`VAC-12.1`, `VAC-12.2`), and NVDA /
  VoiceOver screen-reader assistive-tech verification.
- **Dense `25–40+` node cross-group routing polish (`T5`):** Expand routing and
  legibility verification to realistic `25–40+` node cross-group architecture
  and infrastructure diagrams, tune auto-routing clearance and crossing
  avoidance where dense wiring crowds labels, and verify smooth handoff into
  `#6` saved-source canvas bends.
- **Full uncoached human usability sign-off (`V1`–`V4`):** Complete uncoached
  `V1`–`V4` sessions with 3–5 independent engineers (`0` workarounds) alongside
  the 8-step flagship acceptance test ahead of `Show HN`.

## Toward 0.8.0 (Public Beta)

With workbench consolidation (`#8b`–`#10`), human-markup ergonomics, dense
routing polish, and full `V1`–`V4` uncoached usability checks folded into
`0.2.22`–`0.2.26`, Coral `0.2.26` directly satisfies the `0.8.0` public beta
readiness bar once the five beta release blockers (**Integrity**, **Usability**,
**Continuity**, **Publication**, **Honesty**), the 8-step flagship acceptance
test, automated gates `T1`–`T7`, and uncoached usability observations with 3–5
independent engineers pass. See
[07-mermaid-replacement-readiness.md](designs/early-market-strategy/07-mermaid-replacement-readiness.md)
and
[08-mermaid-launch-acceptance.md](designs/early-market-strategy/08-mermaid-launch-acceptance.md).

## Exploration before 0.3.0

- Compare immediate AI application with in-place review/accept/discard before
  0.3.0. Preserve the required task cases and latency/usability measures in the
  AI editing exploration. This exploration remains outside current 0.2.x release
  gates.

## Post-0.2.17 deferred remainder

Honest remainder. None of it is claimed as done anywhere else.

- **PDF export.** Postponed by decision rather than deferred by accident. SVG,
  PNG, JPEG, HTML, and plain-text/ASCII (`0.2.17`) are the shipped export
  formats. Printing is a stylesheet over the HTML export.
- **Tree-sitter as the runtime parser.** Evaluated and declined; see
  [runtime-parser.md](designs/runtime-parser.md). The grammar tracks saved
  syntax structure only and does not replace semantic resolution.
- **Optional `@graph` metadata.** `.coral` files support but do not require
  the `@graph` header. When it is absent, the notation and graph metadata come
  from document settings, then defaults.
- **Collaboration and hosting.** Designed, not built; see
  [collaboration-hosting.md](designs/collaboration-hosting.md).
- **TypeScript 7 and Node 26 type definitions.** The 0.2.x release line uses
  Node 26.8.2 with npm 12.0.2 and TypeScript 6.0.3 while retaining Node 24
  types and the Node 24.19.0 public consumer floor. Compiler/type-major
  migration remains 0.3.0 work.

Codebase indexing, source navigation, repository workspace ownership,
codebase-specific MCP tools, and IDE extensions are intentionally excluded.

## Converter & Importer Notation Gaps

Coral's importers follow a strict semantic-parity rule: external diagram types
are imported only when Coral has a matching (or very close) native notation.
Diagram types without a native Coral notation are intentionally refused by name
rather than degraded into generic boxes or lowest-common-denominator
flowcharts, and remain tracked here as converter gaps until Coral adds native
language/catalog support:

- **UML Activity (`uml-activity`)** — blocks PlantUML `activity` (`IMP-09`).
  Needs native fork/join concurrency bars, swimlanes, activity vs. flow final
  nodes, and send/accept signal actions rather than degrading to generic
  `flowchart`.
- **UML Use Case (`uml-use-case`)** — blocks PlantUML `usecase` / `(Use Case)`
  diagrams (previously degraded to generic `module` boxes).
- **Timeline (`timeline`)** — blocks Mermaid `timeline` (previously degraded
  into `group` sections and `module` boxes with hidden `properties.events`).
- **Network Packet / Bit-Field (`packet`)** — blocks Mermaid `packet-beta`
  (previously degraded into disconnected `module` boxes without bit-row layout).
- **Kanban Board (`kanban`)** — blocks Mermaid `kanban` (previously degraded
  into `group` columns containing `service` nodes).
- **Other external diagram types without native Coral notations** — Gantt
  (`gantt` / `@startgantt`), Pie (`pie`), Mindmap & WBS (`mindmap`,
  `@startmindmap`, `@startwbs`), GitGraph (`gitGraph`), Quadrant
  (`quadrantChart`), Sankey (`sankey-beta`), XY Chart (`xychart-beta`), Radar
  (`radar-beta`), Treemap (`treemap-beta`), User Journey (`journey`),
  Requirement (`requirementDiagram`), and wireframe/data views (`@startsalt`,
  `@startjson`, `@startyaml`).

