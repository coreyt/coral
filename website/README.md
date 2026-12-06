# Coral Website

Standalone static multi-page website for [Coral](https://github.com/coreyt/coral),
built with zero-framework Vite 8 and modular ES modules.

This directory is intentionally self-contained so it can be forked cleanly into
its own repository without untangling monorepo internals. All diagram SVGs and
ASCII text fixtures are generated via the published `@coral-viz/render` CLI
(`coral render`), and all web fonts are self-hosted WOFF2 packages under the SIL
Open Font License 1.1 (`public/licenses/`).

## Routes

- `/` (`index.html`) — Interactive pinned-reflow workbench, 4-surface switcher,
  Git diff & toolchain strip, and Mermaid compatibility tabs.
- `/embed/mcp/` (`embed/mcp/index.html`) — 3-stage `coral-mcp` workflow,
  interactive 7-tool stdio inspector, Apache-2.0 vs. opt-in `coralsmol`
  boundary, and 6-package embedder guide.
- `/learn/spatial-intent/` (`learn/spatial-intent/index.html`) — Spatial Intent
  Truth Table, routing benchmark (`96.91/100`), penetration refusal, and live
  SVG vs. `renderText` ASCII switcher.
- `/compare/` (`compare/index.html`) — Side-by-side trade-off evaluations
  against Mermaid, D2, Excalidraw, Eraser, and LikeC4.
- `/examples/` (`examples/index.html`) — 15 active catalog cards across 13
  notations with SVG previews, copyable `.coral` source drawers, `@symbol`
  spotlight, and `?entry=mermaid-paste` quick-launch.

## Commands

Run commands from the `website/` directory:

```bash
# Start local dev server
npm run dev

# Regenerate SVGs in src/assets/diagrams/ and text fixtures from diagram-sources.js
npm run generate:diagrams

# Build static production output into website/dist/
npm run build

# Override editor origin on HTML & runtime deep-links (optional)
VITE_CORAL_EDITOR_ORIGIN=http://127.0.0.1:4173 npm run build

# Preview the production build locally
npm run preview

# Run Playwright MPA, zero-CDN, responsive, and WCAG 2.1 AA smoke checks
npm run test:smoke
```

## Font Licenses

Self-hosted Variable WOFF2 fonts (`Lora Variable`, `Plus Jakarta Sans Variable`,
`Inter Variable`, and `JetBrains Mono Variable`) are bundled from
`@fontsource-variable/*`. See [fonts-README.md](./public/licenses/fonts-README.md)
and the `OFL-*.txt` notices under `public/licenses/`.

## Forking Into a Standalone Repository

When ready to move the website into its own repository:

```bash
git subtree split --prefix=website -b coral-website
```

Then run `npm ci && npm run build && npm run test:smoke` inside the new
repository.
