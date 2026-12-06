# Coral 0.2.18 — Slice 20 Status Record

Status: **Complete (Verified)** — executed on `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` per frozen
[Slice 20 Plan](../slice-20/plan.md) and
[Slice 10 Status](slice-10.md).

## 1. Completed Scope

- **Five-Route Vite 8 MPA & Fork-Ready Assets:**
  - Configured [website/vite.config.js](../../../../website/vite.config.js)
    with `base: './'`, `assetsInlineLimit: 0`, `rollupOptions.input` for all
    five routes (`/`, `/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`,
    `/examples/`), and `transformIndexHtml` origin rewriting for
    `VITE_CORAL_EDITOR_ORIGIN`.
  - Split pure `.coral` sources into Node-safe
    [diagram-sources.js](../../../../website/src/data/diagram-sources.js),
    migrated CLI-generated SVGs from `website/public/diagrams/` to
    `website/src/assets/diagrams/`, and generated `renderText` outputs into
    [generated-text-fixtures.js](../../../../website/src/data/generated-text-fixtures.js)
    via [generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs).
  - Replaced external Google Fonts CDN calls with exact-pinned
    `@fontsource-variable/*` (`5.3.0`) WOFF2 bundles
    ([fonts.js](../../../../website/src/styles/fonts.js)) and canonical SIL OFL
    1.1 notices under `website/public/licenses/` (including `lint:md`-clean
    `fonts-README.md`), alongside exact-pinned `@axe-core/playwright`
    (`4.14.1`), `@playwright/test` (`1.65.0`), and `vite` (`8.3.6`) in
    [website/package.json](../../../../website/package.json) and
    `website/package-lock.json`.
- **Root `/` & Four Sub-Routes:**
  - Wired `/` primary navigation, colophon (`Coral 0.2.17`, `/compare/`,
    Language Spec `1.3.0`, Capability Matrix), and centralized editor CTA
    deep-links ([links.js](../../../../website/src/data/links.js),
    [site-links.js](../../../../website/src/scripts/site-links.js)), fixed
    both `constraint dlq_below: node dlq below node worker` snippets, and
    resolved WCAG 2.1 AA contrast and `.split-handle` ARIA attributes.
  - Shipped `/embed/mcp/` (3-stage `coral-mcp` pipeline preserving
    `Order Worker` and neutral kept-pin styling, 7-tool stdio inspector,
    Apache-2.0 vs. LFM v1.0 boundary, 6-package embedder chooser),
    `/learn/spatial-intent/` (Spatial Intent Truth Table, `96.91/100`
    benchmark, penetration refusal, interactive SVG <-> `renderText` ASCII
    switcher), `/compare/` (Mermaid, D2, Excalidraw, Eraser & LikeC4 with
    compliant architecture terminology and zero banned phrasing), and
    `/examples/` (`12` active `catalog.json` cards with
    `?example=<id>&catalog=1.0.0`, `<800px` read-only SVG + `.coral`
    inspection, `@symbol` spotlight, and `?entry=mermaid-paste` banner).
- **Pro-Tier Review Truthfulness Fixes:**
  - Aligned `/embed/mcp/` tool payloads and error envelopes with real `0.2.17`
    MCP server outputs and `render.capability.route` diagnostics.
- **Architecture & Documentation:**
  - Added `## Standalone website surface` to
    [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`<= 80` cols) and updated
    [website/README.md](../../../../website/README.md).
  - Upgraded [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs)
    with directory-route serving, `301` trailing-slash redirects, `.woff2` MIME
    handling, zero-CDN network checks, `<800px` overflow checks, and axe WCAG
    2.1 AA audits across all five routes.

## 2. Verification Evidence

| Gate | Command | Result |
| --- | --- | --- |
| Website gate | `npm run verify:website` | **PASS** (Vite 8 MPA build + 5-route Playwright smoke, zero-CDN, and axe WCAG 2.1 AA checks) |
| Website ESLint | `npx eslint website` | **PASS** (`0` errors) |
| Markdown lint | `npm run lint:md` | **PASS** (`0` issues repo-wide) |
| Markdown links | `node scripts/check-markdown-links.mjs` | **PASS** (`0` broken links) |
| Workflow policy | `npm run check:workflow-policy` | **PASS** (16th `website` CI job and `@playwright/test` `1.65.0` parity intact) |
| Release version | `npm run test:release-version` | **PASS** |
| Online delivery | `npm run test:online-delivery` | **PASS** (`forbiddenRoots` boundary intact; `build/site/` unaffected) |
| Secret scan | `npm run check:gitleaks` | **PASS** |

## 3. Handoff Notes

- Editor deep-links target `?example=<id>&catalog=1.0.0` (strictly the `12`
  currently shipped `catalog.json` IDs) and `?entry=mermaid-paste` via
  `VITE_CORAL_EDITOR_ORIGIN`, ready for Slice 40 clean-profile deep-link
  handling and catalog expansion (`12 -> 15` entries).
- Colophon remains `Coral 0.2.17` until Slice 60 candidate version alignment.
