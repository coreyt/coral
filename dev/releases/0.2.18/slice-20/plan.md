# Coral 0.2.18 — Slice 20 Plan: Website V1 Sub-Routes & Fork-Ready Completion

Status: **Reconciled (`FIX-1` Applied — Ready for Max-Tier Re-Review)** — active
branch `dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` (`HEAD` `63f558d6`),
reconciled against [Slice 10 Status](../status/slice-10.md) and
[Slice 40 Plan](../slice-40/plan.md) with Max-tier `FIX-1` findings applied.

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
  - `a9f93dbb` / `a8e17a6b` / `4e54b395`: Reviewed `0.2.18` release plan,
    prework audits (`Slices 0–9`), and locked owner HITL decisions (`H1`–`H5`,
    `B1`).
  - `63f558d6`: **Slice 10** approved prework completed and verified green
    ([Slice 10 Status](../status/slice-10.md)).
- **GTM Alignment:** Slice 20 completes Group 1 GTM Website V1 readiness ahead
  of `0.2.20`'s drag-and-drop stencil palette, standalone website repo fork, and
  Wave 2 (`Show HN`) launch, while unlocking direct Wave 1 Innovator landing
  destinations (`/learn/spatial-intent/` for `lobste.rs`, `/embed/mcp/` for MCP
  registries and coding-agent threads, `/compare/` for alternative evaluations,
  and `/examples/` for pre-pinned sandboxes and `<800px` mobile inspection).
- **Hard Entry Gate:** **SATISFIED** in `63f558d6`
  ([Slice 10 Status](../status/slice-10.md) verified `npm run verify`,
  `npm run verify:website`, `lint:md`, `check:docs`, and Chromium Playwright
  green).

### Post-Slice-10 Reconciliation (`HEAD` `63f558d6`)

Slice 10 (`D01`–`D06`, `D13`, and the `P1-05` bootstrap under `H1` Option B)
already landed and verified the infrastructure prerequisites below; Slice 20
**must NOT duplicate** any completed Slice 10 work:

- **Website manifest & lockfile bootstrap:**
  [website/package.json](../../../../website/package.json) already pins
  `"@playwright/test": "1.65.0"` (matching root
  [package.json](../../../../package.json)) and `"vite": "8.3.6"` while
  retaining `"@coral-viz/render": "^0.2.17"`, and `website/package-lock.json`
  is already committed (`lockfileVersion: 3`).
- **Website CI, boundary & lint guards:**
  [scripts/verify-website.mjs](../../../../scripts/verify-website.mjs)
  (`npm run verify:website`),
  [eslint.config.mjs](../../../../eslint.config.mjs) ignores,
  [website/.gitignore](../../../../website/.gitignore),
  [scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs)
  (`forbiddenRoots` including `'website'`), and the **16th `website` CI job**
  in [ci.yml](../../../../.github/workflows/ci.yml) +
  [workflow-policy.mjs](../../../../scripts/workflow-policy.mjs) (enforcing
  root/`website` `@playwright/test` parity),
  [ci-final-candidate.mjs](../../../../scripts/ci-final-candidate.mjs) (`16`
  `CLOSED_JOBS`), [release-policy.json](../../../release-policy.json), and
  [release-version.test.mjs](../../../../scripts/release-version.test.mjs) are
  already live and green.
- **Markdown, link & baseline doc hygiene:**
  [website/README.md](../../../../website/README.md),
  [06-handoff-website-0.2.18-and-wave1.md](../../../designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md)
  (plus `01`–`04`), and [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md)
  (`0.2.17` baseline sync + `<= 80` wrap) are already lint/link clean.
- **Updated baseline invariants & remaining Slice 20 delta:**
  - `@coral-viz/browser` IIFE ceiling was raised to `<= 900 KiB` in Slice 10
    (`elkjs@0.12.1`), and [Slice 40 Plan](../slice-40/plan.md) locks
    `?example=<id>&catalog=1.0.0`, `?entry=mermaid-paste` (optional `&sample=`),
    and `VITE_CORAL_EDITOR_ORIGIN`.
  - Slice 20 owns only the remaining `D07` scope: exact-pinning
    `@axe-core/playwright` (`4.14.1`) and `@fontsource-variable/*` (`5.3.0`)
    and refreshing `website/package-lock.json`; self-hosted WOFF2 fonts and
    SIL OFL 1.1 notices; migrating SVGs from `website/public/diagrams/` to
    `website/src/assets/diagrams/` (fixing `base: './'` depth across nested
    routes); fixing non-canonical `constraint: node dlq below node worker` in
    [website/index.html](../../../../website/index.html) (`lines 113, 255`);
    building the 4 sub-routes (`/embed/mcp/`, `/learn/spatial-intent/`,
    `/compare/`, `/examples/`) with Vite MPA `rollupOptions.input`; wiring `/`
    nav/CTAs/colophon via `VITE_CORAL_EDITOR_ORIGIN`; upgrading
    [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs); and
    adding `## Standalone website surface` to
    [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md).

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
3. Wire `/` navigation, hero/footer CTAs, and colophon links across all 5
   routes, fix the non-canonical `constraint:` syntax in `/` to valid Coral
   syntax, and configure deep-links to `@coral-viz/diagram-editor` via canonical
   `VITE_CORAL_EDITOR_ORIGIN` coordinated with Slice 40.
4. Make `website/` genuinely fork-ready (`git subtree split --prefix=website`):
   configure Vite 8 MPA `rollupOptions.input`, migrate generated SVGs from
   `website/public/diagrams/` to `website/src/assets/diagrams/`, add exact-pinned
   Fontsource WOFF2 (`5.3.0`) and `@axe-core/playwright` (`4.14.1`) to
   [website/package.json](../../../../website/package.json) alongside Slice
   10's `@playwright/test` (`1.65.0`) and `vite` (`8.3.6`), refresh
   `website/package-lock.json`, upgrade
   [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs) for
   directory-route serving and zero-CDN/a11y verification across all 5 routes,
   document `## Standalone website surface` in
   [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md), and keep `website/`
   completely decoupled from `packages/*`, `dev/`, and
   `scripts/online-delivery.mjs`.

### 2.2 Proposed Local User Needs, Requirements, and Acceptance Criteria

Temporary local `S20-*` IDs below govern Slice 20 and trace to Coral personas
(`P1`, `P2`, `P3`, `P5`) and upstream `UN-01`, `UN-08`, `UN-09`, and `REQ-H1`.
Authoritative [user-needs.md](../../../requirements/user-needs.md),
[system-requirements.md](../../../requirements/system-requirements.md), and
[requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs)
ledger promotions (`UN-13`/`REQ-H2`) stay deferred to Slice 60 so Slice 20
keeps a tight blast radius on `website/` and
[dev/ARCHITECTURE.md](../../../ARCHITECTURE.md).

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
  relative `base: './'` path integrity across every HTML entry depth (migrating
  generated SVGs out of `website/public/diagrams/` into
  `website/src/assets/diagrams/`).
- **`S20-REQ-2` (Truthful Sub-Route Content & Evaluation Fixes, traces to
  `S20-UN-1`, `S20-UN-2`, upstream `REQ-H1`):**
  - `/` fixes both occurrences of non-canonical
    `constraint: node dlq below node worker` in
    [website/index.html](../../../../website/index.html) (`lines 113, 255`) to
    valid Coral syntax (`constraint dlq_below: node dlq below node worker`),
    verified via `@coral-viz/render` CLI `coral validate`.
  - `/embed/mcp/` displays the 3-stage `coral-mcp` pipeline (fixing Mockup 3's
    red-diff color inversion on kept pins and preserving `Order Worker` across
    Stage 2 and Stage 3), an interactive 7-tool stdio inspector including
    error envelopes (`mcp.coral028.writer.unavailable` for DOT/PlantUML,
    `mermaid.diagram.unsupported` for unsupported Mermaid kinds), `0.2.17`
    npm/CLI snippets (`Node.js >= 24.19.0`), the Apache-2.0 vs. LFM v1.0 split,
    and a 6-package embedder chooser.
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
    Coral** entry point (`?entry=mermaid-paste`) coordinated with Slice 40.
- **`S20-REQ-3` (Self-Hosted WOFF2 Typography & OFL Notices, traces to
  `S20-UN-3`, `S20-UN-4`):** All pages load `Plus Jakarta Sans`, `Lora` (regular
  and italic), `Inter`, and `JetBrains Mono` strictly from self-hosted WOFF2
  assets with bundled SIL OFL 1.1 license files and zero `fonts.googleapis.com`
  or `fonts.gstatic.com` requests.
- **`S20-REQ-4` (Navigation, CTA & Configurable Editor URL Contract, traces to
  `S20-UN-1`, upstream `UN-01`):** `/` and all 4 sub-routes share a consistent
  primary navigation, colophon (`Coral 0.2.17` + `/compare/` + Language Spec
  `1.3.0` + Capability Matrix), and centralized CTA resolver emitting
  `?example=<id>&catalog=1.0.0` and `?entry=mermaid-paste` links against
  canonical `VITE_CORAL_EDITOR_ORIGIN` (defaulting to
  `https://coreyt.github.io/coral/`).
- **`S20-REQ-5` (Standalone Dependencies, Lockfile & MPA Test Harness, traces to
  `S20-UN-2`, `S20-UN-3`, `S20-UN-4`):**
  [website/package.json](../../../../website/package.json) adds exact-pinned
  `@axe-core/playwright` (`4.14.1`) and `@fontsource-variable/*` (`5.3.0`)
  alongside Slice 10's `@playwright/test` (`1.65.0`), `vite` (`8.3.6`), and
  `@coral-viz/render` (`^0.2.17`); `website/package-lock.json` refreshes
  cleanly; and `npm run test:smoke` serves directory routes and enforces
  functional, network-isolation, desktop + `<800px` layout, and WCAG 2.1 AA
  checks across all 5 routes.
- **`S20-REQ-6` (Strict Monorepo Boundary, Architecture Doc & Delivery Safety,
  traces to `S20-UN-4`, upstream `ENG-01`/`ENG-02`):** `website/` imports zero
  files from `../../packages/*` or `../../dev/*`, remains outside root
  `workspaces`, leaves `build/site/examples/` and
  [scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs)
  untouched, and updates [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) with
  `## Standalone website surface`.

#### Proposed Acceptance Criteria (`S20-AC-*`)

| ID | Verification Criteria | Target Gate |
| --- | --- | --- |
| `S20-AC-1` | `npm run build` in `website/` exits `0` and emits `dist/index.html`, `dist/embed/mcp/index.html`, `dist/learn/spatial-intent/index.html`, `dist/compare/index.html`, and `dist/examples/index.html` with Vite-hashed `src/assets/diagrams/*.svg` assets and zero leftover `website/public/diagrams/`. | `S20-REQ-1` |
| `S20-AC-2` | Network listener across all 5 routes (desktop + mobile + tab clicks) records `0` requests outside `127.0.0.1` and `0` `>= 400` responses; zero occurrences of `fonts.googleapis.com` or `fonts.gstatic.com` exist anywhere in `website/dist/`. | `S20-REQ-3` |
| `S20-AC-3` | `document.fonts.ready` resolves and computed styles confirm `Plus Jakarta Sans`, `Lora`, `Inter`, and `JetBrains Mono` load from self-hosted `.woff2` files; `website/public/licenses/` + `dist/licenses/` contain OFL 1.1 texts and a `lint:md`-clean `fonts-README.md` manifest. | `S20-REQ-3` |
| `S20-AC-4` | `/` primary nav links cleanly to `/examples/`, `/learn/spatial-intent/`, `/embed/mcp/`, `/compare/`, and GitHub; colophon links `/compare/`, Language Spec `1.3.0`, and Capability Matrix; all editor CTAs emit `VITE_CORAL_EDITOR_ORIGIN` (`?example=order-service&catalog=1.0.0`) in both built HTML and runtime JS; and both `constraint dlq_below: node dlq below node worker` lines in `website/index.html` pass `coral validate`. | `S20-REQ-2`, `S20-REQ-4` |
| `S20-AC-5` | `/embed/mcp/` renders all 5 nodes (`Web App`, `Orders API`, `Orders DB`, `Order Worker`, `Idempotency Cache`) in Stage 3 SVG matching Stage 2 DSL, renders kept pins without red deletion styling, exercises all 7 MCP tools (using `mcp.coral028.writer.unavailable` / `mermaid.diagram.unsupported`), and splits Apache-2.0 vs. LFM v1.0. | `S20-REQ-2` |
| `S20-AC-6` | `/learn/spatial-intent/` renders the Spatial Intent Truth Table, `96.91/100` benchmark comparison, penetration refusal diagnostic, and interactive SVG <-> `renderText` ASCII switcher using `@coral-viz/render` CLI outputs. | `S20-REQ-2` |
| `S20-AC-7` | `/compare/` covers Mermaid (`0.2.17` Top-5 transpilation), D2, Excalidraw, and Eraser & LikeC4 with zero `"don't use Coral"`, zero `"X is a great fit"`, and zero external architecture-framework labels on Coral architecture diagrams. | `S20-REQ-2` |
| `S20-AC-8` | `/examples/` renders flagship catalog cards with `?example=<id>&catalog=1.0.0` links matching active [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json) IDs (no retired `erd` link), mobile `<800px` read-only SVG + `.coral` inspection, `@symbol` showcase, and `?entry=mermaid-paste` CTA. | `S20-REQ-2`, `S20-REQ-4` |
| `S20-AC-9` | `website/tests/home.spec.mjs` directory server resolves `/route/` to `route/index.html`, redirects `/route` -> `/route/` (`301`), serves `.woff2` (`font/woff2`), and passes all interactions + WCAG 2.1 AA axe audit + `<800px` zero-overflow check on all 5 routes. | `S20-REQ-5` |
| `S20-AC-10` | `website/package.json` pins `@playwright/test` (`1.65.0`), `vite` (`8.3.6`), `@axe-core/playwright` (`4.14.1`), and `@fontsource-variable/*` (`5.3.0`) while retaining `@coral-viz/render` (`^0.2.17`); `website/package-lock.json` installs cleanly in an isolated copy (`git subtree split` dry run) without parent `node_modules`. | `S20-REQ-5`, `S20-REQ-6` |
| `S20-AC-11` | `grep` across `website/` finds zero `../../packages` or `../../dev` imports; [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) documents `## Standalone website surface` (`<= 80` cols, zero external architecture-framework terms); root `npm run verify:website`, `npm run check:workflow-policy`, `npm run test:release-version`, `npm run lint`, `npm run lint:md`, `npm run check:docs`, `npm run test:online-delivery`, and `npm run check:gitleaks` stay green. | `S20-REQ-6` |

### 2.3 Architecture Read & Fit Check

Reviewed [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md), root
[package.json](../../../../package.json),
[eslint.config.mjs](../../../../eslint.config.mjs),
[knip.json](../../../../knip.json),
[scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs),
[scripts/verify-website.mjs](../../../../scripts/verify-website.mjs),
[scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs),
[scripts/example-catalog.mjs](../../../../scripts/example-catalog.mjs), and
[useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts):

1. **Workspace & CI Boundary (Already Guarded in Slice 10):** Root
   `package.json` lists 7 workspaces under `packages/*` and intentionally
   excludes `website/`. Keeping `website/` out of root `workspaces` prevents
   Vite `8.3.6` in `website/` from colliding with VitePress `vite: 6.4.5`
   overrides in root `package-lock.json`, and keeps
   `git subtree split --prefix=website` self-contained. Slice 10 already wired
   `npm run verify:website`, the 16th `website` CI job, and
   `validateWebsitePlaywrightParity` (`1.65.0`), so Slice 20 must preserve exact
   `@playwright/test` parity with root `package.json`.
2. **Asset Consumption Contract:**
   [generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs)
   resolves the published `@coral-viz/render` CLI via `import.meta.resolve` to
   produce deterministic SVGs and `renderText` ASCII outputs at authoring/build
   prep time. This keeps `website/dist/` free of heavy client WASM/ELK runtime
   bundles and keeps `@coral-viz/browser`'s `<= 900 KiB` IIFE ceiling
   (updated in Slice 10 for `elkjs@0.12.1`) undisturbed.
3. **Coexistence with `build/site/examples/` & `online-delivery.mjs`:**
   - [scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs)
     already lists `'website'` in `forbiddenRoots` and assembles the hosted
     editor app (`build/site/`), VitePress docs (`build/site/docs/`), and
     [scripts/example-catalog.mjs](../../../../scripts/example-catalog.mjs)
     gallery (`build/site/examples/`) from
     [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
     for `/coral/examples/`.
   - `website/examples/` is a **separate static marketing presentation route**
     (`/examples/`) inside the forkable website. It shares no build pipeline
     with `online-delivery.mjs` and never reads `../../packages/*`. Instead, it
     targets the editor's canonical query contract.
4. **Slice 40 URL Contract Fit (`slice-40/plan.md` Aligned):** Reading
   [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts#L1542-L1551),
   [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs#L42-L45),
   and [Slice 40 Plan](../slice-40/plan.md) confirms:
   - Editor deep-links MUST include `catalog=1.0.0` (e.g.,
     `?example=order-service&catalog=1.0.0`; missing `catalog` throws an error
     banner).
   - While [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
     currently ships `12` entries (`order-service`, `architecture`, `aiml`,
     `uml-sequence`, `flowchart`, `data-engineering`, `bpmn`, `code`, `block`,
     `sketch`, `uml-class`, `user-symbol`) ahead of Slice 40 expanding it to
     `15` (`infrastructure`, `crows-foot-erd`, `uml-state`), Slice 20 `/examples/`
     cards MUST only deep-link to those `12` active IDs — never retired `erd`,
     and never unshipped Slice 40 IDs before Slice 40 lands.
   - Slice 40 owns `?entry=mermaid-paste` (optional `&sample=...`) and
     `DeepLinkCue` in `useEditorController.ts`. Slice 20 centralizes all editor
     URL generation in `website/src/data/links.js` reading canonical
     `import.meta.env.VITE_CORAL_EDITOR_ORIGIN` (default
     `https://coreyt.github.io/coral/`) so Slice 40/60 E2E can target a local
     editor preview origin without HTML edits.
5. **Root Linter / CI Interaction & Architecture Sync:**
   - [eslint.config.mjs](../../../../eslint.config.mjs) already ignores
     `**/dist/**`, `**/node_modules/**`, `**/playwright-report/**`,
     `**/.vite/**`, `**/test-results/**`, and `**/blob-report/**`. Note that
     `tseslint.configs.recommended` enforces `@typescript-eslint/no-unused-vars`
     as an error (without `argsIgnorePattern: '^_'`) on `website/**/*.{js,mjs}`
     because the `warn` relaxation in `eslint.config.mjs` applies only to
     `**/*.{ts,tsx}`; all new/modified `.js`/`.mjs` files must keep zero
     unused variables or parameters so root `eslint .` passes cleanly.
   - [knip.json](../../../../knip.json) targets `packages/*` workspaces only.
   - [website/README.md](../../../../website/README.md) already passes `lint:md`
     post-Slice 10; updates to `website/README.md`,
     `website/public/licenses/fonts-README.md`, this plan, and
     [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`## Standalone website
     surface`, per `P4-04`) must keep `# Heading`, `<= 80` col wrapping, no
     bare URLs, and clean links under `.markdownlint-cli2.jsonc`.

### 2.4 Initial Design Draft

#### A. Route Layout & Vite MPA Config

```text
website/
├── index.html                        # Root / (nav, fonts, syntax/a11y fixes, assets, colophon)
├── embed/mcp/index.html              # Route /embed/mcp/
├── learn/spatial-intent/index.html   # Route /learn/spatial-intent/
├── compare/index.html                # Route /compare/
├── examples/index.html               # Route /examples/
├── public/
│   ├── favicon.svg                   # (diagrams/ removed — moved to src/assets/)
│   └── licenses/                     # Canonical SIL OFL 1.1 texts + lint:md-clean fonts-README.md
├── scripts/
│   └── generate-diagrams.mjs         # Reads diagram-sources.js; emits SVGs + text fixtures
├── src/
│   ├── assets/diagrams/              # CLI-generated SVGs imported via Vite
│   ├── data/
│   │   ├── diagram-sources.js        # Pure .coral sources (Node-safe; zero .svg imports)
│   │   ├── generated-text-fixtures.js # Generated renderText ASCII/comment fixtures
│   │   ├── links.js                  # Configurable editor/docs URLs + catalog IDs
│   │   ├── samples.js                # Home + /learn/ samples (sources + ES SVG imports + fixtures)
│   │   ├── mcp-tools.js              # 7-tool stdio JSON payloads & error envelopes
│   │   └── examples-data.js          # Flagship card metadata + copyable .coral DSL
│   ├── scripts/
│   │   ├── main.js                   # Entry for / (existing + site-links)
│   │   ├── site-links.js             # Hydrates [data-editor-*] from VITE_CORAL_EDITOR_ORIGIN
│   │   ├── split-panes.js            # Split divider resize + live aria-valuenow updates
│   │   ├── mcp-inspector.js          # Entry for /embed/mcp/
│   │   ├── spatial-tabs.js           # Entry for /learn/spatial-intent/
│   │   ├── compare-page.js           # Entry for /compare/
│   │   └── examples-gallery.js       # Entry for /examples/ (copy DSL, mobile toggle)
│   └── styles/
│       ├── fonts.css                 # @fontsource-variable/* imports
│       ├── tokens.css                # Palette (AA --ink-muted #55645d) + font tokens
│       ├── layout.css                # Mat header/footer, nav, sub-page bands
│       └── components.css            # Workbench, inspectors, matrices, gallery
├── tests/
│   └── home.spec.mjs                 # MPA static server + 5-route smoke + a11y + zero-CDN
├── package.json                      # Keeps vite/playwright; adds fonts + @axe-core/playwright
├── package-lock.json                 # Refreshed standalone lockfile (Slice 10 base)
└── vite.config.js                    # rollupOptions.input + VITE_CORAL_EDITOR_ORIGIN HTML rewrite
```

#### B. Self-Hosted WOFF2 Fonts & OFL Notices

- Replace Google Fonts `<link>` tags in `website/index.html` and omit them on
  all 4 sub-routes.
- Install exact-pinned Fontsource variable WOFF2 packages (`5.3.0`) in
  `website/package.json`: `"@fontsource-variable/inter": "5.3.0"`,
  `"@fontsource-variable/lora": "5.3.0"` (importing both `wght.css` and
  `wght-italic.css`), `"@fontsource-variable/plus-jakarta-sans": "5.3.0"`, and
  `"@fontsource-variable/jetbrains-mono": "5.3.0"`, alongside
  `"@axe-core/playwright": "4.14.1"`.
- Update `tokens.css` font stacks (`'Plus Jakarta Sans Variable'`, `'Lora
  Variable'`, `'Inter Variable'`, `'JetBrains Mono Variable'` with exact
  fallback family names) and inline SVG `font-family` attributes in
  `website/index.html` (`lines 35–37, 63, 148, 154, 160, 166, 171`).
- Keep ONE canonical license directory at `website/public/licenses/`
  (`fonts-README.md`, `inter-OFL-1.1.txt`, `lora-OFL-1.1.txt`,
  `plus-jakarta-sans-OFL-1.1.txt`, `jetbrains-mono-OFL-1.1.txt`), which Vite
  copies automatically into `website/dist/licenses/`. Author
  `website/public/licenses/fonts-README.md` to pass root `markdownlint-cli2`
  (`# Heading`, `<= 80` cols, no bare URLs).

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
     envelopes (including `coral_convert` `isError: true` refusals
     `mcp.coral028.writer.unavailable` for DOT/PlantUML and
     `mermaid.diagram.unsupported` for unsupported Mermaid kinds, plus an
     explicit heuristic note for `coral_generate`), along with copyable
     `npx -y @coral-viz/mcp-server` (`Node.js >= 24.19.0`) and standalone
     `coral` CLI commands.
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
     --profile comment --comment slash` and paginated `--format ascii`) across
     `architecture`, `flowchart`, and `uml-sequence` (emitted to
     `src/data/generated-text-fixtures.js`), noting all 13 `renderText`
     notations.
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
     ordered with `Order Service`, `AI/ML Pipeline`, `UML Sequence`,
     `Document-Local @symbol (0.2.9)`, plus the remaining `8` currently shipped
     [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
     entries (`architecture`, `flowchart`, `data-engineering`, `bpmn`, `code`,
     `block`, `sketch`, `uml-class` — `12` total, excluding retired `erd` and
     deferring Slice 40's `infrastructure`/`crows-foot-erd`/`uml-state` catalog
     links until Slice 40 adds them).
   - Each card provides: (a) clean rendered SVG preview, (b) expandable/copyable
     `.coral` DSL drawer usable on `<800px` mobile screens, and (c) configurable
     **Open in Coral** link (`?example=<id>&catalog=1.0.0`).
   - Dedicated **Paste Mermaid -> Convert to Coral** quick-launch banner wired
     to `editorMermaidEntryUrl()` (`?entry=mermaid-paste`) + `<800px` desktop
     Chrome `>= 800x600` workbench advisory banner (preserving primary
     inspection CTAs on mobile).

#### D. Root `/` Wiring, Syntax/A11y Fixes & Configurable Editor Links

- Fix both non-canonical `constraint: node dlq below node worker` lines in
  `website/index.html` (`line 113` hero workbench added line and `line 255`
  Section 02 PR diff card) to valid Coral syntax
  (`constraint dlq_below: node dlq below node worker`, verified with
  `coral validate` against `grammar-028.ebnf` `spatial_constraint`).
- Fix pre-existing WCAG 2.1 AA axe-core issues on `/`: darken `--ink-muted`
  (`tokens.css:19`) from `#6e7e77` to `#55645d` (`>= 5.7:1` contrast), remove
  sub-AA `opacity: 0.45` on visible UI text/controls
  (`components.css:181,233`), and add `aria-valuenow`, `aria-valuemin="24"`,
  `aria-valuemax="68"` on both `.split-handle` elements
  (`website/index.html:119,219`, updated live in `split-panes.js`).
- Update `website/index.html` line 221 (`./diagrams/architecture-anemone.svg`)
  to Vite-managed `/src/assets/diagrams/architecture-anemone.svg` (or hydrate via
  `main.js` ES import), update stale `--comment //` comment in
  `website/src/data/samples.js:53` to `--profile comment --comment slash`, and
  remove `website/public/diagrams/`.
- Update `website/index.html` top nav to link `/examples/`,
  `/learn/spatial-intent/`, `/embed/mcp/`, `/compare/`, and GitHub, keeping `/`
  anchors (`#surfaces`, `#tooling`, `#migrate`) accessible from Hero and
  section headers without exceeding 5–6 top nav items.
- Annotate editor CTA `<a>` elements with `data-editor-example="order-service"`
  (and `data-editor-entry="mermaid-paste"` where applicable) and align BOTH
  build-time HTML and runtime JS: add a lightweight `transformIndexHtml` hook
  in `website/vite.config.js` when `VITE_CORAL_EDITOR_ORIGIN` is set so built
  `dist/**/*.html` rewrites default `https://coreyt.github.io/coral/` editor
  links directly, while `src/data/links.js` + `site-links.js` resolve the
  same normalized `VITE_CORAL_EDITOR_ORIGIN` at runtime.
- Update `/` colophon to `Coral 0.2.17` with `/compare/`, `Language Spec 1.3.0`,
  and `Capability Matrix` links.

### 2.5 Challenging Aspects & Web-Research Findings

Three targeted `search_web` checks surfaced specific implementation hazards:

1. **Vite 8 MPA `base: './'` Depth Hazard & Node `.svg` ESM Imports:**
   - *Research finding:* With `base: './'`, Vite automatically rewrites
     JS/CSS/bundled asset URLs (`./assets/...` on `/`, `../../assets/...` on
     `/embed/mcp/index.html`), **but leaves `public/` files verbatim at
     `dist/` root**. Any HTML `src="./diagrams/..."` or JS string
     `'./diagrams/...'` inside a nested route like `/learn/spatial-intent/`
     resolves to `/learn/spatial-intent/diagrams/...` and 404s. Meanwhile,
     Node.js cannot import `.svg` files as ES modules if `generate-diagrams.mjs`
     imports a browser module containing `import ... from '*.svg'`.
   - *Design response:* Isolate pure `.coral` source strings (zero `.svg`
     imports) into Node-safe `website/src/data/diagram-sources.js` imported by
     both `scripts/generate-diagrams.mjs` and browser modules (`src/data/samples.js`,
     `src/data/examples-data.js`). Emit generated SVGs into
     `website/src/assets/diagrams/` (deleting `website/public/diagrams/`) and
     emit generated `renderText` ASCII/comment outputs into
     `src/data/generated-text-fixtures.js`. Keep only `favicon.svg` and
     canonical `licenses/` in `public/`, referenced with depth-relative paths
     (`./` at `/`, `../` at `/compare/` and `/examples/`, `../../` at
     `/embed/mcp/` and `/learn/spatial-intent/`).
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
     `@fontsource-variable/lora/wght-italic.css` alongside
     `@fontsource-variable/inter`, `@fontsource-variable/plus-jakarta-sans`, and
     `@fontsource-variable/jetbrains-mono` in `src/styles/fonts.css`, and rely
     on `font-display: swap` + Latin `unicode-range` subsetting (adding a small
     Vite `generateBundle` / `transformIndexHtml` preload injector only if
     critical-path font metrics warrant it — keeping zero brittle hashes in
     HTML).
3. **Static MPA Playwright Routing, Trailing Slashes & CDN/A11y Gates:**
   - *Research finding:* Static servers like GitHub Pages/Nginx serve
     `route/index.html` on `/route/` and `301`-redirect `/route` -> `/route/`
     because relative `./` and `../` links break without the trailing slash.
     Meanwhile, `home.spec.mjs` currently returns `404` for any directory path,
     lacks `.woff2` MIME mapping, and `abs.startsWith(root)` without `sep` can
     match sibling directories (`dist-other`). Also, `page.on('request')`
     fires on `data:font/woff2` or `blob:` URIs whose `hostname` is empty.
   - *Design response:* Upgrade `startStaticServer` in `home.spec.mjs` to use
     `abs.startsWith(root + sep)` (with `abs === root` handled cleanly), serve
     `index.html` for directories, issue `301` redirects when a directory lacks
     a trailing slash, add `.woff2` (`font/woff2`) and `.coral` (`text/plain;
     charset=utf-8`) MIME types, filter `page.on('request')` checks to
     `http:`/`https:` URLs (`hostname === '127.0.0.1'`) so `data:font/woff2`
     URIs do not false-trigger, and fail on any axe WCAG 2.1 AA violations
     across desktop (`1440x960`) and mobile (`390x844`).

### 2.6 Architectural-Fit Check & Revised Design

Applying Section 2.3 and Section 2.5 refinements yields three concrete revisions
to the initial draft:

1. **Diagram Assets Live Under `src/assets/diagrams/` with Node-Safe Sources:**
   `website/src/data/diagram-sources.js` owns pure `.coral` sources so
   `website/scripts/generate-diagrams.mjs` runs cleanly in Node without `.svg`
   ESM import errors, writing SVGs to `website/src/assets/diagrams/` (with
   `website/public/diagrams/` deleted) and `renderText` fixtures to
   `website/src/data/generated-text-fixtures.js`. Browser modules import SVGs
   via ES `import` (and `website/index.html:221` uses Vite-resolved
   `/src/assets/...`), guaranteeing `base: './'` portability across `/` (depth
   0), `/compare/` and `/examples/` (depth 1), and `/embed/mcp/` and
   `/learn/spatial-intent/` (depth 2).
2. **Depth-Safe Static Root Links & Shared Header/Footer Consistency:** Because
   the website uses zero frameworks, HTML pages use explicit relative links
   verified by Playwright (`tests/home.spec.mjs`) across every navigation item
   on all 5 routes — preventing `/` relative link breakage when hosted at a
   subpath.
3. **Truthful `0.2.17` Scope + Slice 40 URL & Architecture Alignment:** All copy
   cites `0.2.17` facts directly verified in
   [capabilities.md](../../../../docs/use/reference/capabilities.md),
   [notations.md](../../../../docs/use/reference/notations.md),
   [mcp-server.md](../../../../docs/embed/reference/mcp-server.md),
   [conversion-support.md](../../../../docs/use/reference/conversion-support.md),
   and
   [competitor-comparison-report.md](../../0.2.14/slice-70/competitor-comparison-report.md),
   `website/index.html` (`lines 113, 255`) fixes `constraint:` to
   `constraint dlq_below: node dlq below node worker`, every editor deep-link
   defaults to `?example=<id>&catalog=1.0.0` via `VITE_CORAL_EDITOR_ORIGIN`,
   and [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) documents `## Standalone
   website surface`.

### 2.7 Prerequisite Work Surfaced for the Next Reviewer

1. **Slice 10 Prework Gate (RESOLVED in `63f558d6`):**
   [Slice 10 Status](../status/slice-10.md) already cleared `lint:md` errors in
   [website/README.md](../../../../website/README.md) and
   `dev/designs/early-market-strategy/*.md`, committed `website/package-lock.json`
   with pinned `@playwright/test` (`1.65.0`) + `vite` (`8.3.6`), wired the 16th
   `website` CI job (`npm run verify:website`), and verified Chromium Playwright
   execution.
2. **Slice 40 URL Contract Coordination (RESOLVED in `slice-40/plan.md`):**
   [Slice 40 Plan](../slice-40/plan.md) locks `?example=<id>&catalog=1.0.0`,
   `?entry=mermaid-paste` (optional `&sample=`), and `VITE_CORAL_EDITOR_ORIGIN`
   (defaulting to `https://coreyt.github.io/coral/`). Slice 20 isolates URL
   construction in `website/src/data/links.js` and keeps `/examples/` strictly on
   the `12` currently active `catalog.json` IDs.
3. **Root Linter, Playwright Parity & Architecture Checks:** Root
   [eslint.config.mjs](../../../../eslint.config.mjs) scans `website/` JS/MJS
   files via `eslint .` during `ci:source`, and
   [workflow-policy.mjs](../../../../scripts/workflow-policy.mjs) /
   [release-version.test.mjs](../../../../scripts/release-version.test.mjs)
   enforce exact `@playwright/test` (`1.65.0`) parity with root `package.json`.
   Confirm zero rule conflicts on new `website/src/**/*.js` and
   `website/tests/*.mjs` files, `<= 80`-col compliance on `dev/ARCHITECTURE.md`
   (`## Standalone website surface`) and `website/README.md`, and green
   `check:gitleaks` after adding Fontsource (`5.3.0`) and `@axe-core/playwright`
   (`4.14.1`).
4. **Colophon Version Note:** Keep `Coral 0.2.17` in Slice 20 (matching the
   published baseline and `catalog.json` `runtimeVersion`); Slice 60 bumps both
   to `0.2.18` at candidate alignment.

---

## 3. Full Actionable Slice Plan

### Phase 0: Pre-Implementation Verification & Max-Tier Review Gate

1. **Verify Post-Slice-10 Clean Baseline:** Confirm `git status` is clean on
   `dev/0.2.18` at or after `63f558d6`
   ([Slice 10 Status](../status/slice-10.md)) and confirm active IDs in
   [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
   (`12` active entries) and URL schema in [Slice 40 Plan](../slice-40/plan.md)
   without re-running Slice 10 prework.
2. **Max-Tier Plan & Design Review:** Invoke a **Max-tier** subagent to
   critically review `dev/releases/0.2.18/slice-20/plan.md` (covering Slice
   Prep, 4 sub-route designs, Vite MPA relative-path resolution, WOFF2/OFL
   handling, `/` syntax fix, `dev/ARCHITECTURE.md` update, and verification
   matrix).
3. **FIX-1 Cycle & Freeze:** Apply valid reviewer findings in at most **one
   `FIX-1` cycle**, re-verify `markdownlint-cli2` + `check-markdown-links.mjs`,
   and commit the approved Slice 20 plan before starting Phase 1.

### Phase 1: Package Dependencies, Fontsource WOFF2, Asset Migration & Vite MPA

- **Target Files:**
  - `website/package.json` & `website/package-lock.json` (extending Slice 10's
    pinned base)
  - `website/vite.config.js`
  - `website/public/licenses/` (single canonical directory: `lint:md`-clean
    `fonts-README.md` + 4 `*-OFL-1.1.txt` files)
  - `website/src/data/links.js`, `website/src/data/diagram-sources.js`,
    `website/src/data/generated-text-fixtures.js`
  - `website/scripts/generate-diagrams.mjs` & `website/src/assets/diagrams/`
    (removing `website/public/diagrams/`)
- **Exact Steps:**
  1. Preserve Slice 10's exact pins (`"@playwright/test": "1.65.0"`,
     `"vite": "8.3.6"`) and `"@coral-viz/render": "^0.2.17"` in
     `website/package.json`; add exact pins `"@axe-core/playwright": "4.14.1"`
     and `"@fontsource-variable/inter": "5.3.0"`,
     `"@fontsource-variable/lora": "5.3.0"`,
     `"@fontsource-variable/plus-jakarta-sans": "5.3.0"`,
     `"@fontsource-variable/jetbrains-mono": "5.3.0"`; run `npm install` inside
     `website/` to refresh `website/package-lock.json` (confirming zero
     `file:` or monorepo links and preserved `@playwright/test` `1.65.0`
     parity with root `package.json`).
  2. Update `website/vite.config.js`: register `build.rollupOptions.input` for
     `main` (`index.html`), `embedMcp` (`embed/mcp/index.html`),
     `learnSpatialIntent` (`learn/spatial-intent/index.html`), `compare`
     (`compare/index.html`), and `examples` (`examples/index.html`), and add
     a lightweight `transformIndexHtml` hook when `VITE_CORAL_EDITOR_ORIGIN` is
     set so built `dist/**/*.html` rewrites default
     `https://coreyt.github.io/coral/` editor links directly alongside
     `links.js`.
  3. Create `website/src/data/links.js` normalizing `EDITOR_BASE_URL`
     (`import.meta.env.VITE_CORAL_EDITOR_ORIGIN || 'https://coreyt.github.io/coral/'`)
     with trailing slash, plus `DOCS_BASE_URL`, `CATALOG_VERSION = '1.0.0'`,
     `editorExampleUrl(id)`, and `editorMermaidEntryUrl(sample)`.
  4. Extract pure `.coral` source strings (zero `.svg` imports) into Node-safe
     `website/src/data/diagram-sources.js`, and update
     `website/scripts/generate-diagrams.mjs` to import `diagram-sources.js`,
     emit all `/` and sub-route SVGs into `website/src/assets/diagrams/`
     (removing legacy `website/public/diagrams/`), emit generated `renderText`
     ASCII/comment outputs via `@coral-viz/render` CLI (`coral render --format
     ascii --profile comment --comment slash` and `--format ascii`) into
     `website/src/data/generated-text-fixtures.js`, emit the 5-node Stage 3 MCP
     SVG (`order-service-idempotency.svg`) matching Stage 2 DSL 1:1, and run
     `coral validate` against the corrected `/` Hero `order-service.coral`
     snippet (`constraint dlq_below: node dlq below node worker`).
  5. Bundle SIL OFL 1.1 license files and a root `markdownlint-cli2`-clean
     `fonts-README.md` (`# Heading`, `<= 80` cols, no bare URLs) solely under
     `website/public/licenses/` (copied automatically to
     `website/dist/licenses/` by Vite).

### Phase 2: TDD RED — Multi-Route Static Server & Verification Suite

- **Target Files:** `website/tests/home.spec.mjs` (plus optional helper
  `website/tests/mpa-helpers.mjs` if keeping specs modular)
- **RED Assertions Written Before Sub-Route Implementation:**
  1. Upgrade `startStaticServer` to guard containment with
     `abs.startsWith(root + sep)` (handling `abs === root`), resolve `/route/`
     -> `route/index.html`, emit `301` redirect for `/route` -> `/route/`
     (missing trailing slash), and serve `.woff2` as `font/woff2` and `.coral`
     as `text/plain; charset=utf-8`.
  2. Add failing route tests for `/`, `/embed/mcp/`, `/learn/spatial-intent/`,
     `/compare/`, and `/examples/` checking:
     - HTTP `200` on HTML and every sub-resource (`0` `>= 400` responses).
     - **Zero external requests:** filter `page.on('request')` to `http:` and
       `https:` URLs (so `data:font/woff2` URIs do not false-trigger), fail if
       `hostname !== '127.0.0.1'`, and fail if `fonts.googleapis.com` or
       `fonts.gstatic.com` appears in `website/dist/`.
     - **Font verification:** `document.fonts.ready` + computed `fontFamily` on
       logo, `h1`, `body`, and `code` resolves without Google CDN links.
     - **All 5 route interactions & fixes:** `/` 7 existing checks + nav link
       targets + valid `constraint dlq_below: node dlq below node worker` in
       Hero and Section 02 PR diff (and absence of `website/public/diagrams/`);
       `/embed/mcp/` 7-tool inspector clicks (using
       `mcp.coral028.writer.unavailable` / `mermaid.diagram.unsupported`) +
       5-node SVG presence + non-red kept pins; `/learn/spatial-intent/` SVG
       <-> `renderText` ASCII switcher; `/compare/` terminology & copy
       guardrails; `/examples/` `12` active catalog cards + copyable `.coral`
       drawer + configurable `?example=...&catalog=1.0.0` &
       `?entry=mermaid-paste` links.
     - **Desktop (`1440x960`) & Mobile (`390x844`) layout:** `scrollWidth <=
       innerWidth` (zero horizontal overflow) and visible mobile CTA / desktop
       Chrome notice on `<800px`.
     - **WCAG 2.1 AA audit:** `@axe-core/playwright` (`wcag2a`, `wcag2aa`,
       `wcag21a`, `wcag21aa`) returns `0` violations across all 5 routes
       (catching pre-existing `/` contrast/opacity/separator-ARIA issues until
       Phase 3 resolves them).
  3. Run `npm run test:smoke` inside `website/` and confirm expected RED
     failures against unimplemented sub-routes, Google Fonts CDN, pre-existing
     `/` axe violations, and stale `/` syntax/paths.

### Phase 3: GREEN Part 1 — Fonts, Diagram Migration, `/` Syntax/A11y Fixes & Wiring

- **Target Files:** `website/index.html`, `website/src/styles/fonts.css`,
  `website/src/styles/tokens.css`, `website/src/styles/layout.css`,
  `website/src/styles/components.css`, `website/src/data/diagram-sources.js`,
  `website/src/data/generated-text-fixtures.js`, `website/src/data/samples.js`,
  `website/src/scripts/main.js`, `website/src/scripts/split-panes.js`,
  `website/src/scripts/site-links.js`
- **Steps:**
  1. Remove Google Fonts `<link>` elements from `website/index.html`; create
     `website/src/styles/fonts.css` importing `@fontsource-variable/inter`,
     `@fontsource-variable/lora/wght.css`,
     `@fontsource-variable/lora/wght-italic.css`,
     `@fontsource-variable/plus-jakarta-sans`, and
     `@fontsource-variable/jetbrains-mono` (imported in every route entry
     module); update `tokens.css` font stacks and inline SVG `font-family`
     attributes in `website/index.html`.
  2. Resolve pre-existing WCAG 2.1 AA axe violations on `/`: darken
     `--ink-muted` in `website/src/styles/tokens.css:19` (`#6e7e77` ->
     `#55645d`, `>= 5.7:1` contrast), remove sub-AA `opacity: 0.45` on visible
     UI text/controls (`website/src/styles/components.css:181,233`), and add
     `aria-valuenow` (`47` on `#hero-split-handle` at
     `website/index.html:119`, `46` on `#surface-split-handle` at
     `website/index.html:219`), `aria-valuemin="24"`, and `aria-valuemax="68"`
     on `.split-handle` (kept updated live in
     `website/src/scripts/split-panes.js`).
  3. Update `website/src/data/samples.js` to consume `diagram-sources.js`,
     `../assets/diagrams/*.svg`, and `generated-text-fixtures.js` (and fix its
     stale `--comment //` header on `line 53` to `--profile comment --comment
     slash`), update `website/index.html` line `221` to Vite-resolved
     `/src/assets/diagrams/architecture-anemone.svg`, and delete
     `website/public/diagrams/`.
  4. Fix both occurrences of `constraint: node dlq below node worker` in
     `website/index.html` (`lines 113, 255`) to
     `constraint dlq_below: node dlq below node worker` and verify the Hero
     `.coral` source via `coral validate`.
  5. Wire `/` top nav (`/examples/`, `/learn/spatial-intent/`, `/embed/mcp/`,
     `/compare/`, GitHub), colophon (`/compare/`, Language Spec `1.3.0`,
     Capability Matrix), and `data-editor-example="order-service"` CTAs via
     `site-links.js` + `links.js` (aligned with `vite.config.js`
     `transformIndexHtml`).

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
     Coral architecture diagrams, accurate `0.2.17` capabilities/error codes,
     and exact active `catalog.json` IDs (`12` entries, no retired `erd`).

### Phase 5: Architecture & Website Docs, Standalone Fork Check

- **Update [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`P4-04` /
  `P3-10`):** Add `## Standalone website surface` (strictly `<= 80` cols, zero
  external architecture-framework terminology, matching the post-Slice-10
  `0.2.17` baseline) documenting:
  `website/` living outside root `"workspaces"`, Vite 8 MPA `base: './'` +
  `src/assets/diagrams/` asset resolution, Node-safe `diagram-sources.js` +
  build-time `@coral-viz/render` CLI SVG/ASCII generation, self-hosted
  Fontsource WOFF2 + canonical `public/licenses/` SIL OFL 1.1 bundling, zero
  `packages/*` or `dev/` imports, coexistence with `build/site/examples/`
  (`scripts/example-catalog.mjs` & `scripts/online-delivery.mjs`), and the
  canonical `VITE_CORAL_EDITOR_ORIGIN` build/runtime link contract.
- **Update [website/README.md](../../../../website/README.md)** (preserving
  Slice 10's `<= 80`-col clean wrap) to document the 5 MPA routes,
  `generate:diagrams`, `VITE_CORAL_EDITOR_ORIGIN`, self-hosted WOFF2/OFL
  notices, and standalone `test:smoke`.
- **Standalone Fork Portability Check:** Run `npm ci && npm run build &&
  npm run test:smoke` against a clean temporary copy of `website/` outside the
  monorepo root (`git subtree split --prefix=website` dry check) and remove the
  temporary directory afterward.

### Phase 6: Blast-Radius Check, Pro-Tier Code Review & Standard-Tier Verification

1. **Blast-Radius Audit:** Confirm `git diff --stat` touches only `website/`,
   [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`## Standalone website
   surface`), and Slice 20 plan/status docs
   (`dev/releases/0.2.18/slice-20/plan.md`,
   `dev/releases/0.2.18/status/slice-20.md`), with zero edits to `packages/*`,
   root `package.json`, `.github/workflows/`, `dev/release-policy.json`, or
   `scripts/online-delivery.mjs`.
2. **Pro-Tier Code Review:** Run a **Pro-tier** subagent to inspect all
   new/modified HTML, CSS, JS, `vite.config.js`, `package.json`,
   `package-lock.json`, `tests/home.spec.mjs`, and `dev/ARCHITECTURE.md` for
   security, relative-path correctness, a11y gaps, terminology compliance,
   ESLint unused-var safety on `.js`/`.mjs`, and dead code; fix any findings.
3. **Standard-Tier Verification Matrix:** Run a **Standard-tier** subagent to
   execute and record every check below after final edits:

| Check Scope | Exact Command | Pass Condition |
| --- | --- | --- |
| Diagram generation & `/` syntax | `cd website && npm run generate:diagrams` + `coral validate` on `/` Hero snippet | `0` exit; SVGs in `src/assets/diagrams/` + `generated-text-fixtures.js` match `@coral-viz/render` CLI; `public/diagrams/` absent |
| Vite MPA build | `cd website && npm run build` | `0` exit; 5 HTML entries + `licenses/` + hashed WOFF2/SVG assets in `dist/` |
| Configurable origin build | `cd website && VITE_CORAL_EDITOR_ORIGIN=http://127.0.0.1:4173/ npm run build` | Built `dist/**/*.html` AND runtime JS emit local origin with `?example=...&catalog=1.0.0` |
| Playwright MPA + a11y + CDN | `cd website && npm run test:smoke` | All 5 routes, desktop & `<800px`, `0` external requests, `0` axe violations |
| Root website gate & parity | `npm run verify:website && npm run check:workflow-policy && npm run test:release-version` | Exits `0`; `@playwright/test` `1.65.0` parity and Slice 10 `website` CI contract intact |
| Standalone fork smoke | Copy `website/` to temp dir -> `npm ci && npm run build && npm run test:smoke` | Exits `0` with zero parent `node_modules` |
| Root ESLint | `npm run lint` (repo root) | `0` errors across repo including `website/` |
| Markdown lint & links | `npm run lint:md && node scripts/check-markdown-links.mjs` | `0` issues across repo including `dev/ARCHITECTURE.md`, Slice 20 plan, and `website/README.md` |
| Online delivery safety | `npm run test:online-delivery && npm run check:gitleaks` | `0` failures; `build/site/` unaffected |

### Risks, Rollback, Status Record & Exit Criteria

- **Risks & Mitigations:**
  - *Nested `base: './'` 404s on sub-routes:* Mitigated by `src/assets/diagrams/`
    Vite imports, deleting `public/diagrams/`, depth-tested relative nav links,
    and Playwright `status < 400` checks on both `/route/` and `/route`
    redirects.
  - *Font bundle size / missing italic glyph:* Mitigated by Fontsource Latin
    variable WOFF2 subsets (`wght` + `wght-italic`) verified by `document.fonts`.
  - *Slice 40 URL parameter drift or unshipped catalog IDs:* Mitigated by
    isolating all editor URLs in `website/src/data/links.js`
    (`VITE_CORAL_EDITOR_ORIGIN` + `?example=...&catalog=1.0.0` +
    `?entry=mermaid-paste`) and targeting only the `12` currently shipped
    `catalog.json` entries.
  - *Playwright parity or standalone fork drift:* Mitigated by preserving Slice
    10's `@playwright/test` (`1.65.0`) + `vite` (`8.3.6`) pins and running both
    `npm run verify:website` and the isolated temp-dir `npm ci` fork smoke.
- **Rollback Plan:** All Slice 20 product work stays confined to `website/` and
  one additive section in `dev/ARCHITECTURE.md`. If any sub-route or font change
  regresses, revert Slice 20 commits cleanly back to the `63f558d6` Slice 10
  baseline without affecting any `@coral-viz/*` package or
  `scripts/online-delivery.mjs`.
- **Durable Status Record:** Write `dev/releases/0.2.18/status/slice-20.md`
  after **Pro-tier** review and **Standard-tier** verification complete,
  recording exact commit SHAs, verification outputs, standalone fork smoke proof,
  and any handoff notes for Slice 40 and Slice 60.
- **Exit Criteria:**
  1. Max-tier plan/design review passed (`<= 1` `FIX-1` cycle) with Slice 10
     gate (`63f558d6`) already verified green.
  2. All acceptance criteria `S20-AC-1` through `S20-AC-11` pass after the final
     edit with zero skipped or relaxed assertions.
  3. Pro-tier code review findings resolved and Standard-tier verification
     matrix passes cleanly.
  4. `dev/releases/0.2.18/status/slice-20.md` committed on `dev/0.2.18`.
