# Coral 0.2.24 Architecture

Status: `0.2.24` released baseline (`v0.2.24`;
[closure record](releases/0.2.24/closure.md)). Prior `0.2.8`–`0.2.24` tags
remain immutable. Planned `0.2.26` evolution is tracked in
[ROADMAP.md](ROADMAP.md) and [PLAN.md](../PLAN.md).

## Language authority

[Language Specification 1.5.0](../packages/language/SPEC.md) owns both saved
source and deliberate graph-interchange rules. Its two normative grammars,
entry-point-labelled conformance, current support facts and total field
matrices are checked together and distributed in the language package. The
[evolution policy](designs/language-design-and-evolution.md) owns proposal
criteria and change review. Runtime acceptance alone is not another authority.
Language `1.5.0`, package `0.2.24`, and saved-source editions `0.2.8`,
`0.2.9`, `0.2.14`, `0.2.17`, `0.2.21`, and `0.2.24` are distinct.

Released GraphIR 3 provenance and the separately pinned installed successor
candidate have independent schema/type identities. A candidate field
disposition is not a declaration of general writer, scene or external-standard
support.

## System design

Coral text, or **Coral markup**, is the saved source of truth. The conceptual
component order is:

```text
Coral markup -> language parser -> GraphIR -> U1 interpretation -> U2 conformance
             -> layout -> renderer -> canvas/SVG/plain-text
```

The parser reads syntax and resolves exact IDs and references. Tree-sitter
supports editor syntax tooling; it is not a second runtime semantic authority.
GraphIR carries portable structured meaning, and GraphIR Tools validates it.
U1 resolves symbols, variants and ports consistently across all 13 registered
notations. U2 evaluates the selected diagram-type rules and reports findings
without changing authored choices. Integrity and target-capability checks
remain independent of U2 levels and notice filters. Layout computes derived
placement; rendering produces geometry and plain-text outputs.

The editor, browser API, CLI, and MCP server use these shared components. Edits
save as Coral text. Checks and exports preserve its meaning or refuse
unsupported meaning explicitly; malformed and unsupported drafts remain
saveable. Deliberate GraphIR interchange is a separate input mode, whose
read-only text preview cannot replace a saved Coral document's authority.

## Package boundaries

There are seven workspaces, including six public packages and the private
editor (while the standalone `website/` showcase lives outside root
`"workspaces"`):

| Workspace | Package | Responsibility and dependency direction |
| --- | --- | --- |
| `packages/language` | `@coral-viz/language` | Saved-source reader, syntax, ranges, printing/conversion, 5-stage `transpileMermaidToCoral`, pure `./plan` (`coral-plan/1`) mutation kernel, and explicit graph-only APIs; depends only on `@graph-ir/core`. |
| `packages/render` | `@coral-viz/render` | Catalog/U1/U2 adapters, successor projection/integrity/display seams, `./plan-runtime` (lazy ELK layout preview), Stage 4B `transpileAndVerifyMermaidToCoral`, metrics, layout, `parrotfish`/`anemone`, `textRenderer`, shared SVG/HTML, pure-XML `./diff`, build-time `./remark`/`./vitepress`/`./astro` plugins, and standalone `coral` CLI (`validate`, `render --out`, `convert`, `diff`, `publish`, `serve`, `guide`, `from-mermaid`); depends on GraphIR core and language. |
| `packages/browser` | `@coral-viz/browser` | Standalone source-to-SVG and `renderText` via split ESM (`.`, eager graph `<= 280 KiB`), full `./iife` (`<= 855 KiB`), slim `./iife-modern` (`<= 816 KiB`), ultra-light pre-rendered `./viewer` (`<= 15 KiB`), and custom elements; `browser -> language + graph core + render` without React, editor, `parrotfishClassic`, `svgIconImport029`, `didYouMean`, or `@coral-viz/language/plan`. |
| `packages/viz` | `@coral-viz/viz` | React scene projection and interaction adapters; depends on GraphIR core and render. |
| `packages/diagram-editor` | `@coral-viz/diagram-editor` | Private application, source authority, transactions, history, recovery, panels, bidirectional source/diagram navigation, `My Icons`, opt-in on-device AI, and export; composes language, render and viz. |
| `packages/mcp-server` | `@coral-viz/mcp-server` | Nine bounded automation contracts (`coral_generate`, `coral_validate`, `coral_convert`, `coral_layout`, `coral_render`, `coral_explain`, `coral_check_conformance`, `coral_plan_snapshot`, `coral_apply_plan`) over stdio; composes GraphIR core, language and render. |
| `packages/tree-sitter-coral` | `tree-sitter-coral` | Generated tooling grammar and native binding across `0.2.8`–`0.2.24`; independent of editor/React. |

Render's language dependency includes narrow sequence integrity, source
projection, and Top-5 Mermaid transpilation contracts. It never takes an editor,
React or DOM dependency; the standalone `coral` CLI entrypoint (`cli.ts` ->
`cliMain.ts`) stays isolated from `src/index.ts` so importing `@coral-viz/render`
never pulls Node builtins or CLI IO into browser bundles. The root composite
GitHub Action (`action.yml` -> `action/runner.mjs`) wraps `coral publish` and
`@coral-viz/render/diff` for CI staleness/orphan checks and anchor-aligned PR
visual diffs without adding a seventh npm package. Browser bundles its
language/render/core runtime implementation (`render` and `renderText`), keeping
`parrotfishClassic.ts` and `svgIconImport029.ts` out of the browser bundles.
In `0.2.22`, `@coral-viz/browser` splits root ESM (`.`) into lazy chunks
(`<= 280 KiB` eager gzip-9), tightens full zero-fetch `./iife` from `900 KiB` to
`<= 855 KiB` gzip-9, adds slim Inter-only `./iife-modern` (`<= 816 KiB` gzip-9),
and adds the zero-ELK pre-rendered `./viewer` (`<= 15 KiB` gzip-9). Browser and
MCP share
render's `./svg-layout` projection. The editor worker computes an ELK candidate
through the serializable `./layout` boundary; the caller then resolves and
accepts final spatial/painted geometry. The layout resolver shares deterministic
font/scene preparation with SVG serialization without an editor, React or DOM
dependency. Cancellation/revision checkpoints refuse stale acceptance;
synchronous work is not interruptible at every instruction. MCP retains a direct
ELK declaration for compatibility, while render owns runtime ELK construction.
Coral has no repository discovery, workspace management, or codebase-specific
MCP boundary.

## Source, portable meaning and display

The root `parse`/`parseDocument028` saved reader requires an exact header
runtime across editions `0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`, `0.2.21`, and
`0.2.24` and retains exact text, recovered syntax and located diagnostics. The explicit
`/parser`
graph reader refuses saved `@diagram` source; root/printer model printing emits
graph interchange, while `formatDocument028` only expands indentation tabs.
Source writers are separate bounded render operations. Its optional `graph` is
a GraphIR 3 staging value, not the complete successor model. Current production
source paths use separate render sidecars:

- [`successorSourceProjection028`](../packages/render/src/successorSourceProjection028.ts)
  maps recovered source to the typed portable successor.
- [`successorSourceIntegrity028`](../packages/render/src/successorSourceIntegrity028.ts)
  checks that meaning before semantic use; proven successor semantics supersede
  only obsolete staging errors, never genuine missing references.
- [`successorSourceDisplay028`](../packages/render/src/successorSourceDisplay028.ts)
  adapts supported meaning for read-only GraphIR 3 display with paired
  interpretation data. It cannot become a print-back or save authority.

Deterministic Top-5 Mermaid-to-Coral transpilation (`transpileMermaidToCoral` in
`packages/language/src/transpile/mermaid/index.ts`, Stages 1–4A;
`transpileAndVerifyMermaidToCoral` in `packages/render/src/transpileMermaid0214.ts`,
Stage 4B) converts Mermaid Flowchart, Sequence, Class, ER, and State diagrams
with zero LLM calls into verified saved Coral source (`0.2.14` / `0.2.17`
defaults, `0.2.8` opt-in for State), reporting structured losses across API,
`coral convert`, MCP `coral_convert`, and Chrome **Convert to Editable Coral**.

Recovered syntax supports editing but does not authorize invalid partial
export. Portable export uses the validated successor; a display path that
cannot retain meaning is withheld with an explicit capability result.
Source-owned edit operations change the intended text range and preserve
unrelated comments, quotes, explicit defaults and whitespace. Currently the
`coral-plan/1` typed mutation executor lives inside `@coral-viz/diagram-editor`
(`packages/diagram-editor/src/llm/plan/`); the approved `0.2.22` prework design
([shared-mutation-kernel.md](designs/shared-mutation-kernel.md)) specifies
promoting that pure source-preserving mutation kernel into
`@coral-viz/language/plan` (with runtime binding
`@coral-viz/render/plan-runtime`) so MCP `coral_apply_plan` (`0.2.24`),
saved-source canvas waypoint gestures (`0.2.26`), and visual sequence editing
(`0.2.26`) share one deterministic mutation contract.

Public `@graph-ir/core@0.2.5` is the selected registry dependency. Declaration,
registry source/integrity, lock and installed/packed inputs must agree; equal
version strings or implementation files do not establish package identity.
Clean installation and current consumer checks verify package provenance
independently of prior publication evidence.

Package release `0.2.24`, saved-source editions `0.2.8`, `0.2.9`, `0.2.14`,
`0.2.17`, `0.2.21`, and `0.2.24`, GraphIR, and catalog versions are
independent. The [language specification](../packages/language/SPEC.md) is
normative Language `1.5.0`, joining the saved-source and explicit
graph-interchange contracts with their separately pinned schema snapshots,
field dispositions and current support facts. The
[evolution policy](designs/language-design-and-evolution.md) governs language
changes. Public graph synchronization remains host-owned and does not itself
supply private-editor exact-source transactions.

## Layout and rendering

Render owns deterministic text metrics, licensed font bytes, visual definitions,
layout, and semantic-to-part mapping across all 13 notations registered in
`packages/render/src/notations/index.ts` (the `0.2.8` baseline ten; `0.2.14`
`infrastructure`, Crow's Foot `erd`, and expanded `block`/`architecture`; and
`0.2.17` visual hierarchical `uml-state` via `stateVisual0217.ts` and
`umlState0217.ts`). `visualStyle028.ts` and `parrotfishCore.ts`/`parrotfish.ts`
supply monochrome `lowfi`/`hifi` plus modeled `anemone` (`ane`) and
`parrotfish` (`pf`) presentation without altering layout, flow, or edge routing.
One shared serializable render scene supplies canvas and SVG. Scene parts retain
semantic IDs, endpoint identity, routes, labels, markers, bounds and accessible
descriptions. Browser, CLI, MCP and editor export share scene geometry rather
than inventing separate symbols, text measurements, or route meanings.

Generic diagrams use the shared ELK adapter. Sequence uses deterministic
specialized layout because message order, lifetimes and containment are
semantic. Authored coordinates, pins, routes and label placement are source
intent; measured dimensions and chosen automatic attachments are derived.
Required constraints must hold or produce a blocking diagnostic. Contour
contacts, readable label regions, route repair/refusal and exact source intent
are preserved without mutating authored text. Raw solver passthrough is not
saved Coral syntax. Derived bends and painted bounds never become authored
geometry.

The renderer architecture preserves geometry, runtime, concurrency and
verification details. Integrated renderer checkpoints are implementation
evidence; final cross-surface, platform, performance and installed acceptance
remain distinct gates.

## Plain-text and ASCII output

Plain-text output is a first-class parallel render pipeline across all 13
notations (`textNotations`) and all five surfaces (`@coral-viz/render`, `coral`
CLI, MCP `coral_render`, `@coral-viz/browser` `renderText`, and
`@coral-viz/diagram-editor`), implemented in
`packages/render/src/textRenderer/` (`index.ts`, `textScene.ts`, `notations.ts`,
`cellLayout.ts`, `sequenceText.ts`, `paginate.ts`, `format.ts`,
`verifyTextOutput.ts`). Legacy `0.2.8` character-preview APIs in
[`characterPreview028.ts`](../packages/render/src/characterPreview028.ts) and
[`characters028.ts`](../packages/render/src/characters028.ts) remain
hard-deprecated and unsupported until removal in `0.3.0`.

Exact saved Coral remains authoritative. `renderText` / `renderTextGraph`
support two primary profiles and three charsets:

- **Document profile (`profile: 'document'`):** Strict 7-bit ASCII (`ascii`
  default) on US Letter (`72x55`) or A4 (`72x60`) pages separated by `\f`,
  keeping boxes atomic, repeating `uml-sequence` headers across pages,
  re-opening containers (`(cont. from p.k)`), and emitting bijective paired
  off-page continuation markers (`[-> p.M:K]` / `[p.N:K ->]`).
- **Comment profile (`profile: 'comment'`):** Vertically compact output
  defaulting to `utf8-box`, subtracting active comment-prefix width (`none`,
  `slash`, `hash`, `dash`, `block-c`, `html`, or custom prefix), and
  neutralizing closing delimiters (`*/`, `-->`) with informational diagnostics.
- **Controlled MonoTrue (`charset: 'monotrue-v1'`):** Opt-in controlled mode
  checking MonoTrue v0.2.0 (`Regular` face, compiled SHA-256, and verified role
  tables); any absent or mismatched capability falls back atomically to `ascii`.

Authored `@ (x, y)` positions guide relative ordering hints while pixel geometry
and inline styles emit non-fatal notices (`text.geometry.ignored`,
`text.style.ignored`), and `@symbol` SVG artwork renders as labelled boxes
(`text.artwork.ignored`; `--strict` elevates lossy notices to refusal).
Overflowing text steps through the 4-stage readability ladder (wrap, metadata
demotion, keyed legend, and fail-closed `TextRenderError` `text.width.unfit`
only on indivisible overflow) with zero silent truncation.

## Editor assembly and publication

The editor has five main areas:

- Source pane: edits Coral text and shows syntax feedback; defaults to `26%`
  width (`minSize: 220`, `maxSize: 520`) and collapses cleanly to `0px`.
- Canvas or sequence pane: displays the diagram and supports approved direct
  edits.
- Inspector: edits the selected item's authored properties and diagram
  settings.
- Bottom panel: defaults collapsed as a `>= 30px` strip housing `Diagnostics`
  (with live severity badge), `Activity Log`, AI assistance, and the merged
  `.coral-document-summary`.
- Header and dialogs: compact `44px` `AppHeader` (with `Source` toggle pill)
  and dialogs for files, examples, commands, preferences, help and export.

[`AppView`](../packages/diagram-editor/src/AppView.tsx) assembles them. It
wraps the source pane in `.coral-source-host[hidden]` (preventing collapsed
controls from trapping keyboard focus), observes `.coral-bottom-panel__bar`
with `ResizeObserver` to keep the collapsed `#bottom` strip `>= 30px` across
text scaling, and mounts the `44px` `AppHeader`. The
[`editor controller`](../packages/diagram-editor/src/useEditorController.ts)
coordinates parsing, layout, source-owned edits, save, recovery, history,
cancellation and stale-result rejection, and owns `sourceCollapsed`,
`Ctrl/Cmd+B`, `onExpandDiagnostics`, deduplicated `sourceDiagnostics`,
`documentKey`, and `fitViewOnLoad`. Persisted layout state in
[`workspacePreferences.ts`](../packages/diagram-editor/src/workspacePreferences.ts)
uses additive 8-to-9-key `coral.workspace.v1` migration with defaults
`sourceWidthPercent: 26`, `bottomCollapsed: true`, and
`sourceCollapsed: false`. Panels request transactions; none owns a second
document representation.

Initial canvas framing is handled by `<CanvasViewportController />` in
[`CanvasPane.tsx`](../packages/diagram-editor/src/components/CanvasPane.tsx)
using `FIT_VIEW_OPTIONS = { padding: 0.08, maxZoom: 1.0 }`,
`controlSafeFitPadding` across all four canvas overlays (toolbar, minimap,
properties panel, and `[data-coral-canvas-overlay="style"]`), and
`{ x: 0, y: 0, zoom: 1 }` for blank documents or when `fitViewOnLoad` is off.

A published revision contains coherent source, validated meaning,
interpretation, diagnostics and accepted layout. Undo/Redo restore exact text
and accepted node, route and waypoint geometry under renewed revision
ownership. Revalidation must not silently replace accepted geometry with a
fresh layout; pending work restarts under a new revision. A late
worker/provider result cannot replace a newer edit or unlock a newer operation.
Semantic export requires current valid meaning and a faithful target; saving a
draft does not.

Findings remain visible and located. External provider chat and voice entry
points remain disabled (`AI_FEATURES_AVAILABLE = false`), while opt-in
on-device editing (`ON_DEVICE_MODEL_AVAILABLE = true`) stages suggestions on a
detached document for explicit single-transaction Apply. No unreviewed
suggestion may change authored source.

## On-device editing model

Shipped in `0.2.10` as an opt-in experimental power-user feature
(`ON_DEVICE_MODEL_AVAILABLE = true` in
[`releaseFeatures029.ts`](../packages/diagram-editor/src/releaseFeatures029.ts);
user preference starts off).
[REQ-G1](requirements/system-requirements.md#req-g1-explicit-opt-in-verified-local-weights-and-zero-exfiltration-privacy)
and
[REQ-G2](requirements/system-requirements.md#req-g2-detached-staged-review-single-transaction-apply-and-resource-ceilings)
(legacy `R-066`) own the behaviour; the integration design owns the detail. The
feature is an opt-in part of the private editor application. No public package,
browser renderer or MCP server depends on it, and the model weights are never
part of an npm package.

```text
request + compact snapshot (shared snapshot adapter)
  -> frozen contract messages -> model worker (WebGPU, Q4, weights in OPFS)
  -> compact reply -> translator -> coral-plan/1
  -> shared decoder, validator, executor and source compiler
  -> detached staging and review -> Apply (one transaction, one Undo entry)
```

| Part | Responsibility |
| --- | --- |
| Model manifest | Bundled with each build, with the licence text the enable dialog shows: host revision, file set (Q4 files, `LICENSE`, `LICENSE.md`) with sizes and SHA-256, contract-text hash, token caps. The only model a build loads |
| Download manager | Single fetch per file without referrer or credentials, whole-file hash, OPFS write, verified marker, removal. Web Locks keep the download and model use to one tab |
| Model worker | Dedicated module worker; the main thread never loads weights. Transformers.js reads the verified OPFS files through a read-only cache with remote loading disabled. Runtime files come from Coral's origin and load only after opt-in |
| Client | One request at a time; ends the worker after each exchange and on Stop, timeout or loss; ignores late replies |
| Translator | Frozen contract text and a TypeScript port of the experiment translator; rejects rather than repairs |

From the translator onward the feature uses the production boundary: the
production registry, snapshot adapter, executor, source compiler, staging and
spatial operations. It adds no second executor, compiler or review path, so the
editor's rule that no unreviewed suggestion changes authored source holds
unchanged. A build-time constant, `ON_DEVICE_MODEL_AVAILABLE`, removes the whole
feature from a build (`coralsmol-lfm230-r2f-q4` under LFM Open License v1.0).
With the constant on and the user preference off by default, the feature's code
is packaged in its own chunks and the model is never bundled. The initial load
is unchanged. Opening Preferences loads the feature's small UI chunks. The
model worker, Transformers.js and the ONNX Runtime WebAssembly file load only
when an opted-in user makes a request. The feature is separate from disabled
provider AI and voice entry points. Apart from the model download, the feature
requests nothing from any origin other than Coral's, and nothing from the model
host once the model is ready. It adds no service worker.

## Delivery, limits and release evidence

The web editor is online-only at `/coral/`, with documentation at `/coral/docs/`
(`build/site/`), while the standalone `website/` showcase lives outside root
`"workspaces"`. Local document recovery and standalone diagram/SVG/PNG/JPEG/HTML/
plain-text exports remain separate from offline application delivery. The
retained unregistered sunset `sw.js` and delivery-policy exception serve
old-client retirement only until a hosted upgrade/rollback audit supports
removal; active layout workers are unrelated.

Chen ERD source remains saveable while disabled in `0.2.8` and retired in
`0.2.14` (`coral.erd.chen.retired`), whereas `0.2.14` enables Crow's Foot `erd`
and `infrastructure` and `0.2.17` enables visual hierarchical `uml-state`
(`uml-state@1.1.0`, bounded U2 state ruleset) while keeping `0.2.8` `uml-state`
character-only. Full visual recursive sequence editing, lost/found display,
BPMN process/lane scope, and enum literal bodies retain their recorded limits or
deferrals. Neutral sequence `--` remains a located semantic refusal without an
invented message kind. In `0.2.22`, browser payload optimization ships split
ESM (`.` eager graph `<= 280 KiB`), slim `./iife-modern` (`<= 816 KiB`),
pre-rendered `./viewer` (`<= 15 KiB`), and a tightened `<= 855 KiB` gzip-9 full
`./iife` ceiling (retiring the legacy `900 KiB` cap), alongside root
`action.yml`, `coral publish`/`coral diff`, and
`@coral-viz/render/{diff,remark,vitepress,astro}`.

Node `26.8.2` and npm `12.0.2` build the release; installed consumers retain
Node `24.19.0` as their minimum. Candidate CI, GraphIR publication identity,
clean installed packages, platform observations and hosted deployment each
require revision-bound evidence. Selected operations freeze package/site bytes
once, check exact source/version/digest identity and promote those bytes;
bounded recovery restores the same inputs and failed stage. Local
`npm run verify` selects source/contracts/workspace/native checks; browser,
delivery and performance remain explicit. Required current platform results
cannot be replaced by configured jobs or old runs. Shared/unclassified hosted
timing is visible `NOT MEASURED`; controlled acceptance needs a matching
exclusive profile, quiet execution, zero retries and p95 drag/zoom/waypoint
limits of `45/55/45` ms.

Historical `0.2.6` architecture review, [canonical IR](designs/canonical-ir.md),
[editor state](designs/editor-state.md),
[layout](designs/consolidated-layout.md), and
[Windows validation](designs/windows-validation.md) remain useful references;
current ownership and scope are governed by this baseline and the active plan.

## Shared example catalog and deep links

The editor package's `src/example-sources/catalog.json` owns example identity,
titles, descriptions, source filenames, editions, bounded capabilities and
preview options. Its adjacent `.coral` files are the only authored masters.
`exampleCatalog.mjs` validates metadata and resolves exact edition/ID links for
the editor and website generator. Source/header, language specification, example
catalog, symbol catalog and runtime versions remain independent.

Catalog `1.0.0` targets runtime `0.2.21` and Language `1.4.0`, shipping `15`
entries across all `13` active notations spanning editions `0.2.8` (default),
`0.2.9` (user-symbol entry), `0.2.14` (`infrastructure`, Crow's Foot `erd`),
and `0.2.17` (visual hierarchical `uml-state`). The older website prototype
remains historical design material, including its retired ERD entry. The
supported order-service example joins the shared catalog.

The editor keeps local replacement, recovery and history ownership. Pure URL
parsing and intent resolution live in
[`deepLink.ts`](../packages/diagram-editor/src/deepLink.ts) for
`?example=<id>&catalog=1.0.0` and `?entry=mermaid-paste`. Deep-link admission
waits for `recoverySettled` so pending crash recovery or unsaved local work is
never silently overwritten: on a clean profile, a valid example deep link opens
directly through the existing file-open transaction and mounts the lightweight
dismissible
[DeepLinkCue.tsx](../packages/diagram-editor/src/components/DeepLinkCue.tsx)
overlay inside `<Panel id="canvas">`, while `?entry=mermaid-paste` opens the
non-destructive Mermaid paste/convert flow. Unknown IDs or mismatched catalog
versions fall back safely without mutating local state.

The online delivery generator (`scripts/example-catalog.mjs`) produces
`/coral/examples/`, previews and source/document/SVG downloads from the same
catalog. The browser renderer owns preview admission, layout and SVG. Display
graphs never replace downloadable source. Build output includes source, preview
and render-input hashes; it is generated, not a second editable catalog.

## Curated starter icon packs

Curated offline starter icon packs (`74` icons across `3` packs) live inside
`@coral-viz/diagram-editor` under `src/starterPacks/` behind lazy dynamic
`import()` boundaries so neither `@coral-viz/render` core nor
`@coral-viz/browser` ships a single byte of starter-pack artwork (`0` bytes).
Pack manifests and sanitized SVG payloads are built offline from permissive
`Apache-2.0` and `CC0-1.0` upstream sources via
[`convert-cloud-icons.mjs`](../scripts/convert-cloud-icons.mjs) and
[`build-starter-icon-packs.mjs`](../scripts/build-starter-icon-packs.mjs), with
retained notices under `packages/diagram-editor/third_party/` and
`THIRD_PARTY_NOTICES.md`.

`verifyEditorBuild` in [`online-delivery.mjs`](../scripts/online-delivery.mjs)
enforces split-chunk emission for starter packs so initial editor load pays zero
artwork payload cost. Importing a starter icon into `My Icons` reuses the
existing local-library pipeline with 3-layer `16 MiB` storage quota error
handling (`myIcons029.ts`, `useMyIcons029.ts`, `MyIcons029.tsx`) and 3-way
conflict resolution (`keep`, `replace`, `rename`). Embedding document-local
symbols through
[sourceOwnedEdits028.ts](../packages/diagram-editor/src/sourceOwnedEdits028.ts)
preserves `0.2.14` and `0.2.17` document editions rather than downgrading them
to `0.2.9`.

## Standalone website surface

The public website lives in `website/` outside root `"workspaces"` so its
dependency graph and Vite `8` build stay decoupled from `packages/*`, `dev/`,
and VitePress overrides, enabling clean `git subtree split --prefix=website`
forking. [`website/vite.config.js`](../website/vite.config.js) builds a
five-route Vite `8` MPA (`base: './'`, `assetsInlineLimit: 0`) serving `/`,
`/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, and `/examples/`.

Build-time diagram assets are generated by
[`generate-diagrams.mjs`](../website/scripts/generate-diagrams.mjs) via the
published `@coral-viz/render` CLI from Node-safe `.coral` sources in
[`diagram-sources.js`](../website/src/data/diagram-sources.js), emitting
Vite-managed SVGs under `website/src/assets/diagrams/` and `renderText`
outputs in
[`generated-text-fixtures.js`](../website/src/data/generated-text-fixtures.js)
without bundling ELK or browser WASM runtimes into `website/dist/`. Typography
(`Plus Jakarta Sans`, `Lora`, `Inter`, `JetBrains Mono`) ships strictly as
self-hosted Fontsource WOFF2 assets with canonical SIL OFL 1.1 notices in
`website/public/licenses/`, enforcing zero external CDN requests.

`website/` imports zero files from `packages/*` or `dev/` and coexists cleanly
with the hosted editor's `build/site/examples/` gallery:
[`online-delivery.mjs`](../scripts/online-delivery.mjs) excludes `'website'`
via `forbiddenRoots` while `website/examples/` remains a separate static
presentation route. Configurable editor deep-links
(`?example=<id>&catalog=1.0.0` and `?entry=mermaid-paste`) resolve against
canonical `VITE_CORAL_EDITOR_ORIGIN` at both build time (via
`transformIndexHtml` in `website/vite.config.js`) and runtime (via
[`links.js`](../website/src/data/links.js)). Local verification runs through
`npm run verify:website`
([`verify-website.mjs`](../scripts/verify-website.mjs)), which also backs the
16th `website` CI job with exact `@playwright/test` version parity against the
root manifest.

## Public documentation projections

Use, Embed and Contribute retain separate task-oriented routes. Specification
`1.5.0` owns language contracts, package declarations own generated signatures,
tested operation implementations own admission/ownership guarantees, and the
shared catalog owns example facts. Audience pages link to those owners rather
than turning display graphs, syntax acceptance or catalog membership into a
broader support claim. Historical release evidence retains its edition.

The assembled site joins the editor, generated example gallery, documentation,
API output and versioned normative downloads. Existing documentation tests,
canonical executable snippets, package consumers and browser journeys verify
these paths. Current candidate archive recipes remain distinct from registry
publication; documentation completion alone does not establish release identity
or platform acceptance.
