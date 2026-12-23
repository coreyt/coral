# How to render a diagram

Render saved Coral source to SVG and a standalone HTML document using the
production source reader, checks, layout, and renderer.

## Before you begin

Use Node.js 24.19.0 or later. Install the verified Coral 0.2.23 browser archive
with its exact published GraphIR Core pin:

```sh
npm install @graph-ir/core@0.2.5 ./coral-viz-browser-0.2.23.tgz
```

Use the archive names delivered with your verified packages. The browser
package bundles the language and render implementation; this example does not
require separate language or render installs. Verify archive checksums before
installation.

## Render the document

1. Keep the saved `@diagram` header and ID-first declarations in the source.
2. Call `render` from `@coral-viz/browser` with that exact source text.
3. Use the returned `svg`, authored `sourceGraph`, and diagnostics.
4. For standalone HTML, place the exact self-contained SVG in an HTML document,
   as shown below. Save `source` as text to reopen the diagram.

The executable source is included directly from
[`render-diagram.mjs`](../examples/render-diagram.mjs):

<<< ../examples/render-diagram.mjs

Run the example with `node render-diagram.mjs` from a directory containing the
installed package. Its exported `source`, `result`, `svg`, and `html` values
can also be imported by an application. The example does not write files.

`render` rejects unsupported or invalid input with a `CoralRenderError` carrying
located diagnostics. A missing header cannot select an older reader. Retain
rejected source as text so the author can fix it. Successful rendering returns
warnings and informational diagnostics in `result.diagnostics`.

## Keep source and display geometry distinct

`result.sourceGraph` contains the authored GraphIR 4 meaning. `result.graph` is
a temporary GraphIR 3 display projection; generated positions and connector
routes are display state. Keep the original source for editing and saving.

The lower-level `renderSvg` and `renderHtml` functions in `@coral-viz/render`
serialize supplied geometry and do not perform layout. This example uses the
production source-owned convenience path, which performs the required layout
and keeps semantic ports, connector ends, and source diagnostics paired.

## Publish diagrams in repositories

![Sequence diagram of the Coral publishing workflow showing Author, coral publish, GitHub Action, and Docs Reader.](../../public/figures/publishing-workflow.svg)

Commit `.coral` sources alongside reproducibly rendered SVGs and a manifest so
readers view static diagrams without installing Coral (authored source:
`docs/figures/publishing-workflow.coral`).

::: details View `.coral` source
<<< ../../figures/publishing-workflow.coral
:::

### CLI publishing and anchor-aligned diffs (added in 0.2.22)

Added in Coral `0.2.22` (available once `0.2.22` is published): use
`coral publish` to render all `.coral` sources in a directory and record
SHA-256 digests in a manifest, then run `--check --prune-check` in CI to catch
stale, missing, invalid, or orphaned SVGs without modifying the tree:

```sh
npx -y --package=@coral-viz/render -- coral publish diagrams \
  --style anemone --manifest diagrams/coral-manifest.json
npx -y --package=@coral-viz/render -- coral publish diagrams \
  --style anemone --manifest diagrams/coral-manifest.json \
  --check --prune-check
```

Also added in `0.2.22`: `coral render --format svg diagram.coral --out
diagram.svg` writes UTF-8 output directly to disk, and `coral diff before.svg
after.svg --overlay-out diff.svg` (or `@coral-viz/render/diff`) computes
pure-XML anchor-aligned visual diffs that avoid full-frame pixel noise when
nodes shift above pinned elements.

### Official GitHub Action (`coreyt/coral`, added in 0.2.22)

Available once `v0.2.22` is tagged: add the root composite action (`action.yml`
in `coreyt/coral`) to verify committed SVGs on every push and pull request and
emit anchor-aligned PR visual diff summaries (degrading gracefully on read-only
fork PRs):

```yaml
- uses: coreyt/coral@v0.2.22
  with:
    paths: diagrams
    style: anemone
    manifest: diagrams/coral-manifest.json
    mode: check
    base-ref: ${{ github.event.pull_request.base.sha }}
    comment: 'true'
```

### Build-time Markdown and docs plugins (added in 0.2.22)

Added in Coral `0.2.22` (available once `0.2.22` is published): compile fenced
`coral` code blocks into zero-JS, dual-theme accessible SVG figures during site
builds using `@coral-viz/render` subpaths:

- **Remark / Unified:** `@coral-viz/render/remark` (`remarkCoral`)
- **VitePress:** `@coral-viz/render/vitepress` (`withCoralVitePress`)
- **Astro:** `@coral-viz/render/astro` (`coralAstroIntegration`)

## Related

- [Render API](../reference/render-api.md)
- [Render in a browser page](render-in-a-browser.md)
- [Language API](../reference/language-api.md)
- [MCP server](../reference/mcp-server.md)
- [Embed Coral](../index.md)
