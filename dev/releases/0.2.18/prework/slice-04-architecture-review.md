# Coral 0.2.18 Prework — Slice 4: Architecture Review & Code Alignment

Status: **Analysis-only** (audited `2026-12-02` on branch `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18`). No repository source, manifest, workflow, or
authoritative documentation (`dev/ARCHITECTURE.md`, `dev/requirements/*`,
`CLAUDE.md`) was modified.

## 1. Executive Summary & Synthesis of Slices 0–3

Cross-checking [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) against
[Slice 0](./slice-00-env-infra.md), [Slice 1](./slice-01-libraries.md),
[Slice 2](./slice-02-cruft.md), [Slice 3](./slice-03-product-docs-crud.md), the
five slice plans ([0.2.18 Release Plan](../plan.md)), and current code on
`dev/0.2.18` surfaces **21 proposals (`P4-01`–`P4-21`)**:

- **8 proposed architecture changes (`P4-01`–`P4-08`)** reconciling
  [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) from its stale `0.2.9`
  baseline to shipped `0.2.17` reality and codifying `0.2.18` boundaries across
  `website/`, `@coral-viz/diagram-editor`, `My Icons`, and two-stage candidate
  promotion.
- **13 proposed code changes (`P4-09`–`P4-21`)** aligning workspace manifests,
  `website/` MPA packaging and assets, `@coral-viz/diagram-editor` shell/zoom/
  preferences separation, deep-link startup arbitration, `My Icons` starter-pack
  isolation and `0.2.14`/`0.2.17` edition preservation, and `0.2.18` candidate
  identity across Slices `10`–`60`.

### Key Cross-Codebase Findings Beyond Slices 0–3

1. **Unwired `fitViewOnLoad` & Missing `documentKey` on `CanvasPane`:**
   `PreferencesDialog.tsx` (`components/`) already exposes
   `userPreferences.fitViewOnLoad`, and `useEditorController.ts` forwards
   `documentKey: documentKeyRef.current` to `inspector` props, yet **neither
   `fitViewOnLoad` nor `documentKey` is passed in `canvas` props**, while
   [CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx)
   passes an unconditional React Flow `fitView` prop (`padding: 0.2`) and omits
   the top-right `Style` `<label>` from `fitToVisibleCanvas`.
2. **Confirmed `0.2.14` / `0.2.17` Edition-Pinning Defect:**
   [header028.ts](../../../../packages/language/src/parser/header028.ts)
   admits `@symbol` for any `editionAdmitsUserSymbols029` (`>= 0.2.9`) and
   throws inside `pinHeaderEdition029` if already `>= 0.2.9`, yet
   [sourceOwnedEdits028.ts](../../../../packages/diagram-editor/src/sourceOwnedEdits028.ts)
   calls `pinSourceOwnedEdition029` unconditionally in `prepareLocalSymbol029`
   and `editSourceOwnedPortFields029`.
3. **Additional `website/` Alignment Defects on `HEAD`:** Beyond missing
   `website/package-lock.json` and undeclared `@playwright/test` (`P0-01`,
   `P1-05`), `website/` writes generated SVGs to `website/public/diagrams/` and
   links `'./diagrams/*.svg'`, which breaks on depth 1–2 sub-routes under Vite
   `base: './'`, hardcodes `https://coreyt.github.io/coral/`, retains Google
   Fonts CDN links, and displays non-canonical `constraint: node dlq below node
   worker` syntax in [website/index.html](../../../../website/index.html)
   instead of [SPEC.md](../../../../packages/language/SPEC.md) `G.7.3` syntax.
4. **Unused Runtime `libavoided-js` Pin in `@coral-viz/viz`:** Inspecting
   `packages/viz/src/` confirms zero runtime imports of `libavoided-js`; only
   [libavoided-smoke.test.ts](../../../../packages/viz/test/libavoided-smoke.test.ts)
   imports it, so aligning `@coral-viz/viz` from `0.1.2` to `0.1.3` (`P1-01`)
   carries minimal runtime blast radius while eliminating lockfile duplication.
5. **Stale `/coral/examples/` Generator Copy in `scripts/example-catalog.mjs`:**
   [example-catalog.mjs](../../../../scripts/example-catalog.mjs) emits HTML
   stating *"The editor asks you to open the selected example"* and *"ERD
   examples are not supported"*, which drifts once Slice 40 introduces direct
   clean-profile deep links and `crows-foot-erd`.

---

## 2. High-Level Code-to-Architecture Alignment Check

### 2.1 `dev/ARCHITECTURE.md` Drift vs. Shipped `0.2.17` Codebase

Direct inspection of [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) confirms
substantial accumulated drift since `0.2.9`:

| Architecture Section | Current `dev/ARCHITECTURE.md` State | Verified `dev/0.2.18` (`0.2.17` Baseline) Reality | Alignment Gap |
| --- | --- | --- | --- |
| Title & Status (`1–19`) | `# Coral 0.2.9 Architecture`; cites `0.2.8` at `eb66a7f`, `0.2.9` Slice 30, and `[Language Specification 1.2.0]` link label. | Shipped `0.2.17`; [SPEC.md](../../../../packages/language/SPEC.md) is normative `1.3.0`; `0.2.14` and `0.2.17` saved-source editions shipped. | `P4-01` |
| Package boundaries (`48–75`) | Lists 7 workspaces without `@coral-viz/render` `bin.coral`, browser `renderText` export, or `parrotfishClassic` tree-shaking. | [packages/render/package.json](../../../../packages/render/package.json) declares `bin.coral`; [packages/browser/src/index.ts](../../../../packages/browser/src/index.ts) re-exports `renderText`; [parrotfishClassic.ts](../../../../packages/render/src/parrotfishClassic.ts) is isolated from [serialize.ts](../../../../packages/render/src/svg/serialize.ts). | `P4-01`, `P4-02` |
| Notations & Visual Styles (`119–143`) | Does not reflect `0.2.14` (`infrastructure`, Crow's Foot `erd`, expanded `block`/`architecture`), `0.2.17` visual `uml-state`, or Anemone v2 / Parrotfish. | [notations/index.ts](../../../../packages/render/src/notations/index.ts) registers 13 notations; [parrotfish.ts](../../../../packages/render/src/parrotfish.ts) and [visualStyle028.ts](../../../../packages/render/src/visualStyle028.ts) own `lowfi`/`hifi`/`anemone`/`parrotfish`. | `P4-01` |
| Transpilation (`48–118`) | Omits deterministic Top-5 Mermaid-to-Coral transpiler. | [packages/language/src/transpile/mermaid/index.ts](../../../../packages/language/src/transpile/mermaid/index.ts) and [transpileMermaid0214.ts](../../../../packages/render/src/transpileMermaid0214.ts) implement 5-stage + Stage 4B transpilation. | `P4-01` |
| Character and ASCII output (`144–180`) | Treats `renderInstalledCharacterPreview028` and character-only `uml-state` as active architecture. | [characterPreview028.ts](../../../../packages/render/src/characterPreview028.ts) is `@deprecated` as of `0.2.17`; [textRenderer/index.ts](../../../../packages/render/src/textRenderer/index.ts) serves all 13 `textNotations`. | `P4-02` |
| On-device editing model (`210–252`) | Header says *"Planned for 0.2.10 and not part of the 0.2.9 baseline above"*. | [releaseFeatures029.ts](../../../../packages/diagram-editor/src/releaseFeatures029.ts) enables `ON_DEVICE_MODEL_AVAILABLE = true` for `coralsmol-lfm230-r2f-q4`. | `P4-01` |
| Delivery & Example catalog (`254–314`) | Claims application is online-only at `/coral/`, catalog targets `0.2.9`, and website handoff always opens `Welcome`. | Standalone `website/` exists; Slice 40 shifts clean deep-link arrival to direct open; Slice 60 aligns `0.2.18` two-stage promotion. | `P4-04`, `P4-06`, `P4-08` |

### 2.2 `website/` Fork-Readiness Boundary vs. `packages/*` & `online-delivery.mjs`

1. **Workspace & Tooling Separation:** Root
   [package.json](../../../../package.json) lists only the 7 `packages/*`
   workspaces and excludes `website/`, keeping `website/`'s `vite@^8.3.5`
   isolated from root `vitepress` `vite@6.4.5` overrides (`P1-06`). Root
   [eslint.config.mjs](../../../../eslint.config.mjs) lints `website/` JS/MJS
   files while ignoring `**/dist/**`.
2. **Fork-Portability Gaps (`website/`):**
   - [website/package.json](../../../../website/package.json) lacks
     `website/package-lock.json`, uses caret ranges (`^0.2.17`, `^8.3.5`), and
     omits `@playwright/test` even though
     [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs)
     imports it (`P0-01`, `P1-05`).
   - [website/vite.config.js](../../../../website/vite.config.js) configures
     `base: './'` and `publicDir: 'public'`, while
     [generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs)
     writes SVGs to `website/public/diagrams/` referenced via `'./diagrams/...'`
     in [samples.js](../../../../website/src/data/samples.js) and
     [website/index.html](../../../../website/index.html). Under Vite MPA
     sub-routes (`/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`,
     `/examples/`), `public/` outputs stay at `dist/` root and 404 when loaded
     via relative `'./diagrams/...'`. Moving generated SVGs into
     `website/src/assets/diagrams/` (Vite ES imports) restores depth-agnostic
     portability (`P4-12`).
   - [website/index.html](../../../../website/index.html) still loads Google
     Fonts CDN stylesheets (lines 18–23), hardcodes editor links (`lines 81,
     336`), and shows non-canonical `constraint: node dlq below node worker`
     (`lines 113, 255`) rather than
     [SPEC.md](../../../../packages/language/SPEC.md) `constraint <id>: ...`
     syntax (`P4-11`, `P4-12`).
3. **Coexistence of `website/examples/` vs. `build/site/examples/`:**
   [online-delivery.mjs](../../../../scripts/online-delivery.mjs) builds
   `build/site/` (`/coral/` editor, `/coral/docs/` VitePress, and
   `/coral/examples/` via
   [scripts/example-catalog.mjs](../../../../scripts/example-catalog.mjs)
   consuming
   [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)).
   By contrast, `website/examples/` (`/examples/`) is an independent static
   marketing route consuming `@coral-viz/render` CLI at build prep time with
   zero imports from `packages/*` or `dev/`. Both surfaces remain cleanly
   isolated so long as `website/` never reads `../../packages/*` and
   `build/site/` never mixes `website/` assets (`P4-04`). However,
   `scripts/example-catalog.mjs` must update its own generated HTML copy and
   schema checks alongside Slice 40 (`P4-17`).
4. **Env-Var Naming Resolution (`Slice 20` vs. `Slice 40`):**
   Code search confirms neither `VITE_CORAL_EDITOR_URL` nor
   `VITE_CORAL_EDITOR_ORIGIN` exists in the tree today.
   [Slice 20](../slice-20/plan.md) specifies `VITE_CORAL_EDITOR_URL`, whereas
   [Slice 40](../slice-40/plan.md) specifies `VITE_CORAL_EDITOR_ORIGIN` (both
   defaulting to `https://coreyt.github.io/coral/`). Recommend locking
   **`VITE_CORAL_EDITOR_ORIGIN`** as the single canonical build-time env var
   (normalized with trailing `/` inside `website/src/data/links.js`) and
   updating Slice 20's plan at Phase 0 reconciliation (`P4-04`, `P4-12`).

### 2.3 `@coral-viz/diagram-editor` Shell, Coordinator & Preferences Separation

1. **Verified Layer Boundaries:**
   - [App.tsx](../../../../packages/diagram-editor/src/App.tsx) is 17 lines
     (`<= 500` lines enforced by
     [App.boundary.test.ts](../../../../packages/diagram-editor/test/App.boundary.test.ts))
     and composes `useEditorController()` into `<AppView />`.
   - [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx) (310
     lines) handles presentation and `react-resizable-panels` imperative refs.
   - `useEditorController.ts` (7,835 lines) owns source authority,
     `EditorRevision`, `planFileOpen` / `commitPlannedOpen` /
     `commitPreparedDocument`, `documentKeyRef`, `useAutoRecovery`, and guidance
     state.
   - [workspacePreferences.ts](../../../../packages/diagram-editor/src/workspacePreferences.ts)
     (219 lines) enforces presentation-only persistence (`coral.workspace.v1`).
2. **Code-to-Architecture Misalignments for Slices 30–40:**
   - **Preferences Migration & Pane Collapse Guards:**
     `workspacePreferences.ts` defaults to `sourceWidthPercent: 34` and
     `bottomCollapsed: false`, omits `sourceCollapsed`, and rejects any object
     with `Object.keys().length !== 8`. `AppView.tsx` lacks `collapsible` /
     `collapsedSize={0}` on `<Panel id="source">` and unconditionally writes
     `setLayout` and `onSourceWidthChange` (`lines 59–61, 192–194`), which
     would clobber `sourceWidthPercent` with `0` on drag-collapse (`P4-13`,
     `P4-14`).
   - **Chrome & Diagnostic Visibility:**
     [AppHeader.tsx](../../../../packages/diagram-editor/src/components/AppHeader.tsx)
     hardcodes `height: '48px'` (`visual-system.css` sets `min-height: 50px`),
     [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx) places
     `.coral-document-summary` outside `BottomPanel`, and
     [BottomPanel.tsx](../../../../packages/diagram-editor/src/BottomPanel.tsx)
     lacks deduplicated `parseErrors` severity counts or `Enter`/`Space`
     expansion on an already-selected collapsed tab (`P4-14`).
   - **Dead `fitViewOnLoad` Preference & `CanvasPane` Framing:**
     `useEditorController.ts` never passes `userPreferences.fitViewOnLoad` or
     `documentKeyRef.current` inside `canvas` props, and `CanvasPane.tsx`
     unconditionally passes React Flow `fitView` (`FIT_VIEW_OPTIONS = { padding:
     0.2 }`, no `maxZoom: 1.0`, no blank `zoom: 1`), while `fitToVisibleCanvas`
     ignores the top-right `Style` `<label>` (`P4-15`).
   - **Controller Complexity & Per-File Coverage Risk:**
     `packages/diagram-editor/vite.config.ts` enforces an `80/80/80/75`
     per-file coverage threshold on `useEditorController.ts` (`7,835` lines).
     Deep-link URL validation and cue UI must be extracted into pure
     `deepLink.ts` and `DeepLinkCue.tsx`, updating `recoverySettled` startup
     arbitration (`lines 2164–2172`) without bloating `useEditorController.ts`
     (`P4-06`, `P4-16`). New rules in
     [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
     must stay `.coral-*`-scoped per
     [userSymbolStylesheetGuard029.test.ts](../../../../packages/diagram-editor/test/userSymbolStylesheetGuard029.test.ts).

### 2.4 `My Icons` Isolation, `816 KiB` Ceiling & `sourceOwnedEdits028.ts`

1. **Isolation & Browser Payload Ceiling (`816 KiB` / `835,584` B):**
   - [packages/browser/scripts/build.mjs](../../../../packages/browser/scripts/build.mjs)
     and [bundle.test.ts](../../../../packages/browser/test/bundle.test.ts)
     bundle `@coral-viz/language` + `@coral-viz/render` core without
     `svgIconImport029.ts` (`saxes`/`svgo/browser`) or `parrotfishClassic.ts`,
     enforcing `<= 816 KiB` gzip-9 IIFE, ESM `<=` IIFE, and zero dynamic
     `import()` or `fetch()` constructs.
   - Curated `My Icons` starter packs must therefore stay exclusively inside
     `@coral-viz/diagram-editor` (`src/starterPacks/`) loaded on demand via
     Vite dynamic `import('./packs/<id>.json')` chunks (`P4-07`, `P4-20`).
2. **Code Gaps Requiring Slice 50 Fixes:**
   - **`sourceOwnedEdits028.ts` Edition Regression:** Both
     `prepareLocalSymbol029` (`line 721`) and `editSourceOwnedPortFields029`
     (`line 1157`) in
     [sourceOwnedEdits028.ts](../../../../packages/diagram-editor/src/sourceOwnedEdits028.ts)
     unconditionally call `pinSourceOwnedEdition029`, failing on `0.2.14` and
     `0.2.17` documents (`P4-18`).
   - **Quota Error Masking & `100`-Row Cap:**
     [myIcons029.ts](../../../../packages/diagram-editor/src/myIcons029.ts)
     (`lines 68–73`) aborts silently on `> 16 MiB`,
     [useMyIcons029.ts](../../../../packages/diagram-editor/src/useMyIcons029.ts)
     masks the failure with a generic message, and
     [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
     truncates `visible.slice(0, 100)` without pack filtering (`P4-20`).
   - **Ingestion Script & Notice Gaps:**
     [convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
     relies on regex CSS stripping instead of SVGO + `prepareSvgIconImport029` +
     `checkSvgIconBounds029`, emits `.coral` only, and references proprietary
     AWS/Azure/GCP providers (`P4-19`). Meanwhile
     [guidanceContent.ts](../../../../packages/diagram-editor/src/guidanceContent.ts),
     [diagram-editor/THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md),
     and [online-delivery.mjs](../../../../scripts/online-delivery.mjs) must
     propagate permissive pack licenses and LF/CNCF trademark notices (`P4-20`).

### 2.5 `packages/viz` vs. `packages/render` `libavoided-js` Alignment

- [packages/render/package.json](../../../../packages/render/package.json) pins
  `libavoided-js@0.1.3`, whereas
  [packages/viz/package.json](../../../../packages/viz/package.json) pins
  `0.1.2`.
- `packages/viz/src/` contains zero runtime `libavoided-js` imports; only
  [libavoided-smoke.test.ts](../../../../packages/viz/test/libavoided-smoke.test.ts)
  uses it. Meanwhile
  [packages/browser/THIRD_PARTY_NOTICES.md](../../../../packages/browser/THIRD_PARTY_NOTICES.md)
  (`line 503`) and
  [packages/diagram-editor/THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md)
  (`line 12`) still cite `libavoided-js 0.1.2`. Bumping `@coral-viz/viz` to
  `0.1.3` and updating both notice headings in Slice 10 aligns lockfile and
  license metadata (`P4-09`).

---

## 3. Proposed Architecture Changes (`P4-01`–`P4-08`)

All authoritative [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) edits await
**Slice 9** HITL approval and execute in their allocated slices (`10`–`60`):

| Proposal ID | Target Slice | Architecture Change & Scope (`dev/ARCHITECTURE.md`) | Upstream Prework / Draft Links | Effort | Risk | Recommended Disposition |
| --- | :---: | --- | --- | :---: | :---: | --- |
| `P4-01` | `Slice 10` | Reconcile `dev/ARCHITECTURE.md` baseline from `0.2.9` (`eb66a7f`) to shipped `0.2.17`: `Language Specification 1.3.0`, 13 notations in `notations/index.ts`, Anemone v2 / Parrotfish (`parrotfishClassic.ts` tree-shaken from `@coral-viz/browser`), Top-5 deterministic Mermaid transpiler (`transpileMermaidToCoral` + Stage 4B), standalone `coral` CLI (`bin.coral`), and shipped opt-in `coralsmol` (`ON_DEVICE_MODEL_AVAILABLE = true`). | `P3-06` (`DRAFT-ARCH-01`, `DRAFT-ARCH-03`) | S | Low | `include` |
| `P4-02` | `Slice 10` | Rename `## Character and ASCII output` to `## Plain-text and ASCII output`; remove retired `0.2.8` `renderInstalledCharacterPreview028` and character-only `uml-state` active claims; document `packages/render/src/textRenderer/` across all 13 notations and 5 surfaces (including `@coral-viz/browser` `renderText`). | `P3-06` (`DRAFT-ARCH-02`) | S | Low | `include` |
| `P4-03` | `Slice 10` | Wrap [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) lines to `<= 80` chars during baseline reconciliation so its legacy `MD013` exemption in [.markdownlint-cli2.jsonc](../../../../.markdownlint-cli2.jsonc) can retire cleanly. | `P2-06`, `P3-06` | XS | Low | `include` |
| `P4-04` | `Slice 20` | Add `## Standalone website surface` documenting `website/` outside root `"workspaces"`, Vite 8 MPA `base: './'` + `src/assets/diagrams/`, CLI build-time SVG/ASCII generation, self-hosted WOFF2/OFL assets, zero `packages/*` or `dev/` imports, coexistence with `build/site/examples/`, and canonical `VITE_CORAL_EDITOR_ORIGIN`. | `P0-01`, `P1-05`, `P3-10` (`DRAFT-ARCH-04`) | S | Low | `include` |
| `P4-05` | `Slice 30` | Update **Editor assembly and publication** for Step 1 chrome/framing: `useEditorController.ts` ownership of `sourceCollapsed`, `Ctrl/Cmd+B`, `diagnosticSummary`, `documentKey`, and `fitViewOnLoad`; 8-to-9-key `coral.workspace.v1` schema in `workspacePreferences.ts`; `AppView.tsx` panel collapse guards + summary inside `BottomPanel`; `<CanvasViewportController />` (`maxZoom: 1.0`, `Style` overlay padding, blank `100%` scale); and `.coral-*` CSS isolation. | `P3-13` (`DRAFT-ARCH-05`) | S | Low | `include` |
| `P4-06` | `Slice 40` | Update **Shared example catalog** and **Editor assembly**: retire the `0.2.9` rule requiring `WelcomeDialog` on every handoff (`dev/ARCHITECTURE.md:300–301`); codify pure allowlist `deepLink.ts`, `recoverySettled` arbitration (`!hasRecoveryData` -> direct open + `DeepLinkCue.tsx`; `hasRecoveryData` -> recovery-first `WelcomeDialog`), `15`-entry / `13`-notation `catalog.json`, and extraction guardrails keeping `useEditorController.ts` lean. | `P3-17` (`DRAFT-ARCH-06`) | S | Low | `include` |
| `P4-07` | `Slice 50` | Update **Package boundaries** and **Editor assembly**: isolate lazy dynamic-`import()` `starterPacks/` inside `@coral-viz/diagram-editor` (`0` bytes in `@coral-viz/render` core and `@coral-viz/browser` `<= 816 KiB` ceiling), offline pinned `third_party/starter-icons/` SVGO + strict SVG admission pipeline, typed `16 MiB` IndexedDB quota errors, `online-delivery.mjs` notice sync, and `sourceOwnedEdits028.ts` edition preservation. | `P3-21` (`DRAFT-ARCH-07`) | S | Low | `include` |
| `P4-08` | `Slice 60` | Update `dev/ARCHITECTURE.md` baseline heading and **Delivery, limits and release evidence** (plus `CLAUDE.md` / `ENG-06`) to `0.2.18`: codify two-stage `dev/<version>` -> `release/<version>` SHA promotion, `publicationAuthorized` binding, standalone `website/` verification alongside `/coral/`, and immutable `0.2.8`–`0.2.17` editions. | `P0-06`, `P3-01`, `P3-23`, `P3-24` (`DRAFT-ARCH-08`) | S | Low | `include` |

---

## 4. Proposed Code Changes to Align with Architecture (`P4-09`–`P4-21`)

| Proposal ID | Target Slice | Target Files | Observed Gap & Required Code Alignment | Upstream Links | Effort | Risk | Recommended Disposition |
| --- | :---: | --- | --- | --- | :---: | :---: | --- |
| `P4-09` | `Slice 10` | `packages/viz/package.json`, `package-lock.json`, `packages/{browser,diagram-editor}/THIRD_PARTY_NOTICES.md`, `packages/tree-sitter-coral/package.json` | Bump `@coral-viz/viz` `libavoided-js` `0.1.2 -> 0.1.3` (removing dual lockfile entry), update `THIRD_PARTY_NOTICES.md` headers from `0.1.2` to `0.1.3`, and add `"engines": { "node": ">=24.19.0" }` to `tree-sitter-coral`. | `P1-01`, `P1-07` | XS | Low | `include` |
| `P4-10` | `Slice 10` | `.github/workflows/*.yml`, `scripts/workflow-policy.mjs`, `.markdownlint-cli2.jsonc`, `dev/designs/anemone-v2/backups/*.ts.bak`, `dev/designs/anemone-v2/anemone-v2-design-language.md` (lines 4–6, if `.ts.bak` deleted), `website/README.md`, `dev/designs/early-market-strategy/*.md`, `CLAUDE.md:14`, `dev/README.md`, `README.md`, `dev/ROADMAP.md` | Apply pending minor Action bumps (`setup-node`/`setup-python` `v7.1.0`) + policy sync; remove dead `.ts.bak` backups (updating `anemone-v2-design-language.md` lines 4–6 if deleted) and stale `.markdownlint-cli2.jsonc` block; fix pre-existing `lint:md` / link debt including `fix-in-place` on `06-handoff-website-0.2.18-and-wave1.md` (`P2-03`/`P6-07`); and reconcile stale program docs (`CLAUDE.md:14` `0.2.22` payload carryover, `dev/README.md`, `README.md`, `dev/ROADMAP.md`) ahead of Slice 20. | `P1-02`, `P2-01`–`P2-07`, `P2-11`, `P3-01`, `P6-07` | M | Low | `include` |
| `P4-11` | `Slice 20` | `website/package.json`, `website/package-lock.json`, `website/vite.config.js`, `website/index.html`, `website/licenses/`, `website/public/licenses/`, `website/tests/home.spec.mjs` | Exact-pin dev/font packages (`@playwright/test`, `@axe-core/playwright`, `vite`, `@fontsource-variable/*`) while keeping `@coral-viz/render@^0.2.17` pre-publish (`P1-05`/`P7-06`); commit `website/package-lock.json`; register 5 MPA `rollupOptions.input` routes; replace Google Fonts CDN with self-hosted WOFF2 + OFL 1.1 notices; add MPA `/` directory routing, `301` redirects, `.woff2` MIME, and zero-CDN/a11y checks in `home.spec.mjs`. | `P0-01`, `P1-05`, `P3-08`, `P3-09`, `P7-06` | M | Low | `include` |
| `P4-12` | `Slice 20` | `website/scripts/generate-diagrams.mjs`, `website/src/assets/diagrams/`, `website/src/data/{samples,links}.js`, `website/index.html`, sub-routes | Move generated SVGs from `public/diagrams/` to `src/assets/diagrams/` (ES imports safe under `base: './'` across all route depths); centralize CTA URLs in `links.js` reading canonical `VITE_CORAL_EDITOR_ORIGIN`; fix `/` `constraint: node dlq below node worker` to valid `SPEC.md` syntax. | `P3-08`, `Slice 20/40` | M | Low | `include` |
| `P4-13` | `Slice 30` | `packages/diagram-editor/src/workspacePreferences.ts`, `test/workspacePreferences.test.tsx` | Update `DEFAULT_WORKSPACE_PREFERENCES` (`sourceWidthPercent: 26`, `bottomCollapsed: true`, `sourceCollapsed: false`), add `sourceCollapsed` to `WORKSPACE_PREFERENCE_KEYS`, and migrate exact 8-key `v1` payloads non-destructively while rejecting invalid/extra keys. | `P3-12` | S | Low | `include` |
| `P4-14` | `Slice 30` | `AppView.tsx`, `useEditorController.ts`, `AppHeader.tsx`, `BottomPanel.tsx`, `visual-system.css` | Guard `#source` `setLayout` and `onSourceWidthChange` when `sourceCollapsed === true`, add `hidden={sourceCollapsed}` + focus handoff, move `.coral-document-summary` into `BottomPanel`'s `30px` strip, add deduplicated diagnostic severity counts + `Enter`/`Space` tab expand, compact `AppHeader` to `44px` + single `Source` toggle (`<= 12` Tabs), and keep `.coral-*` selectors artwork-safe. | `P3-11`, `P3-12` | M | Medium | `include` |
| `P4-15` | `Slice 30` | `useEditorController.ts`, `CanvasPane.tsx`, `fitInsets.ts`, `test/components/CanvasPane.test.tsx` | Pass `fitViewOnLoad` and `documentKey` inside `canvas` props; replace always-on `fitView` (`padding: 0.2`) with `defaultViewport={{ x: 0, y: 0, zoom: 1 }}` + one-shot `<CanvasViewportController />` (`maxZoom: 1.0`, `zoom: 1` for blank/disabled-fit); tag `Style` `<label>` with `data-coral-canvas-overlay="style"` and include all 4 overlays in `controlSafeFitPadding`. | `P3-12` | M | Medium | `include` |
| `P4-16` | `Slice 40` | `packages/diagram-editor/src/deepLink.ts`, `src/components/DeepLinkCue.tsx`, `useEditorController.ts`, `GuidanceDialogs.tsx`, `AppView.tsx` | Extract fail-closed URL allowlist parser (`?example=&catalog=`, `?entry=mermaid-paste&sample=`) and non-modal `DeepLinkCue` strip (zero focus theft, zero auto-dismiss timer); gate startup in `useEditorController.ts` on `recoverySettled`: suppress `WelcomeDialog` + preserve `replacementNeedsConfirmationRef = false` when `!hasRecoveryData` (uncollapsing `EditorPane` for `mermaid-paste`), and keep recovery primary when `hasRecoveryData`. | `P3-14`, `P3-15` | M | Medium | `include` |
| `P4-17` | `Slice 40` | `exampleCatalog.mjs`, `exampleSources028.ts`, `example-sources/{catalog.json,order-service.coral,*}`, `scripts/example-catalog*.mjs`, `scripts/capability-truth.test.mjs` | Expand `exampleCatalog.mjs` and `catalog.json` to `15` entries / `13` notations (`infrastructure`, `crows-foot-erd`, `uml-state`), `0.2.14`/`0.2.17` editions, and `'anemone'` style (keeping Chen `erd` retired); pre-pin `order-service.coral`; update `scripts/example-catalog.mjs` stale HTML copy (`"asks you"`, `"ERD examples are not supported"`) and `scripts/example-catalog-browser.mjs` / `capability-truth.test.mjs`. | `P3-16` | M | Low | `include` |
| `P4-18` | `Slice 50` | `packages/diagram-editor/src/sourceOwnedEdits028.ts`, `test/sourceOwnedSymbols029.test.ts` | Guard `pinSourceOwnedEdition029` calls in `prepareLocalSymbol029` (`line 721`) and `editSourceOwnedPortFields029` (`line 1157`) with `!editionAdmitsUserSymbols029(...)` so `0.2.14` and `0.2.17` documents preserve their header edition without modifying `@coral-viz/language`. | `P3-19` | XS | Low | `include` |
| `P4-19` | `Slice 50` | `scripts/convert-cloud-icons.mjs`, `scripts/build-starter-icon-packs.mjs`, `packages/diagram-editor/third_party/starter-icons/` | Upgrade `convert-cloud-icons.mjs` to use SVGO + `prepareSvgIconImport029` + `admitSvgArtwork029` + `checkSvgIconBounds029` (`<= 1%` overhang); build `k8s-cncf`, `cloud-generic`, and `platform-primitives` `coral.my-icons` v1 packs offline from pinned permissive snapshots (`ENG-02`, `ENG-05`). | `P3-19`, `P3-20` | M | Medium | `include` |
| `P4-20` | `Slice 50` | `src/starterPacks/{index.ts,packs/*.json}`, `myIcons029.ts`, `useMyIcons029.ts`, `MyIcons029.tsx`, `guidanceContent.ts`, `THIRD_PARTY_NOTICES.md`, `scripts/online-delivery.mjs` | Load starter packs strictly via dynamic `import()` inside `@coral-viz/diagram-editor` (`0` bytes in `@coral-viz/render` or `@coral-viz/browser` `<= 816 KiB`), surface typed `16 MiB` IndexedDB quota errors, add idempotent 1-click import + pack filtering above `100` icons in `MyIcons029.tsx`, and wire pack notices/licenses through `online-delivery.mjs` + `AboutDialog`. | `P3-19`, `P3-20` | L | Medium | `include` |
| `P4-21` | `Slice 9` (policy) -> `Slice 10` / `Slice 60` | Root + 7 workspace `package.json`, `package-lock.json`, runtime versions, `catalog.json`, `renderer-candidate.json`, `release-policy.json`, `.github/workflows/{ci,publish}.yml`, `scripts/workflow-policy.mjs`, `website/` colophon | Atomically align all `0.2.18` release identifiers in Slice 60 while preserving `0.2.8`–`0.2.17` editions and nested `@types/node@24.13.5` entries in `package-lock.json`; test `website/` diagram parity against packed `0.2.18` tarballs pre-publish; apply the Slice 9 `website/` verification policy decision (`Slice 10` `verify:website` + `Slice 60` gate vs expanding `ci.yml` `CLOSED_JOBS` with `workflow-policy.mjs` sync) and execute exact-SHA `release/0.2.18` closure. | `P0-01`, `P0-06`, `P3-22`, `P3-23` | M | Medium | `include` |

---

## 5. Slice 9 Decisions & Pre-Slice-20 Gate Check

1. **Env-Var Canonicalization:** Confirm **`VITE_CORAL_EDITOR_ORIGIN`** as the
   single canonical variable across [Slice 20](../slice-20/plan.md),
   [Slice 40](../slice-40/plan.md), and `website/src/data/links.js`.
2. **CI Coverage for `website/` (`P0-01`, `P4-21`):** Decide in **Slice 9**
   whether to enforce `website/` build + Playwright smoke via a **Slice 10**
   `verify:website` gate + **Slice 60** closure gate or by expanding
   [.github/workflows/ci.yml](../../../../.github/workflows/ci.yml)
   `CLOSED_JOBS` (with matching `workflow-policy.mjs` updates).
3. **Hard Slice 10 Exit Gate:** Execute `P4-01`–`P4-03` and `P4-09`–`P4-10`,
   verify `npm run lint`, `npm run lint:md`, `npm run check:docs`,
   `npm run audit:dependencies` (`P1-08`), and `npm run verify` green before
   starting Slice 20 or Slice 30.
