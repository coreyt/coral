# Coral 0.2.18 — Slice 20 Plan: Website V1 Sub-Routes & Fork-Ready Completion

Status: **Draft (Part C Slice Plan)** — active branch `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18`, waiting on Slice 10's approved prework green
baseline and pre-implementation reconciliation plus **Max-tier** review before
execution begins.

## 1. Header & Context

- **Slice:** Slice 20 — Website V1 Sub-Routes & Fork-Ready Completion
  ([0.2.18 Release Plan](../plan.md)).
- **Baseline Already Shipped on `dev/0.2.18`:**
  - `53ed4260`: Standalone Vite Website V1 home page (`/`) bootstrapped under
    [website/index.html](../../../../website/index.html) with Cutting Mat +
    Warm Studio Paper visual system, interactive pinned-reflow workbench,
    4-surface output switcher, 3-track engineering strip, and Mermaid-to-Coral
    comparison tabs.
  - `5b53671c`: Coral architecture diagram terminology cleanup across docs,
    designs, and truth tests.
  - `baf64437`: Early-market strategy docs including
    [02-gtm-channels-and-website-messaging.md](../../../designs/early-market-strategy/02-gtm-channels-and-website-messaging.md),
    [03-website-mockup-evaluation-guide.md](../../../designs/early-market-strategy/03-website-mockup-evaluation-guide.md),
    and
    [06-handoff-website-0.2.18-and-wave1.md](../../../designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md).
  - `a9f93dbb`: Reviewed `0.2.18` release plan and slice execution templates.
- **GTM Alignment:** Slice 20 completes Group 1 GTM Website V1 readiness ahead
  of `0.2.20`'s drag-and-drop stencil palette, standalone website repo fork, and
  Wave 2 (`Show HN`) launch, while unlocking direct Wave 1 Innovator landing
  destinations (`/learn/spatial-intent/` for `lobste.rs`, `/embed/mcp/` for MCP
  registries and coding-agent threads, `/compare/` for alternative evaluations,
  and `/examples/` for pre-pinned sandboxes and `<800px` mobile inspection).
- **Hard Entry Gate:** Per [0.2.18 Release Plan](../plan.md), **Slice 10
  approved prework must finish and verify green** (including pre-existing
  `lint:md` / `check:docs` and CI browser-runner checks) before Slice 20
  implementation starts.

---

## 2. Slice Prep (Required Methodology)

### 2.1 Goals of Slice 20

1. Build and ship the 4 remaining Website V1 sub-routes under `website/` using
   the locked Cutting Mat (`#153127`), Warm Studio Paper (`#FAF8F3` / `#FFFFFF`),
   terracotta pin signal (`#DF6B53` / `#B84A37`), and green CTA (`#1F6A46`)
   design system: `/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, and
   `/examples/`.
2. Eliminate external font CDN dependencies on `/` and all 4 sub-routes by
   migrating typography (`Plus Jakarta Sans`, `Lora`, `Inter`, `JetBrains Mono`)
   to self-hosted WOFF2 assets bundled with SIL OFL 1.1 attribution notices.
3. Wire `/` navigation, hero/footer CTAs, and colophon links across all 5 routes
   and configure deep-links to `@coral-viz/diagram-editor` via an overridable
   editor origin contract coordinated with Slice 40.
4. Make `website/` genuinely fork-ready (`git subtree split --prefix=website`):
   configure Vite 8 MPA `rollupOptions.input`, add Fontsource WOFF2 and
   accessibility tooling to
   [website/package.json](../../../../website/package.json) alongside Slice
   10's `@playwright/test` `1.65.0` and `vite` `8.3.6` pins, refresh the
   standalone `website/package-lock.json` bootstrapped in Slice 10, extend
   [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs) for
   directory-route serving and zero-CDN/a11y verification across all 5 routes,
   and keep `website/` completely decoupled from `packages/*`, `dev/`, and
   `scripts/online-delivery.mjs`.

### 2.2 Proposed Local User Needs, Requirements, and Acceptance Criteria

Temporary local IDs below govern Slice 20 without modifying authoritative
[dev/requirements.md](../../../requirements.md) prior to Slice 9/10 governance.
Each item maps to Coral personas (`P1`, `P2`, `P3`, `P5`) and upstream `UN-01`,
`UN-08`, `UN-09`, and `REQ-H1`.

#### Local User Needs (`S20-UN-*`)

- **`S20-UN-1` (Channel-Matched Technical Discovery — `P1`/`P3`/`P5`, Primary):**
  Visiting engineers arriving from `lobste.rs`, MCP directories, comparison
  searches, or GitHub need dedicated, calm sub-routes (`/learn/spatial-intent/`,
  `/embed/mcp/`, `/compare/`, `/examples/`) that prove Coral's mechanism,
  honest `0.2.17` limits, and exact commands without cluttering `/` or hitting
  login gates.
  - **`S20-VAC-1` (60-Second Channel Verification):** A cold technical reader
    landing on any of the 4 sub-routes identifies (a) Coral's local-first,
    Apache-2.0 core vs. opt-in `coralsmol` LFM v1.0 boundary, (b) truthful
    `0.2.17` capabilities (13 notations, Top-5 deterministic Mermaid
    transpilation, `renderText` ASCII, `coral-mcp` 7 stdio tools), and (c) a
    working next step (CLI command, spec link, or deep-linked example) in under
    60 seconds. *Workaround budget: 0.*
- **`S20-UN-2` (Mobile & Commute Inspection — `P1`/`P5`, Primary):** Engineers
  opening `/`, `/examples/`, or sub-routes on `<800px` viewports need readable
  `.coral` code, inspectable SVGs, and clear desktop Chrome workbench guidance
  instead of vanishing CTAs or clipped horizontal layouts.
  - **`S20-VAC-2` (Narrow-Viewport Read-Only Usability):** At `390x844`, a
    visitor reads every section, toggles interactive tabs, inspects example
    SVG + `.coral` source on `/examples/`, and sees an explicit desktop Chrome
    `>= 800x600` notice with zero horizontal page overflow. *Workaround budget:
    0.*
- **`S20-UN-3` (Zero-CDN Privacy & Offline-Safe Static Assets — `P1`/`P2`,
  Primary):** First-time visitors and strict corporate/sandboxed browsers loading
  the website need typography and diagrams served strictly from the site's own
  origin with zero third-party Google Fonts CDN beacons.
- **`S20-UN-4` (Clean Standalone Forkability — `P2`/Maintainer, Primary):** A
  maintainer splitting `website/` into its own repository needs `npm ci`,
  diagram generation, static Vite MPA build, and Playwright verification to
  succeed inside `website/` alone with zero monorepo checkout assumptions.

#### Local Requirements (`S20-REQ-*`)

- **`S20-REQ-1` (Five-Route Vite MPA & Clean Directory Routing, traces to
  `S20-UN-1`, `S20-UN-4`):** `website/` builds a 5-entry Vite 8 MPA serving `/`,
  `/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, and `/examples/` with
  relative `base: './'` path integrity across every HTML entry depth.
- **`S20-REQ-2` (Truthful Sub-Route Content & Evaluation Fixes, traces to
  `S20-UN-1`, `S20-UN-2`, upstream `REQ-H1`):**
  - `/embed/mcp/` displays the 3-stage `coral-mcp` pipeline (fixing Mockup 3's
    red-diff color inversion on kept pins and preserving `Order Worker` across
    Stage 2 and Stage 3), an interactive 7-tool stdio inspector including
    error envelopes, `0.2.17` npm/CLI snippets (`Node.js >= 24.19.0`), the
    Apache-2.0 vs. LFM v1.0 split, and a 6-package embedder chooser.
  - `/learn/spatial-intent/` presents the Spatial Intent Truth Table, `0.2.17`
    contour/routing proof (`96.91/100` 12-case benchmark, penetration refusal),
    and an interactive SVG <-> `renderText` ASCII switcher generated from real
    CLI outputs.
  - `/compare/` delivers calm side-by-side comparisons (`Mermaid`, `D2`,
    `Excalidraw`, `Eraser & LikeC4`) reflecting `0.2.17` Top-5 zero-LLM Mermaid
    transpilation, architectural terminology rules (never applying external
    architecture-framework labels to Coral architecture diagrams), and zero
    banned phrases (`"don't use Coral"` or `"X is a great fit"`).
  - `/examples/` renders flagship notation cards backed by generated SVGs and
    `.coral` snippets, `<800px` read-only inspection + copyable source,
    `@symbol` (`0.2.9`) BYO-SVG spotlight, and a **Paste Mermaid -> Convert to
    Coral** entry point coordinated with Slice 40.
- **`S20-REQ-3` (Self-Hosted WOFF2 Typography & OFL Notices, traces to
  `S20-UN-3`, `S20-UN-4`):** All pages load `Plus Jakarta Sans`, `Lora` (regular
  and italic), `Inter`, and `JetBrains Mono` strictly from self-hosted WOFF2
  assets with bundled SIL OFL 1.1 license files and zero `fonts.googleapis.com`
  or `fonts.gstatic.com` requests.
- **`S20-REQ-4` (Navigation, CTA & Configurable Editor URL Contract, traces to
  `S20-UN-1`, upstream `UN-01`):** `/` and all 4 sub-routes share a consistent
  primary navigation, colophon (`Coral 0.2.17` + `/compare/` + Language Spec
  `1.3.0` + Capability Matrix), and centralized CTA resolver emitting
  `?example=<id>&catalog=1.0.0` links against a configurable editor origin
  (`VITE_CORAL_EDITOR_ORIGIN`, defaulting to `https://coreyt.github.io/coral/`).
- **`S20-REQ-5` (Standalone Dependencies, Lockfile & MPA Test Harness, traces to
  `S20-UN-2`, `S20-UN-3`, `S20-UN-4`):**
  [website/package.json](../../../../website/package.json) declares pinned
  `@playwright/test` (`1.65.0`, bootstrapped in Slice 10), accessibility
  checking, and font packages; `website/package-lock.json` (bootstrapped in
  Slice 10) refreshes cleanly; and `npm run test:smoke` serves directory routes
  and enforces functional, network-isolation, desktop + `<800px` layout, and
  WCAG 2.1 AA checks across all 5 routes.
- **`S20-REQ-6` (Strict Monorepo & Online-Delivery Decoupling, traces to
  `S20-UN-4`, upstream `ENG-01`/`ENG-02`):** `website/` imports zero files from
  `../../packages/*` or `../../dev/*`, remains outside root `workspaces`, and
  leaves `build/site/examples/` and
  [scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs)
  untouched.

#### Proposed Acceptance Criteria (`S20-AC-*`)

| ID | Verification Criteria | Target Gate |
| --- | --- | --- |
| `S20-AC-1` | `npm run build` in `website/` exits `0` and emits `dist/index.html`, `dist/embed/mcp/index.html`, `dist/learn/spatial-intent/index.html`, `dist/compare/index.html`, and `dist/examples/index.html` with zero missing relative assets. | `S20-REQ-1` |
| `S20-AC-2` | Network listener across all 5 routes (desktop + mobile + tab clicks) records `0` requests outside `127.0.0.1` and `0` `>= 400` responses; zero occurrences of `fonts.googleapis.com` or `fonts.gstatic.com` exist anywhere in `website/dist/`. | `S20-REQ-3` |
| `S20-AC-3` | `document.fonts.ready` resolves and computed styles confirm `Plus Jakarta Sans`, `Lora`, `Inter`, and `JetBrains Mono` load from self-hosted `.woff2` files; `website/licenses/` + `dist/licenses/` contain OFL 1.1 texts and notice manifest. | `S20-REQ-3` |
| `S20-AC-4` | `/` primary nav links cleanly to `/examples/`, `/learn/spatial-intent/`, `/embed/mcp/`, `/compare/`, and GitHub; colophon links `/compare/`, Language Spec `1.3.0`, and Capability Matrix; all editor CTAs route through the configurable URL builder (`?example=order-service&catalog=1.0.0`). | `S20-REQ-4` |
| `S20-AC-5` | `/embed/mcp/` renders all 5 nodes (`Web App`, `Orders API`, `Orders DB`, `Order Worker`, `Idempotency Cache`) in Stage 3 SVG matching Stage 2 DSL, renders kept pins without red deletion styling, exercises all 7 MCP tools in the inspector, and explicitly splits Apache-2.0 vs. LFM v1.0. | `S20-REQ-2` |
| `S20-AC-6` | `/learn/spatial-intent/` renders the Spatial Intent Truth Table, `96.91/100` benchmark comparison, penetration refusal diagnostic, and interactive SVG <-> `renderText` ASCII switcher using `@coral-viz/render` CLI outputs. | `S20-REQ-2` |
| `S20-AC-7` | `/compare/` covers Mermaid (`0.2.17` Top-5 transpilation), D2, Excalidraw, and Eraser & LikeC4 with zero `"don't use Coral"`, zero `"X is a great fit"`, and zero external architecture-framework labels on Coral architecture diagrams. | `S20-REQ-2` |
| `S20-AC-8` | `/examples/` renders flagship catalog cards with `?example=<id>&catalog=1.0.0` links matching [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json) IDs (no retired `erd` link), mobile `<800px` read-only SVG + `.coral` inspection, `@symbol` showcase, and Mermaid-paste CTA. | `S20-REQ-2`, `S20-REQ-4` |
| `S20-AC-9` | `website/tests/home.spec.mjs` directory server resolves `/route/` to `route/index.html`, redirects `/route` -> `/route/` (`301`), serves `.woff2` (`font/woff2`), and passes all interactions + WCAG 2.1 AA axe audit + `<800px` zero-overflow check on all 5 routes. | `S20-REQ-5` |
| `S20-AC-10` | `website/package.json` pins `@playwright/test` (`1.65.0`), `vite` (`8.3.6`), and Slice 20 dependencies cleanly; the standalone `website/package-lock.json` (bootstrapped in Slice 10 and refreshed in Slice 20) installs cleanly in an isolated directory (`git subtree split` / temp copy) without parent `node_modules` resolution. | `S20-REQ-5`, `S20-REQ-6` |
| `S20-AC-11` | `grep` across `website/` finds zero `../../packages` or `../../dev` imports; root `npm run lint`, `npm run lint:md`, `npm run check:docs`, `npm run test:online-delivery`, and `npm run check:gitleaks` stay green. | `S20-REQ-6` |

### 2.3 Architecture Read & Fit Check

Reviewed [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md), root
[package.json](../../../../package.json),
[eslint.config.mjs](../../../../eslint.config.mjs),
[knip.json](../../../../knip.json),
[scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs),
[scripts/example-catalog.mjs](../../../../scripts/example-catalog.mjs), and
[useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts):

1. **Workspace & Build Boundary:** Root `package.json` lists 7 workspaces under
   `packages/*` and intentionally excludes `website/`. Keeping `website/` out of
   root `workspaces` prevents Vite `8.3.6` in `website/` from colliding with
   VitePress `vite: 6.4.5` overrides in root `package-lock.json`, and keeps
   `git subtree split --prefix=website` self-contained.
2. **Asset Consumption Contract:**
   [generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs)
   resolves the published `@coral-viz/render` CLI via `import.meta.resolve` to
   produce deterministic SVGs and `renderText` ASCII outputs at authoring/build
   prep time. This keeps `website/dist/` free of heavy client WASM/ELK runtime
   bundles and keeps `@coral-viz/browser`'s `816 KiB` ceiling undisturbed.
3. **Coexistence with `build/site/examples/` & `online-delivery.mjs`:**
   - [scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs)
     assembles the hosted editor app (`build/site/`), VitePress docs
     (`build/site/docs/`), and [scripts/example-catalog.mjs](../../../../scripts/example-catalog.mjs)
     gallery (`build/site/examples/`) from
     [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
     for `/coral/examples/`.
   - `website/examples/` is a **separate static marketing presentation route**
     (`/examples/`) inside the forkable website. It shares no build pipeline
     with `online-delivery.mjs` and never reads `../../packages/*`. Instead, it
     targets the editor's canonical query contract.
4. **Slice 40 URL Contract Fit:** Reading
   [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts#L1542-L1551)
   and
   [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs#L42-L45)
   shows the editor **already requires both** `example=<id>` and
   `catalog=1.0.0` (missing `catalog` throws an error banner!). Therefore:
   - Website deep-links MUST include `catalog=1.0.0` (e.g.,
     `?example=order-service&catalog=1.0.0`).
   - `/examples/` cards MUST only deep-link to active IDs in `catalog.json`
     (`order-service`, `architecture`, `aiml`, `uml-sequence`, `flowchart`,
     `data-engineering`, `bpmn`, `code`, `block`, `sketch`, `uml-class`,
     `user-symbol`) — never retired `erd`.
   - Slice 40 owns the `?entry=mermaid-paste` (or final agreed query parameter)
     handler and recovery-safe loading in `useEditorController.ts`, plus the
     updated pinned `order-service.coral` master. Slice 20 centralizes all
     editor URL generation in one module (`website/src/data/links.js`) reading
     `import.meta.env.VITE_CORAL_EDITOR_ORIGIN` so Slice 40/60 E2E can point
     `website/` at a local editor origin without HTML edits.
5. **Root Linter / CI Interaction:**
   - [eslint.config.mjs](../../../../eslint.config.mjs) scans `.` (including
     `website/`), ignoring `**/dist/**` and `**/node_modules/**`. All new
     `website/` `.js`/`.mjs` files must pass root `eslint .` cleanly.
   - [knip.json](../../../../knip.json) targets `packages/*` workspaces only.
   - [scripts/ci.mjs](../../../../scripts/ci.mjs) (`sourceChecks`) runs `lint`
     and `lint:md`, so `website/README.md` and plan docs must satisfy
     `.markdownlint-cli2.jsonc`.

### 2.4 Initial Design Draft

#### A. Route Layout & Vite MPA Config

```text
website/
├── index.html                        # Root / (upgraded nav, fonts, CTAs, colophon)
├── embed/mcp/index.html              # Route /embed/mcp/
├── learn/spatial-intent/index.html   # Route /learn/spatial-intent/
├── compare/index.html                # Route /compare/
├── examples/index.html               # Route /examples/
├── licenses/                         # SIL OFL 1.1 texts + attribution manifest
├── public/
│   ├── favicon.svg
│   └── licenses/                     # Copied/mirrored notices for dist/licenses/
├── scripts/
│   └── generate-diagrams.mjs         # Generates all route SVGs + ASCII fixtures
├── src/
│   ├── assets/diagrams/              # CLI-generated SVGs imported via Vite
│   ├── data/
│   │   ├── links.js                  # Configurable editor/docs URLs + catalog IDs
│   │   ├── samples.js                # Home + /learn/ samples
│   │   ├── mcp-tools.js              # 7-tool stdio JSON payloads & error envelopes
│   │   └── examples-data.js          # Flagship card metadata + copyable .coral DSL
│   ├── scripts/
│   │   ├── main.js                   # Entry for / (existing + site-links)
│   │   ├── site-links.js             # Hydrates [data-editor-link] from VITE_CORAL_EDITOR_ORIGIN
│   │   ├── mcp-inspector.js          # Entry for /embed/mcp/
│   │   ├── spatial-tabs.js           # Entry for /learn/spatial-intent/
│   │   ├── compare-page.js           # Entry for /compare/
│   │   └── examples-gallery.js       # Entry for /examples/ (copy DSL, mobile toggle)
│   └── styles/
│       ├── fonts.css                 # @fontsource-variable/* imports
│       ├── tokens.css                # Palette + font tokens
│       ├── layout.css                # Mat header/footer, nav, sub-page bands
│       └── components.css            # Workbench, inspectors, matrices, gallery
├── tests/
│   └── home.spec.mjs                 # MPA static server + 5-route smoke + a11y + zero-CDN
├── package.json                      # Declares vite, @coral-viz/render, fonts, @playwright/test, axe
├── package-lock.json                 # Standalone lockfile (zero monorepo links)
└── vite.config.js                    # rollupOptions.input for all 5 HTML entries
```

#### B. Self-Hosted WOFF2 Fonts & OFL Notices

- Replace Google Fonts `<link>` tags in `website/index.html` and omit them on
  all 4 sub-routes.
- Install Fontsource variable WOFF2 packages in `website/package.json`:
  `@fontsource-variable/inter`, `@fontsource-variable/lora` (importing both
  `wght` and `wght-italic` CSS), `@fontsource-variable/plus-jakarta-sans`, and
  `@fontsource-variable/jetbrains-mono`.
- Update `tokens.css` font stacks (`'Plus Jakarta Sans Variable'`, `'Lora
  Variable'`, `'Inter Variable'`, `'JetBrains Mono Variable'` with exact
  fallback family names) and SVG `font-family` attributes where inline SVGs
  render `C` or node labels.
- Add `website/licenses/` (`fonts-README.md`, `inter-OFL-1.1.txt`,
  `lora-OFL-1.1.txt`, `plus-jakarta-sans-OFL-1.1.txt`,
  `jetbrains-mono-OFL-1.1.txt`) and mirror under `website/public/licenses/` so
  `website/dist/licenses/` ships OFL notices on fork/deploy.

#### C. Four Sub-Routes Content & Interactive Modules

1. **`/embed/mcp/` (`website/embed/mcp/index.html`):**
   - Cutting-mat hero framing **Coral for Coding Agents & Embedders** (`Claude
     Code`, `Cursor`, `VitePress/Astro`, `React`).
   - **3-Stage `coral-mcp` Pipeline:** Stage 1 (`Agent Tool Call`) -> Stage 2
     (`Staged Semantic Diff`: neutral slate/paper callout for preserved `@ (x,
     y) pinned` lines and green `+` gutter ONLY on added `idempotency` lines —
     never red) -> Stage 3 (CLI-rendered or exact-parity SVG displaying all 5
     nodes including `Order Worker`!).
   - **Interactive 7-Tool JSON-RPC Inspector:** Tabs for `coral_validate`,
     `coral_check_conformance`, `coral_layout`, `coral_render`, `coral_convert`,
     `coral_explain`, and `coral_generate`, displaying real request/response
     envelopes (including `coral_convert` `isError: true` refusal
     `mcp.coral028.import.unsupported` for DOT/PlantUML and explicit heuristic
     note for `coral_generate`), plus copyable `npx -y @coral-viz/mcp-server`
     (`Node.js >= 24.19.0`) and standalone `coral` CLI commands.
   - **2-Column AI Boundary & 6-Package Embedder Chooser:** Clear split between
     **Apache-2.0** (`@coral-viz/mcp-server` + 6 packages + workbench) and the
     opt-in **`coralsmol`** browser lab (LFM Open License v1.0, ~219 MB WebGPU,
     alpha 5-kind flowcharts, `>=$10M` commercial revenue exclusion), followed by
     the 6-package table (`browser`, `render`, `viz`, `language`, `mcp-server`,
     `tree-sitter-coral`).
2. **`/learn/spatial-intent/` (`website/learn/spatial-intent/index.html`):**
   - Wave 1 `lobste.rs` Essay #1 destination (*"Authored Spatial Intent vs.
     Computed Geometry"*).
   - **Spatial Intent Truth Table:** Distinguishes omitted coordinates
     (view-only ELK), `@ (x, y) pinned`, `arrange row/column`, `constraint`, and
     `route edge` waypoints alongside `grammar-028.ebnf` clauses.
   - **Captioned Stencil Geometry & `96.91/100` Benchmark:** Presents Coral's
     12-case competitor routing table (`Coral 96.91` / `0` hard defects vs.
     `Graphviz 68.80` / `13`, `PlantUML 67.15` / `14`, `Mermaid 34.43` / `89`)
     and penetration refusal example (`Connector "e1" (a -> b) passes through
     node "c"`).
   - **Live `renderText` SVG <-> Code-Comment ASCII Switcher:** Uses
     `@coral-viz/render` CLI outputs (`--format svg` vs. `--format ascii
     --comment //` and paginated `--format ascii`) across `architecture`,
     `flowchart`, and `uml-sequence`, noting all 13 `renderText` notations.
3. **`/compare/` (`website/compare/index.html`):**
   - Honest, structured comparisons (`Summary -> Proof -> Capability Table ->
     When Competitor Fits -> Migration Reality`) covering:
     - **Coral vs. Mermaid:** Updated for `0.2.17` deterministic zero-LLM Top-5
       Mermaid transpiler (`Flowchart`, `Sequence`, `Class`, `ER`, visual
       `State`), vs. Mermaid's native `<10`-node GitHub Markdown embed reach.
     - **Coral vs. D2:** Co-primary browser canvas + Apache-2.0 TypeScript
       packages vs. D2 standalone Go CLI / TALA layout shifts.
     - **Coral vs. Excalidraw:** 3-line `.coral` diff vs. `.excalidraw` JSON
       churn, vs. Excalidraw freehand tablet ideation.
     - **Coral vs. Eraser & LikeC4:** `$0` Apache-2.0 local ownership + 13
       notations + `@symbol` BYO-SVG vs. Eraser `$45–$60/mo` multiplayer SaaS and
       LikeC4 multi-view hierarchical architecture catalogs.
   - Enforces zero `"don't use Coral"`, zero `"X is a great fit"`, and zero
     external architecture-framework labels on Coral architecture diagrams.
4. **`/examples/` (`website/examples/index.html`):**
   - Flagship gallery cards built from CLI-generated SVGs and `.coral` snippets,
     ordered with pinned `Order Service`, `AI/ML Pipeline`, `UML Sequence`,
     `Document-Local @symbol (0.2.9)`, plus remaining supported visual catalog
     notations (`architecture`, `flowchart`, `data-engineering`, `bpmn`, `code`,
     `block`, `sketch`, `uml-class`).
   - Each card provides: (a) clean rendered SVG preview, (b) expandable/copyable
     `.coral` DSL drawer usable on `<800px` mobile screens, and (c) configurable
     **Open in Coral** link (`?example=<id>&catalog=1.0.0`).
   - Dedicated **Paste Mermaid -> Convert to Coral** quick-launch banner wired
     to the configurable editor entry URL + `<800px` desktop Chrome `>= 800x600`
     workbench advisory banner (preserving primary inspection CTAs on mobile).

#### D. Root `/` Wiring & Configurable Editor Links

- Update `website/index.html` top nav to link `/examples/`,
  `/learn/spatial-intent/`, `/embed/mcp/`, `/compare/`, and GitHub, keeping `/`
  anchors (`#surfaces`, `#tooling`, `#migrate`) accessible from Hero and
  section headers without exceeding 5–6 top nav items.
- Annotate editor CTA `<a>` elements with `data-editor-example="order-service"`
  (and `data-editor-entry="mermaid-paste"` where applicable) and resolve `href`
  at build/runtime via `src/data/links.js` using `VITE_CORAL_EDITOR_ORIGIN`
  (default `https://coreyt.github.io/coral/`) with valid static `href`
  fallbacks in HTML so non-JS inspection still navigates cleanly.
- Update `/` colophon to `Coral 0.2.17` with `/compare/`, `Language Spec 1.3.0`,
  and `Capability Matrix` links.

### 2.5 Challenging Aspects & Web-Research Findings

Three targeted `search_web` checks surfaced specific implementation hazards:

1. **Vite 8 MPA `base: './'` Depth Hazard with `public/` Assets:**
   - *Research finding:* With `base: './'`, Vite automatically rewrites
     JS/CSS/bundled asset URLs (`./assets/...` on `/`, `../../assets/...` on
     `/embed/mcp/index.html`), **but leaves `public/` files verbatim at
     `dist/` root**. Any HTML `src="./diagrams/..."` or JS string
     `'./diagrams/...'` inside a nested route like `/learn/spatial-intent/`
     resolves to `/learn/spatial-intent/diagrams/...` and 404s!
   - *Design response:* Move generated diagram SVGs from `website/public/diagrams/`
     into `website/src/assets/diagrams/` (imported as ES modules in
     `src/data/samples.js` and `src/data/examples-data.js`, and referenced via
     depth-aware `/src/assets/...` or Vite HTML resolution in HTML) so Vite
     emits hashed assets and rewrites relative URLs automatically per route
     depth. Keep only `favicon.svg` and `licenses/` in `public/`, referenced
     with explicit depth-relative paths (`./` at `/`, `../` at `/compare/` and
     `/examples/`, `../../` at `/embed/mcp/` and `/learn/spatial-intent/`), or
     import `favicon.svg` directly via `src/assets/` too.
2. **Self-Hosted WOFF2 Subsetting, Italic Variable Face & Preloading:**
   - *Research finding:* Fontsource (`@fontsource-variable/*`) splits WOFF2
     files by `unicode-range` (so browsers fetch only Latin slices) and ships
     OFL-1.1 `LICENSE` files. Crucially, `@fontsource-variable/lora` splits
     upright (`wght.css`) and italic (`wght-italic.css`) into separate files;
     importing only the package root omits italic `Lora` used on `/`! Also,
     hardcoding Vite hashed `.woff2` filenames in `<link rel="preload">` breaks
     on rebuilds unless injected dynamically via Vite's `transformIndexHtml` /
     bundle manifest or kept unhashed.
   - *Design response:* Import `@fontsource-variable/lora/wght.css` and
     `@fontsource-variable/lora/wght-italic.css` alongside `@fontsource-variable/inter`,
     `@fontsource-variable/plus-jakarta-sans`, and
     `@fontsource-variable/jetbrains-mono` in `src/styles/fonts.css`, and rely
     on `font-display: swap` + Latin `unicode-range` subsetting (adding a small
     Vite `generateBundle` / `transformIndexHtml` preload injector only if
     critical-path font metrics warrant it — keeping zero brittle hashes in
     HTML).
3. **Static MPA Playwright Routing, Trailing Slashes & CDN/A11y Gates:**
   - *Research finding:* Static servers like GitHub Pages/Nginx serve
     `route/index.html` on `/route/` and `301`-redirect `/route` -> `/route/`
     because relative `./` and `../` links break without the trailing slash.
     Meanwhile, `home.spec.mjs` currently returns `404` for any directory path
     and lacks `.woff2` MIME mapping. Combining `page.on('request')` origin
     assertions, `response.status()` checks, and `@axe-core/playwright`
     (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) catches broken relative assets,
     CDN leaks, and contrast/landmark regressions across all 5 routes.
   - *Design response:* Upgrade `startStaticServer` in `home.spec.mjs` to serve
     `index.html` for directories, issue `301` redirects when a directory lacks
     a trailing slash, add `.woff2` (`font/woff2`) and `.coral` (`text/plain;
     charset=utf-8`) MIME types, and fail any test on non-loopback requests or
     axe WCAG 2.1 AA violations across desktop (`1440x960`) and mobile
     (`390x844`).

### 2.6 Architectural-Fit Check & Revised Design

Applying Section 2.3 and Section 2.5 refinements yields three concrete revisions
to the initial draft:

1. **Diagram Assets Live Under `src/assets/diagrams/` (Vite-Managed):**
   `website/scripts/generate-diagrams.mjs` outputs SVGs into
   `website/src/assets/diagrams/` (removing duplicate copies in
   `website/public/diagrams/`). JS data modules import SVGs directly via ES
   `import`, guaranteeing `base: './'` portability across `/` (depth 0),
   `/compare/` and `/examples/` (depth 1), and `/embed/mcp/` and
   `/learn/spatial-intent/` (depth 2), and even under GitHub Pages subpath
   deployments.
2. **Depth-Safe Static Root Links & Shared Header/Footer Consistency:** Because
   the website uses zero frameworks, HTML pages use explicit relative links
   verified by Playwright (`tests/home.spec.mjs`) across every navigation item
   on all 5 routes — preventing `/` relative link breakage when hosted at a
   subpath.
3. **Truthful `0.2.17` Scope + Slice 40 URL Alignment:** All copy cites
   `0.2.17` facts directly verified in
   [capabilities.md](../../../../docs/use/reference/capabilities.md),
   [notations.md](../../../../docs/use/reference/notations.md),
   [mcp-server.md](../../../../docs/embed/reference/mcp-server.md),
   [conversion-support.md](../../../../docs/use/reference/conversion-support.md),
   and
   [competitor-comparison-report.md](../../0.2.14/slice-70/competitor-comparison-report.md),
   and every editor deep-link defaults to `?example=<id>&catalog=1.0.0` via
   `VITE_CORAL_EDITOR_ORIGIN`.

### 2.7 Prerequisite Work Surfaced for the Next Reviewer

1. **Slice 10 Prework Gate:** Verify Slice 10 resolved existing `lint:md` errors
   in [website/README.md](../../../../website/README.md) (lines 3 & 5 exceed 80
   chars) and `dev/designs/early-market-strategy/*.md`, and confirmed Chromium /
   Playwright execution works in this CI/runner environment.
2. **Slice 40 URL Contract Coordination:** Before implementing Slice 20, confirm
   with the Slice 40 plan owner whether the Mermaid-paste entry param will be
   `?entry=mermaid-paste` (and verify `?example=order-service&catalog=1.0.0`
   remains canonical). Slice 20 keeps this isolated in `src/data/links.js` so
   any final query tweak is a 1-line edit.
3. **Root Linter Compatibility Check:** Root
   [eslint.config.mjs](../../../../eslint.config.mjs) scans `website/` JS/MJS
   files via `eslint .` during `ci:source`. Confirm zero rule conflicts on new
   `website/src/**/*.js` and `website/tests/*.mjs` files, and confirm root
   `check:gitleaks` stays green with Fontsource packages and
   `website/package-lock.json`.
4. **Colophon Version Note:** Keep `Coral 0.2.17` in Slice 20 (matching the
   published baseline and `catalog.json` `runtimeVersion`); Slice 60 bumps both
   to `0.2.18` at candidate alignment.

---

## 3. Full Actionable Slice Plan

### Phase 0: Pre-Implementation Reconciliation & Max-Tier Review Gate

1. **Reconcile Tree State:** Confirm Slice 10 completion status, `git status`
   cleanliness, [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json),
   and any updated Slice 40 URL contract in `dev/releases/0.2.18/slice-40/`.
2. **Max-Tier Plan & Design Review:** Invoke a **Max-tier** subagent to
   critically review `dev/releases/0.2.18/slice-20/plan.md` (covering Slice
   Prep, 4 sub-route designs, Vite MPA relative-path resolution, WOFF2/OFL
   handling, and verification matrix).
3. **FIX-1 Cycle & Freeze:** Apply valid reviewer findings in at most **one
   `FIX-1` cycle**, re-verify `markdownlint-cli2` + `check-markdown-links.mjs`,
   and commit the approved Slice 20 plan before starting Phase 1.

### Phase 1: Fork-Ready Package, Font & Vite MPA Foundation

- **Target Files:**
  - `website/package.json` & `website/package-lock.json`
  - `website/vite.config.js`
  - `website/licenses/` (`fonts-README.md`, 4 `*-OFL-1.1.txt` files) +
    `website/public/licenses/`
  - `website/src/styles/fonts.css`, `website/src/styles/tokens.css`
  - `website/src/data/links.js`
  - `website/scripts/generate-diagrams.mjs` & `website/src/assets/diagrams/`
- **Exact Steps:**
  1. Add `@fontsource-variable/inter`, `@fontsource-variable/lora`,
     `@fontsource-variable/plus-jakarta-sans`,
     `@fontsource-variable/jetbrains-mono`, and `@axe-core/playwright` to
     `website/package.json` alongside Slice 10's pinned `@playwright/test`
     (`1.65.0`, matching root Playwright) and `vite` (`8.3.6`); run
     `npm install` inside `website/` to refresh the standalone
     `website/package-lock.json` bootstrapped in Slice 10 without `file:` or
     monorepo links.
  2. Update `website/vite.config.js` `build.rollupOptions.input` to register
     `main` (`index.html`), `embedMcp` (`embed/mcp/index.html`),
     `learnSpatialIntent` (`learn/spatial-intent/index.html`), `compare`
     (`compare/index.html`), and `examples` (`examples/index.html`).
  3. Create `website/src/data/links.js` exporting `EDITOR_BASE_URL`
     (`import.meta.env.VITE_CORAL_EDITOR_ORIGIN || 'https://coreyt.github.io/coral/'`),
     `DOCS_BASE_URL`, `CATALOG_VERSION = '1.0.0'`, `editorExampleUrl(id)`, and
     `editorMermaidEntryUrl()`.
  4. Extend `website/scripts/generate-diagrams.mjs` to emit all home and
     sub-route SVGs into `website/src/assets/diagrams/` and generate real
     `renderText` ASCII / comment fixtures via `@coral-viz/render` CLI (`coral
     render --format ascii --comment //` and `--format ascii`), including the
     5-node Stage 3 MCP SVG (`order-service-idempotency.svg`) so Stage 2 DSL
     and Stage 3 SVG match 1:1.

### Phase 2: TDD RED — Multi-Route Static Server & Verification Suite

- **Target Files:** `website/tests/home.spec.mjs` (plus optional helper
  `website/tests/mpa-helpers.mjs` if keeping specs modular)
- **RED Assertions Written Before Sub-Route Implementation:**
  1. Upgrade `startStaticServer` to resolve `/route/` -> `route/index.html`,
     emit `301` redirect for `/route` -> `/route/` (missing trailing slash),
     serve `.woff2` as `font/woff2` and `.coral` as `text/plain; charset=utf-8`.
  2. Add failing route tests for `/`, `/embed/mcp/`, `/learn/spatial-intent/`,
     `/compare/`, and `/examples/` checking:
     - HTTP `200` on HTML and every sub-resource (`0` `>= 400` responses).
     - **Zero external requests:** fail if any request host is not `127.0.0.1`.
     - **Font verification:** `document.fonts.ready` + computed `fontFamily` on
       logo, `h1`, `body`, and `code` resolves without Google CDN links.
     - **All 5 route interactions:** `/` 7 existing checks + nav link targets;
       `/embed/mcp/` 7-tool inspector clicks + 5-node SVG presence + non-red
       kept pins; `/learn/spatial-intent/` SVG <-> `renderText` ASCII switcher;
       `/compare/` terminology & copy guardrails; `/examples/` active catalog
       cards + copyable `.coral` drawer + configurable `?example=...&catalog=1.0.0`
       links.
     - **Desktop (`1440x960`) & Mobile (`390x844`) layout:** `scrollWidth <=
       innerWidth` (zero horizontal overflow) and visible mobile CTA / desktop
       Chrome notice on `<800px`.
     - **WCAG 2.1 AA audit:** `@axe-core/playwright` (`wcag2a`, `wcag2aa`,
       `wcag21a`, `wcag21aa`) returns `0` violations across all 5 routes.
  3. Run `npm run test:smoke` inside `website/` and confirm expected RED
     failures against unimplemented sub-routes and remaining Google Fonts CDN.

### Phase 3: GREEN Part 1 — Fonts, Shared Chrome & `/` Wiring

- **Target Files:** `website/index.html`, `website/src/styles/fonts.css`,
  `website/src/styles/tokens.css`, `website/src/styles/layout.css`,
  `website/src/styles/components.css`, `website/src/data/samples.js`,
  `website/src/scripts/main.js`, `website/src/scripts/site-links.js`
- **Steps:**
  1. Remove Google Fonts `<link>` elements from `website/index.html`; load
     self-hosted WOFF2 via `fonts.css` imported in every route entry module.
  2. Copy SIL OFL 1.1 license files and attribution summary into
     `website/licenses/` and `website/public/licenses/`.
  3. Update `website/src/data/samples.js` to import SVGs from
     `../assets/diagrams/*.svg` instead of `'./diagrams/...'` public paths.
  4. Wire `/` top nav (`/examples/`, `/learn/spatial-intent/`, `/embed/mcp/`,
     `/compare/`, GitHub), colophon (`/compare/`, Language Spec `1.3.0`,
     Capability Matrix), and `data-editor-example="order-service"` CTAs via
     `site-links.js` + `links.js`.

### Phase 4: GREEN Part 2 — Four Sub-Routes Implementation

- **Target Files:**
  - `website/embed/mcp/index.html`, `website/src/data/mcp-tools.js`,
    `website/src/scripts/mcp-inspector.js`
  - `website/learn/spatial-intent/index.html`,
    `website/src/scripts/spatial-tabs.js`
  - `website/compare/index.html`, `website/src/scripts/compare-page.js`
  - `website/examples/index.html`, `website/src/data/examples-data.js`,
    `website/src/scripts/examples-gallery.js`
- **Steps:**
  1. Implement each sub-route sharing the Cutting Mat header/footer chrome,
     consistent top nav (`aria-current="page"` on active route), `60–65ch` copy
     measure, depth-accurate relative links, and responsive `<800px` stacking.
  2. Run `npm run generate:diagrams && npm run build && npm run test:smoke` in
     `website/` until all RED assertions in Phase 2 pass GREEN.
  3. Audit copy across all 5 HTML/JS data files for: zero `"don't use Coral"`,
     zero `"X is a great fit"`, zero external architecture-framework labels on
     Coral architecture diagrams, accurate `0.2.17` capabilities, and exact
     `catalog.json` IDs.

### Phase 5: Docs, Standalone Fork Check & Clean-Up

- Update [website/README.md](../../../../website/README.md) (wrapped to `<= 80`
  chars) documenting the 5 MPA routes, `generate:diagrams`,
  `VITE_CORAL_EDITOR_ORIGIN`, self-hosted WOFF2/OFL notices, and standalone
  `test:smoke`.
- Verify standalone fork portability by running `npm ci && npm run build &&
  npm run test:smoke` against a clean temporary copy of `website/` outside the
  monorepo root (`git subtree split --prefix=website` dry check) and removing
  the temporary directory afterward.

### Phase 6: Blast-Radius Check, Pro-Tier Code Review & Standard-Tier Verification

1. **Blast-Radius Audit:** Confirm `git diff --stat` touches only `website/`
   (and Slice 20 status/plan docs) with zero edits to `packages/*`, root
   `package.json`, `dev/release-policy.json`, or `scripts/online-delivery.mjs`.
2. **Pro-Tier Code Review:** Run a **Pro-tier** subagent to inspect all new/modified
   HTML, CSS, JS, `vite.config.js`, `package.json`, `package-lock.json`, and
   `tests/home.spec.mjs` for security, relative-path correctness, a11y gaps,
   terminology compliance, and dead code; fix any findings.
3. **Standard-Tier Verification Matrix:** Run a **Standard-tier** subagent to
   execute and record every check below after final edits:

| Check Scope | Exact Command | Pass Condition |
| --- | --- | --- |
| Diagram generation | `cd website && npm run generate:diagrams` | `0` exit; all SVGs match `@coral-viz/render` CLI |
| Vite MPA build | `cd website && npm run build` | `0` exit; 5 HTML entries + hashed WOFF2/SVG assets in `dist/` |
| Configurable origin build | `cd website && VITE_CORAL_EDITOR_ORIGIN=http://127.0.0.1:4173/ npm run build` | Built CTAs contain local origin with `?example=...&catalog=1.0.0` |
| Playwright MPA + a11y + CDN | `cd website && npm run test:smoke` | All 5 routes, desktop & `<800px`, `0` external requests, `0` axe violations |
| Standalone fork smoke | Copy `website/` to temp dir -> `npm ci && npm run build && npm run test:smoke` | Exits `0` with zero parent `node_modules` |
| Root ESLint | `npm run lint` (repo root) | `0` errors across repo including `website/` |
| Markdown lint & links | `npm run lint:md && node scripts/check-markdown-links.mjs` | `0` issues on Slice 20 & `website/README.md` |
| Online delivery safety | `npm run test:online-delivery && npm run check:gitleaks` | `0` failures; `build/site/` unaffected |

### Risks, Rollback, Status Record & Exit Criteria

- **Risks & Mitigations:**
  - *Nested `base: './'` 404s on sub-routes:* Mitigated by `src/assets/diagrams/`
    Vite imports, depth-tested relative nav links, and Playwright `status < 400`
    checks on both `/route/` and `/route` redirects.
  - *Font bundle size / missing italic glyph:* Mitigated by Fontsource Latin
    variable WOFF2 subsets (`wght` + `wght-italic`) verified by `document.fonts`.
  - *Slice 40 URL parameter drift:* Mitigated by isolating all editor URLs in
    `website/src/data/links.js` (`VITE_CORAL_EDITOR_ORIGIN` + `?example=...&catalog=1.0.0`).
  - *Playwright browser missing in sandboxed/offline CI:* Surfaced in Slice 10
    gate; `website/tests/home.spec.mjs` records exact Playwright Chromium run.
- **Rollback Plan:** All Slice 20 product work stays confined to `website/`. If
  any sub-route or font change regresses, revert Slice 20 commits cleanly back
  to the `53ed4260` `/` baseline without affecting any `@coral-viz/*` package
  or `scripts/online-delivery.mjs`.
- **Durable Status Record:** Write `dev/releases/0.2.18/status/slice-20.md`
  after **Pro-tier** review and **Standard-tier** verification complete,
  recording exact commit SHAs, verification outputs, standalone fork smoke proof,
  and any handoff notes for Slice 40 and Slice 60.
- **Exit Criteria:**
  1. Max-tier plan/design review passed (`<= 1` `FIX-1` cycle) and Slice 10 gate
     verified green.
  2. All acceptance criteria `S20-AC-1` through `S20-AC-11` pass after the final
     edit with zero skipped or relaxed assertions.
  3. Pro-tier code review findings resolved and Standard-tier verification
     matrix passes cleanly.
  4. `dev/releases/0.2.18/status/slice-20.md` committed on `dev/0.2.18`.
