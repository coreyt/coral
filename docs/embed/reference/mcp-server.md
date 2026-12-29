# MCP server

Use `@coral-viz/mcp-server` (`0.2.24`) over stdio to expose nine bounded Coral
diagram, conversion, plan-editing, and conformance operations to an MCP client.
For shell pipelines and CI scripts without MCP, use the standalone `coral` CLI
shipped on `@coral-viz/render` (`npx -y --package=@coral-viz/render -- coral`).

| Tool | Required input | Optional input and behavior |
| --- | --- | --- |
| `coral_generate` | `spec` or `description` | Deterministic structured `spec` (`{ title?, direction?, nodes, edges?, groups? }`) or tightened `description` heuristics (not an LLM); `format` (dsl/json), `style` (minimal/detailed), `notation`, `edition` (default `0.2.24`) |
| `coral_validate` | `content` | `strict`, opt-in `repair` (default `false`); validates saved Coral (`0.2.8`–`0.2.24`) or GraphIR JSON with recursive node counts and `"Did you mean"` hints |
| `coral_convert` | `content` | `from`, `to`, `strict`, `flowchartTarget`, `edgeStyleMode`, `stateTargetEdition` (`0.2.24`/`0.2.21`/`0.2.17`/`0.2.8`), `targetEdition` (`0.2.14`/`0.2.17`/`0.2.21`/`0.2.24`); deterministic Top-5 Mermaid-to-Coral and GraphIR 4 JSON parity |
| `coral_layout` | `content` | `options.direction`, `nodeSpacing`, `layerSpacing`, `algorithm` (layered/mrtree/force/box); supports successor-only saved Coral and GraphIR 4 JSON |
| `coral_render` | `content` | `options.format` (svg/html/txt/ascii), `direction`, `theme`, `style` (anemone/ane default, lowfi, hifi, parrotfish/pf), `compact`, cwd-jailed `outputPath`, opt-in `repair`, `nodeSpacing`, font settings, and `notation` |
| `coral_explain` | `content` | `level`, `focus`; handles groups, `uml-class`, `uml-sequence` (including `lost`/`found`), `0.2.14`–`0.2.24` fields, GraphIR 4 JSON, notation headings, and distinct `detailed` output |
| `coral_check_conformance` | `content` | `level`, `notificationLevel`; versioned bounded-profile findings |
| `coral_plan_snapshot` | `source` | Optional `selection`, `limits` (max `200` nodes / `400` relations); pure source-in snapshot with deterministic source-bound token, `sha256-...` revision digest, capability, contract text, and JSON Schema |
| `coral_apply_plan` | `source`, `expectedRevision`, `plan` | Optional `selection`, `limits`, `measureLayout`, `layoutOptions.direction`; pure source-in/out atomic `coral-plan/1` edit preserving untouched bytes, comments, pins, and routes |

Layout and render settings above belong inside the `options` object. Render
font options are `fontSettings`, `fontFamily`, `fontSize`, `fontWeight`, and
`lineHeight`. `style` defaults to `anemone` (shorthand `ane`), selecting the
modeled presentation theme; `lowfi` and `hifi` select monochrome output;
`parrotfish` (shorthand `pf`) selects the classic presentation preset; `thx` is
reserved. Set `options.compact: true` to receive concise summary metadata
without dumping full raw SVG/HTML/TXT into `content[].text`, or set
`options.outputPath` to write rendered artifacts safely inside the current
working directory. Set `options.repair: true` (or `repair: true` on
`coral_validate`) to run deterministic `repairCoralDsl` before validation or
rendering; default `false` leaves input untouched.

## Install and configure

Run the public npm package directly without pre-installing into a project
directory:

```sh
npx -y @coral-viz/mcp-server
```

Configure an MCP client using `npx`:

```json
{
  "mcpServers": {
    "coral": {
      "command": "npx",
      "args": [
        "-y",
        "@coral-viz/mcp-server"
      ]
    }
  }
}
```

For managed or offline-pinned environments, install the verified 0.2.24 archive
set together with its published Core dependency:

```sh
npm install @graph-ir/core@0.2.5 ./coral-viz-language-0.2.24.tgz \
  ./coral-viz-render-0.2.24.tgz ./coral-viz-mcp-server-0.2.24.tgz
```

Then run `npx --no-install coral-mcp` from that installation directory. The
command uses stdio; do not wrap it in a process that writes unrelated output to
stdout.

## Source conversion and verification

Saved `@diagram` Coral defaults to source/header edition `0.2.8` and admits
explicit `@coralVersion` editions `0.2.9`, `0.2.14`, `0.2.17`, `0.2.21`, and
`0.2.24`.
Validation, layout, rendering, explanation, and conversion use the shared
ID-first source reader. `coral_generate` accepts optional `notation` and
`edition` parameters and emits reparse-verified source for supported kinds;
default `architecture` (`0.2.8`) preserves its node vocabulary checks and
returns a named error for unsupported kinds. MCP Registry metadata is packaged
in `server.json` with `mcpName` set to `io.github.coreyt/coral` and published
through the dedicated `.github/workflows/mcp-registry.yml` OIDC workflow.

Coral-to-Coral conversion preserves valid authored bytes and reports recursive
nested node counts. Coral-to-JSON emits GraphIR 4 after source verification and
full schema and catalog verification against the exact installed successor schema
(`scope: full`, `complete: true`). Unverified meaning is refused rather than
flattened to GraphIR 3. This validates the installed representation; it does not
certify an entire external notation standard.

Mermaid-to-Coral conversion runs the deterministic zero-LLM 5-stage transpiler
(`transpileAndVerifyMermaidToCoral`) covering Flowchart (`flowchartTarget`:
`flowchart`, `block`, or `architecture`), Sequence (`uml-sequence`), Class
(`uml-class`), ER (`erd`), and State (`stateTargetEdition`: `0.2.24`, `0.2.21`,
`0.2.17` visual default, or `0.2.8` character-only), plus optional
`targetEdition` (`0.2.14`, `0.2.17`, `0.2.21`, `0.2.24`). Every emitted document
is self-verified via
parse-back, successor projection, catalog validation, and the display seam. For
those five Mermaid diagram types, `to: "json"` emits the same catalog-verified
GraphIR 4 output as converting to Coral first and then to JSON (CLI
`--target-edition` and `--state-target-edition` share the same contract).
Unsupported Mermaid diagram types refuse with `mermaid.diagram.unsupported`.

Absent source writers for DOT and PlantUML return
`mcp.coral028.writer.unavailable`. Setting `strict: false` does not enable an
absent writer or bypass verification. Those format importers can still produce
their bounded GraphIR JSON subsets, with conversion diagnostics. `coral_convert`
accepts text formats, not GraphIR JSON or Coral document JSON as input. No
legacy Coral writer is selected implicitly.

## Conformance checks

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

## Preservation-first plan editing

`coral_plan_snapshot` and `coral_apply_plan` expose Coral's shared
`@coral-viz/language/plan` mutation kernel over pure source-in / source-out MCP
calls with zero filesystem writes or repository discovery:

1. Call `coral_plan_snapshot` with `{ source }` (plus optional `selection` and
   `limits` up to `200` nodes / `400` relations) to receive `snapshot` with a
   deterministic token bound to source (and selection/limits), `revision`
   (`sha256-<hex>`), `capability`, `contract`, and `schema`.
2. Call `coral_apply_plan` with `{ source, expectedRevision, plan }` (plus
   optional matching `selection` / `limits`, `measureLayout`, and
   `layoutOptions.direction`). Stale revisions fail with `coral.plan.stale`
   before parsing. Plans are capped at `65_536` UTF-8 response bytes; raw JSON
   strings enforce strict JSON (rejecting duplicate keys, invalid UTF-8, and
   forbidden control characters) and plain object plans reject `"__proto__"`,
   `toJSON`, cycles, non-plain instances, accessors, sparse arrays, and
   non-finite numbers. Spatial plans (`layout.*`) and `measureLayout: true` run
   headless `previewGeometry` with `keepCanvas`; authored `layout [direction:
   ...]` overrides `layoutOptions.direction`. `measureLayout: true` fails
   closed with `coral.plan.spatial.measure` if measurement fails or is
   unavailable.

Domain refusals (stale revision, decode errors, non-plan responses, unsupported
profiles, and atomic execution refusals) return `isError: false` with
`{ ok: false, status: "refused", revision, refusal }` and omit any candidate
`source`. `isError: true` is reserved for malformed MCP tool arguments.

## Responses and failures

The document payload is in `content[].text`. `structuredContent`, where a tool
supplies it, is metadata and is not a replacement payload channel.

Validation and conversion can return useful text with `isError: true`. Schema,
JSON, validation, and layout exceptions are caught by the server and become an
`Error:` text envelope with `isError: true`. Render returns an error envelope
when it cannot parse and validate any nodes. Explain returns a normal text
response when no node can be parsed. Clients must handle these shapes rather
than checking only for a thrown transport error.

## Library boundary and limits

The MCP layout schema exposes `layered`, `mrtree`, `force`, and `box`, while the
render library exposes seven algorithms and more option detail. MCP does not
expose library padding, title, description, or custom theme objects.
`coral_render` is the exception to root render ownership: it computes missing
geometry before serializing and preserves complete supplied positions.

The server does not impose a documented byte, node-count, or operation-time
limit. That is an absence of a guarantee, not a promise of unlimited capacity;
clients should enforce their own bounds and cancellation policy.

Reference owners: [Language Specification
1.5.0](language-specification-1.5.0.md), [Language evolution
policy](../../contribute/reference/language-evolution.md).

For text output, set `options.profile` to `document` or `comment`. The
response includes the text in `content` and page, link, and diagnostic
metadata in `structuredContent`.

## Related

- [Embed Coral](../index.md)
- [Language API](language-api.md)
- [Render API](render-api.md)
- [Conversion support](../../use/reference/conversion-support.md)
