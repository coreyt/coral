# @coral-viz/mcp-server

## Coral 0.2.24

Nine bounded Coral diagram, conversion, plan-editing, and conformance tools
over MCP stdio. Run directly from npm without a local project install:

```sh
npx -y @coral-viz/mcp-server
```

For managed environments, install verified 0.2.24 archives together with the
matching published GraphIR Core 0.2.5 dependency:

```sh
npm install ./graph-ir-core-0.2.5.tgz ./coral-viz-language-0.2.24.tgz ./coral-viz-render-0.2.24.tgz ./coral-viz-mcp-server-0.2.24.tgz
```

Run the installed executable:

```sh
npx --no-install coral-mcp
```

The server exposes `coral_generate`, `coral_validate`, `coral_convert`,
`coral_layout`, `coral_render`, `coral_explain`, `coral_check_conformance`,
`coral_plan_snapshot`, and `coral_apply_plan`. Documents are returned in
`content[].text`; structured content is metadata. Tools use distinct validation
and error envelopes, so clients must check `isError` as well as transport
failures.

`coral_plan_snapshot` and `coral_apply_plan` are pure source-in / source-out
tools over the shared `@coral-viz/language/plan` mutation kernel (no filesystem
writes or repository discovery). `coral_plan_snapshot` captures a `coral-plan/1`
snapshot with a deterministic source-bound token, `sha256-...` revision digest,
capability metadata, contract text, and JSON Schema (default bounds: `200` nodes
and `400` relations; pass `selection` and `limits` on both tools for partial
snapshots). `coral_apply_plan` verifies `expectedRevision` before parsing,
strictly validates raw JSON strings (rejecting duplicate keys, invalid UTF-8,
and control characters) as well as plain JSON objects (rejecting `"__proto__"`,
`toJSON`, cycles, non-plain instances, accessors, and non-finite numbers) up to
`65_536` response bytes, and applies edits atomically while keeping untouched
bytes, comments, pins, and `route edge` blocks intact. Spatial (`layout.*`) and
`measureLayout: true` calls run `previewGeometry` with `keepCanvas`; authored
`layout [direction: ...]` overrides `layoutOptions.direction`. Stale revisions,
decode errors, non-plan responses, and atomic execution refusals return
`isError: false` with `{ ok: false, status: "refused", revision, refusal }` and
zero mutated source; `isError: true` is reserved for malformed MCP tool
arguments.

`coral_check_conformance` uses the saved `@conformanceLevel` (default `typical`)
for Coral source; `level` (`none`, `typical`, `strict`) overrides only that
check. GraphIR 3 JSON defaults to `typical`. `notificationLevel` (`error`,
`warning`, `info`, `debug`; default `error`) filters notices, not the evaluated
level. Reports include full findings, the filtered subset, ruleset identity, and
unverified obligations. Invalid source returns diagnostics without a conformance
claim. Source and saved settings remain unchanged. Approved visual profiles are
bounded Coral inventories with `ruleset.scope` equal to `coral-bounded-profile`.
Full external ISO/UML/BPMN conformance is not claimed. Edition `0.2.8` UML State
remains a partial character-only profile with unverified obligations; edition
`0.2.17` adds visual rendering and a bounded `uml-state` U2 ruleset. The
published 0.2.6 server had six tools; that is a historical contract.

Saved `@diagram` Coral defaults to source/header edition `0.2.8` and admits
explicit `@coralVersion` editions `0.2.9`, `0.2.14`, `0.2.17`, `0.2.21`, and
`0.2.24`.
Validation, layout, rendering, explanation, and conversion use the shared
ID-first source reader. `coral_generate` supports deterministic compilation from
a structured `spec` (`{ title?, direction?, nodes, edges?, groups? }`) alongside
tightened multi-word `description` keyword heuristics (no LLM), plus optional
`notation` (`architecture`, `flowchart`, `block`, `infrastructure`, `erd`,
`uml-state`, `uml-class`, `uml-sequence`) and `edition` parameters (default
`0.2.24`, with explicit `0.2.8`/`0.2.14`/`0.2.17`/`0.2.21` overrides).
`coral_validate` accepts opt-in `repair: true` (default `false`) to run
`repairCoralDsl` before validation and return `repairedSource`, `appliedFixes`,
and `unresolved` in `structuredContent`. `coral_layout` accepts legacy and
successor-only saved Coral (`0.2.14`–`0.2.24`) plus GraphIR 4 JSON (refusing
sequence timelines).
`coral_explain` handles nested groups, `uml-class` modifiers/members/`literals`,
`uml-state` `behaviors`, `uml-sequence` (including `lost`/`found` messages,
fragments, activations, and notes), GraphIR 4 JSON, notation-specific headings,
and a distinct `detailed` structural index.

Coral-to-Coral conversion preserves valid authored bytes and counts nested
nodes recursively in `coral_convert` and `coral_validate`. Coral-to-JSON emits
GraphIR 4 after source verification and full schema and catalog verification
against the exact installed successor schema (`scope: full`, `complete: true`).
Unverified meaning is refused rather than flattened to GraphIR 3. This validates
the installed representation; it does not certify an entire external notation
standard.

Mermaid-to-Coral conversion runs the deterministic zero-LLM 5-stage transpiler
(`transpileAndVerifyMermaidToCoral`) covering Flowchart (`flowchartTarget`:
`flowchart`, `block`, or `architecture`), Sequence (`uml-sequence`), Class
(`uml-class`), ER (`erd`), and State (`stateTargetEdition`: `0.2.24`, `0.2.21`,
`0.2.17` visual default, or `0.2.8` character-only), plus optional
`targetEdition` (`0.2.14`, `0.2.17`, `0.2.21`, `0.2.24`). For those five Mermaid
diagram types,
`to: "json"` emits the same catalog-verified GraphIR 4 output as converting to
Coral first and then to JSON; non-Top-5 Mermaid types fall back to the legacy
importer, and unsupported Mermaid diagram types refuse with
`mermaid.diagram.unsupported`.

MCP Registry metadata ships in `server.json` (`mcpName`: `io.github.coreyt/coral`)
and is published via the dedicated `.github/workflows/mcp-registry.yml` GitHub
OIDC workflow (`mcp-publisher login github-oidc`).

Absent source writers for DOT and PlantUML return
`mcp.coral028.writer.unavailable`. Setting `strict: false` does not enable an
absent writer or bypass verification. Those format importers can still produce
their bounded GraphIR JSON subsets, with conversion diagnostics. `coral_convert`
accepts text formats, not GraphIR JSON or Coral document JSON as input. No
legacy Coral writer is selected implicitly.

`coral_render` computes missing geometry and preserves complete supplied
positions. Its `options.style` selects `anemone` (`ane`, default), `lowfi`,
`hifi`, or `parrotfish` (`pf`); `thx` is reserved. It supports `svg`, `html`,
`txt`, and `ascii` output formats, `options.compact` for token-efficient
metadata summaries, safe cwd-jailed `options.outputPath` artifact writes, and
opt-in `options.repair` (default `false`). The MCP
option set is narrower than the language/render libraries, and the server
defines no byte, node-count, or operation-time guarantee.

See the published
[MCP server reference](https://coreyt.github.io/coral/docs/embed/reference/mcp-server)
for client configuration and exact tool contracts.

Apache-2.0. See `LICENSE`.
