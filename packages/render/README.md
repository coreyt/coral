# @coral-viz/render

## Coral 0.2.24

Install verified 0.2.24 archives together with the matching published GraphIR
Core 0.2.5 dependency. The commands below use exact local archive names.
Existing examples retain their documented compatibility API contracts.

DOM-free Coral shapes, symbols, notations, text measurement, layout, SVG, and
standalone HTML rendering.

```sh
npm install ./graph-ir-core-0.2.5.tgz ./coral-viz-language-0.2.24.tgz ./coral-viz-render-0.2.24.tgz
```

```javascript
import { renderSvg, resolveRenderScene, glyphRegistry } from '@coral-viz/render';
import { computeElkLayout } from '@coral-viz/render/layout';
```

The root `renderSvg` and `renderHtml` functions serialize supplied geometry;
they don't perform layout. Call the additive `/layout` entry explicitly, then
apply its positions, dimensions, and route sections. The `/svg-layout` entry's
`layoutGraphForSvg` does both for a validated graph and returns the flattened
nodes and `edgeRoutes` that `renderSvg` expects; MCP `coral_render` and
`@coral-viz/browser` use it.

The additive `/artwork-import` entry provides bounded SVG import normalization
and measurement. It is separate from the root entry and does not provide
a worker or storage; see the Render API for its bounds-engine contract.

The additive `/plan-runtime` entry binds `@coral-viz/language/plan` to the
installed notation catalogs, semantic port resolution, GraphIR 4.0.0 export
verification, and lazy SVG layout measurement (`createInstalledPlanRuntime`,
`buildNotationCapability`, `verifyExportGraph`, and `previewGeometry`). It is
separate from the root entry so browser bundles stay unaffected.

`resolveRenderScene` is the DOM-free notation boundary shared by SVG and the
reference canvas. It resolves symbol variants, the finite accessible glyph
registry, notation edge styles, and independent GraphIR source/target endpoint
semantics into deterministic JSON-safe values. Unknown advertised glyphs fail
closed instead of silently substituting a placeholder.

Use `await renderText(source)` for US Letter ASCII pages or
`await renderText(source, { profile: 'comment', commentStyle: 'slash' })`
for a UTF-8 code comment. Use `renderTextGraph` with GraphIR 3. Both return
the complete text, individual pages, dimensions, continuation links, and
diagnostics. Architecture, infrastructure, flowchart, ERD, UML class,
UML sequence, UML state, block, BPMN, AI/ML, data engineering, code, and
sketch have text adapters.

The legacy `renderInstalledCharacterPreview028`, `renderCharacterGraph028`,
`adaptCharacterGraph028`, and `createCharacterDebugView028` exports are
deprecated and unsupported. Controlled `monotrue-v1` displays supply the
MonoTrue v0.2.0 Regular font and its verified roles.

Coral 0.2.24 keeps `lowfi` and `hifi` as basic monochrome black-and-white
outputs, exports `parrotfish` (`anemone`) for modeled presentation styling
without changing layout, flow, or routing, adds visual and hierarchical
`@diagram uml-state` in edition `0.2.17`, exports
`transpileAndVerifyMermaidToCoral` for verified Top-5 Mermaid transpilation,
exports edition-aware `getNotationVocabulary` / `notationRegistry.getVocabulary`
with actionable `"Did you mean"` hints for unknown relations, symbols, variants,
and near-miss node types, and ships the standalone `coral` CLI (`validate`,
`render`, `convert`, `guide`, `from-mermaid`, `serve`, `publish`, `diff`):

```sh
npx -y --package=@coral-viz/render -- coral validate diagram.coral
npx -y --package=@coral-viz/render -- coral render -s anemone diagram.coral -o diagram.svg
npx -y --package=@coral-viz/render -- coral guide architecture
npx -y --package=@coral-viz/render -- coral from-mermaid flow.mmd -o flow.svg
npx -y --package=@coral-viz/render -- coral serve diagrams/
```

### Local workbench, guides, and CLI ergonomics (added in 0.2.23)

- `coral serve [dir-or-file]` launches a loopback-only (`127.0.0.1`) offline
  authoring workbench with `Host` and CSRF token guards, directory jailing,
  in-process `@coral-viz/render` preview, SSE live reload, ETag `409 Conflict`
  safe save, local notation-aware completions, and strict CSP (`0` external
  requests).
- `coral guide <notation>` prints an edition-aware syntax cheatsheet (or
  structured `--json` vocabulary) backed by `getNotationVocabulary`.
- `coral from-mermaid` converts supported Mermaid files directly to `.coral`,
  Anemone SVG, HTML, TXT/ASCII, or PR-comment output and prints a `#coral=v1.`
  editor deep link on stderr.
- `coral render` supports short flags (`-f`, `-s`, `-t`, `-d`, `-o`), format
  inference from `--out` file extensions (`.svg`, `.html`, `.txt`, `.ascii`),
  and `--direction` for `txt`/`ascii` renders.
- `getNotationVocabulary` and `notationRegistry.getVocabulary` expose the
  edition-aware node types, symbols, variants, and relations for each notation,
  while diagnostics attach `"Did you mean"` hints for near-miss typos.

### Repository publishing, diffing, and docs plugins (added in 0.2.22)

Added in Coral `0.2.22`:

```sh
npx -y --package=@coral-viz/render -- coral render --format svg diagram.coral --out diagram.svg
npx -y --package=@coral-viz/render -- coral publish diagrams --style anemone --manifest diagrams/coral-manifest.json
npx -y --package=@coral-viz/render -- coral publish diagrams --style anemone --manifest diagrams/coral-manifest.json --check --prune-check
npx -y --package=@coral-viz/render -- coral diff before.svg after.svg --overlay-out diff.svg
```

- `coral render --out FILE` writes rendered UTF-8 output directly to disk
  (creating parent directories as needed) while keeping stdout streaming when
  `--out` is omitted.
- `coral publish` discovers `.coral` files deterministically, writes SVG or
  plain-text artifacts and a SHA-256 manifest, and in `--check` /
  `--prune-check` mode verifies committed outputs without mutating the tree.
- `coral diff` and `@coral-viz/render/diff` (`extractSvgAnchors`,
  `diffCoralSvg`, `renderAlignedDiffOverlaySvg`, `formatDiffSummaryMarkdown`)
  compute pure-XML (`saxes`) anchor-aligned PR visual diffs so adding a node
  above pinned services does not trigger full-frame pixel noise.
- Build-time Markdown and documentation plugins live under additive subpaths
  with zero extra dependencies:
  - `@coral-viz/render/remark` (`remarkCoral`) compiles fenced `coral` blocks
    into dual-theme accessible SVG `<figure>` HTML.
  - `@coral-viz/render/vitepress` (`withCoralVitePress`,
    `coralVitePressVitePlugin`, `coralVitePressPlugin`) compiles fenced `coral`
    blocks into Vue SFC-safe dual-theme figures with zero client JavaScript.
  - `@coral-viz/render/astro` (`coralAstroIntegration`) registers `remarkCoral`
    in Astro's Markdown pipeline.
- For CI staleness checks and PR visual diff summaries without installing a
  separate package, use the official root composite GitHub Action
  (`uses: coreyt/coral@v0.2.24`, defined in the repository's root `action.yml`).

The default SVG path embeds one deterministic Inter face. Portable per-family
and per-weight font embedding is enabled by font settings, weight, or line
height—not by family or size alone. The packaged font assets cover the pinned
Latin range and carry four OFL-1.1 notices under `third_party/fonts/`.

See the
[Render API](https://coreyt.github.io/coral/docs/embed/reference/render-api)
and the executable
[rendering workflow](https://coreyt.github.io/coral/docs/embed/how-to/render-a-diagram).

Apache-2.0. See `LICENSE`.

For custom text pages, use `coral render --format txt --page-width 50
--page-height 30`. Controlled MonoTrue environments can supply their capability
JSON with `--charset monotrue-v1 --monotrue-capability font.json`.
