# Coral 0.2.18 Prework — Slice 5: Testing & Verification Adequacy

Status: **Analysis-only Audit** — authored on `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` against the `0.2.17` baseline (`f9e918ee`)
plus initial `0.2.18` commits (`53ed4260` `website/` `/` home bootstrap,
`baf64437` GTM strategy, `85146ca3` / `5b53671c` planning & terminology
cleanup). No repository product files or configs were modified.

## Executive Summary

| Methodology Question | Verdict | Concrete Evidence Summary |
| --- | --- | --- |
| **a. Do requirements have acceptance criteria?** | **Yes for `0.2.17` baseline; Draft-only for `0.2.18`** | Tier 1 (`UN-01`..`UN-12`) defines `VAC-*`, Tier 2 (`REQ-A1`..`REQ-H1`) defines `VerAC-*` and 5 Spec-as-AC tables, and Tier 3 (`ENG-01`..`ENG-06`) names gates. New `0.2.18` work uses temporary local IDs (`S20-*`..`S60-*`) in draft slice plans and lacks `UN`/`VAC` updates. |
| **b. Do acceptance criteria have automated tests?** | **Strong on `0.2.17` Tier 2; Partial/Unlinked overall** | Repo holds `430` workspace Vitest/unit files, `43` script test files, `52` Playwright specs, and `1` website spec. `0.2.17` Tier 2 core invariants are well tested, **but** no `REQ`/`VerAC -> test` traceability matrix exists, Tier 1 `VAC` has `0` recorded evidence files, and `0.2.18` slice ACs have missing or contradictory tests. |
| **c. Is testing adequate for overall GTM goals and critical paths?** | **No — GTM and all 7 critical paths have concrete gaps** | Core `0.2.17` rendering/language regression is solid, but `0.2.18` GTM launch readiness and all 7 critical paths fail adequacy due to untested `website/` sub-routes/a11y/CI, unverified `1280x800` + Step 1 layout/zoom, missing `?entry=mermaid-paste` & direct deep-link E2E, zero `MyIcons029.tsx`/store unit tests, untested `0.2.14`/`0.2.17` `sourceOwnedEdits028.ts` edition guard, and `8,030` B (`< 1%`) browser gzip headroom. |

---

## 1. Traceability Audit Across Artifacts

### 1.1 Requirements & Slice-Plan Inventory

- **Tier 1 ([user-needs.md](../../../requirements/user-needs.md)):** Defines
  `UN-01` through `UN-12` for Personas `P1`–`P5`, each paired with named
  `VAC-*` checks and a `Validation Evidence Record` template (`lines 319–332`).
  Core Rule 1 explicitly states that automated tests verify Tier 2 `VerAC`s,
  never Tier 1 `VAC`s, which require human task evidence with `Workaround
  budget: 0`.
- **Tier 2**
  ([system-requirements.md](../../../requirements/system-requirements.md)):
  Defines 20 requirements (`REQ-A1`..`REQ-A3`, `REQ-B1`..`REQ-B5`,
  `REQ-C1`..`REQ-C3`, `REQ-D1`..`REQ-D3`, `REQ-E1`..`REQ-E3`,
  `REQ-F1`..`REQ-F3`, `REQ-G1`..`REQ-G2`, `REQ-H1`), paired with `VerAC-*`
  criteria and 5 decomposed Spec-as-AC modules under `dev/requirements/specs/`:
  - [budgets-and-ceilings.md](../../../requirements/specs/budgets-and-ceilings.md)
  - [supported-diagram-types.md](../../../requirements/specs/supported-diagram-types.md)
  - [independent-symbol-caption.md](../../../requirements/specs/independent-symbol-caption.md)
  - [diagram-rendering-quality.md](../../../requirements/specs/diagram-rendering-quality.md)
  - [migration-conversion.md](../../../requirements/specs/migration-conversion.md)
- **Tier 3**
  ([engineering-constraints.md](../../../requirements/engineering-constraints.md)):
  Defines `ENG-01` through `ENG-06` (toolchain, artifact integrity, coverage &
  benchmark gates, platform honesty, security/license hygiene, HITL
  source-notation & IR gates) and legacy crosswalk
  ([crosswalk.md](../../../requirements/crosswalk.md)).
- **`0.2.18` Slice Plans (`dev/releases/0.2.18/`):**
  - [slice-20/plan.md](../slice-20/plan.md): `S20-UN-1..4`, `S20-VAC-1..2`,
    `S20-REQ-1..6`, `S20-AC-1..11` (Website V1 sub-routes & fork-ready build).
  - [slice-30/plan.md](../slice-30/plan.md): `S30-UN-1..3`, `S30-REQ-1..7`,
    `S30-AC-1..7` (Editor Step 1 pane sizes, chrome & initial `fitView`).
  - [slice-40/plan.md](../slice-40/plan.md): `S40-UN-1..3`, `S40-REQ-1..5`,
    `S40-AC-1.1..5.1` (`#3` deep-linked examples, recovery safety, cue,
    Mermaid-paste entry).
  - [slice-50/plan.md](../slice-50/plan.md): `S50-UN-1..2`, `S50-REQ-1..5`,
    `S50-AC-1..6` (`#7` curated `My Icons` starter packs).
  - [slice-60/plan.md](../slice-60/plan.md): `S60-UN-1..2`, `S60-REQ-1..4`,
    `S60-AC-1..4` (Integration, atomic `0.2.18` bump & exact-SHA closure).

### 1.2 Automated Verification & Test Inventory

Measured directly in `/mnt/data/worktrees/dev-0.2.18`:

| Surface | Observed Count | Enforced Threshold / Gate | Execution Owner |
| --- | :---: | --- | --- |
| `packages/language/test/` | 45 files | `all: true`; **no Vitest threshold** | `npm test` / `ci:unit` |
| `packages/render/test/` | 147 files | `all: true`; **no Vitest threshold** | `npm test` / `ci:unit` |
| `packages/browser/test/` | 22 files | `bundle.test.ts` `<= 816 KiB` gzip; **no coverage threshold** | `npm test` / `ci:unit` |
| `packages/viz/test/` | 52 files | `80/80/80/75` (stmts/lines/funcs/branches) | `test:coverage:gate` / `ci:unit` |
| `packages/mcp-server/test/` | 23 files | `80/80/80/75` (stmts/lines/funcs/branches) | `test:coverage:gate` / `ci:unit` |
| `packages/diagram-editor/test/` | 140 files | `80/80/80/75` overall + per-file on `useEditorController.ts` & `editorRevision.ts` | `test:coverage:gate` / `ci:unit` |
| `packages/tree-sitter-coral/test/` | 1 dir + parity | Corpus + `test:parity` (`136` cases) + packed consumer | `ci:native` |
| `scripts/*.test.mjs` | 43 files | `41` in [ci-suites.mjs](../../../../scripts/ci-suites.mjs); `2` (`gitleaks`, `online-delivery.integration`) outside | `verify` / `ci:source` / `ci:contracts` / `ci:delivery` |
| `e2e/*.spec.ts` | 52 files | `45` active in `test:e2e` (`4` smoke + `41` full); `6` perf + `1` on-device excluded | `test:e2e` / `test:e2e:performance` / `test:e2e:on-device` |
| `website/tests/` | 1 file | [home.spec.mjs](../../../../website/tests/home.spec.mjs) (`/` only; **not** in root `package.json`, `ci-local.mjs`, or `ci.yml`) | Manual `cd website && npm run test:smoke` |

### 1.3 Traceability Breakages Observed

1. **No automated `REQ`/`VerAC` traceability ledger:** Only
   `scripts/fixtures/capability-matrix.json` (checked by
   [capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs))
   mechanically binds public claims (`notations`, `packages`, `platforms`,
   `boundaries`) to exact test paths and `caseId`s. While `REQ-B1` / `ISC-1..8`
   ([sizing.test.ts](../../../../packages/render/test/sizing.test.ts)),
   `REQ-B5` / `DRQ-01..23`
   ([diagramQuality0211.test.ts](../../../../packages/render/test/diagramQuality0211.test.ts)),
   `REQ-D2` (`userSymbol*029`), and `REQ-F1`
   ([bundle.test.ts](../../../../packages/browser/test/bundle.test.ts))
   carry explicit tag citations, `REQ-A1`..`REQ-A3`, `REQ-C1`..`REQ-C3`,
   `REQ-D1`, `REQ-D3`, `REQ-E1`..`REQ-E3`, `REQ-F2`, `REQ-F3`, `REQ-G1`,
   `REQ-G2`, and `REQ-H1` rely on legacy `R-0xx` comments or informal test
   names with zero automated check preventing silent AC coverage loss.
2. **Existing tests directly contradict planned `0.2.18` Slice 30/40 behavior:**
   - [workspacePreferences.test.tsx](../../../../packages/diagram-editor/test/workspacePreferences.test.tsx)
     (`lines 40–49`) asserts `sourceWidthPercent: 34`, `bottomCollapsed: false`,
     and `8` keys;
     [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx)
     (`line 1880`) asserts `onToggleDiagnostics()` flips `false -> true`.
   - [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx)
     (`lines 627–675`) and
     [example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs)
     (`lines 32, 89, 116`) assert the `0.2.9` rule that deep links open
     `WelcomeDialog` even when `!hasRecoveryData`.
   - [example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs)
     (`lines 11–12`) and
     [example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs)
     (`line 22`) hardcode `12` catalog entries (and unique IDs), while
     [capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs)
     (`lines 76, 130`) hardcodes `10` notations (`slice-40/plan.md` proposes
     `15` entries / `13` notations).

---

## 2. Methodology Questions (Codebase Evidence)

### 2.a Do Requirements Have Acceptance Criteria?

**Yes for `0.2.17` baseline requirements; Draft-only and incomplete for
`0.2.18`.**

- Every Tier 1 need (`UN-01`..`UN-12`) carries named `VAC-*` criteria with pass
  bars and `Workaround budget: 0`
  ([user-needs.md](../../../requirements/user-needs.md)).
- Every Tier 2 requirement (`REQ-A1`..`REQ-H1`) carries `VerAC-*` criteria
  backed by 5 Spec-as-AC documents under `dev/requirements/specs/`.
- Every Tier 3 constraint (`ENG-01`..`ENG-06`) names concrete verification
  commands
  ([engineering-constraints.md](../../../requirements/engineering-constraints.md)).
- **Gaps for `0.2.18`:** Authoritative
  [dev/requirements.md](../../../requirements.md) and `dev/requirements/` do not
  yet contain `VAC`s or `VerAC`s for Website V1 (`website/`), Step 1
  canvas/chrome defaults, direct deep-link loading with dismissible cues,
  `?entry=mermaid-paste`, or curated `My Icons` starter packs. Those exist
  only as temporary unpromoted `S20-*`..`S60-*` IDs in
  [slice-20/plan.md](../slice-20/plan.md) through
  [slice-60/plan.md](../slice-60/plan.md).

### 2.b Do Acceptance Criteria Have Automated Tests?

**Tier 2 `0.2.17` core criteria are strongly tested, but Tier 1 `VAC`s,
cross-file traceability, and `0.2.18` delta criteria have significant gaps:**

1. **Tier 1 `VAC` evidence is absent:** A search across
   `dev/releases/0.2.17/` and `dev/releases/0.2.18/` finds zero filled-in
   `Validation Evidence Record` entries (`VAC-01.1`..`VAC-12.1`). Notably,
   [closure.md](../../0.2.17/closure.md) and
   [verification-summary.md](../../0.2.17/verification-summary.md) record
   comprehensive Tier 2/Tier 3 automated runs, not Tier 1 human session
   trials.
2. **Tier 2 coverage gates omit core packages:**
   [package.json](../../../../package.json) `test:coverage:gate` enforces
   `80/80/80/75` only on `@coral-viz/viz`, `@coral-viz/mcp-server`, and
   `@coral-viz/diagram-editor`
   ([vite.config.ts](../../../../packages/diagram-editor/vite.config.ts));
   `@coral-viz/language`, `@coral-viz/render`, and `@coral-viz/browser` define
   no `thresholds` in their Vitest configs.
3. **Several `0.2.18` ACs and existing `My Icons` code lack any automated
   tests:** See Section 2.c for per-path codebase proof.
4. **Script-level gaps outside `ci-local.mjs`:**
   [ci-local.mjs](../../../../scripts/ci-local.mjs) (`npm run verify`) skips
   `test:gitleaks`, `check:gitleaks`, `test:e2e`,
   `test:online-delivery:integration`, `test:performance`, and `website/`.
   While `.github/workflows/ci.yml` executes `test:gitleaks`, `test:e2e`, and
   `ci:delivery` on full-matrix runs, **nothing in CI runs `website/` or
   `test:performance`**.

### 2.c Is Testing Adequate for Overall GTM Goals and Known Critical Paths?

#### (1) Overall Product & Go-To-Market (GTM) Goals (`0.2.18` -> `0.2.20`)

Coral `0.2.18` clears the Group 1 GTM runway before `0.2.20` (`Show HN`)
and supports Wave 1 Innovators (`lobste.rs`, MCP registries) via Website V1,
canvas chrome/zoom overhaul, `#3` deep-linked sandboxes, and `#7` starter icon
packs ([plan.md](../plan.md) and
[06-handoff-website-0.2.18-and-wave1.md](../../../designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md)).
Current testing is **inadequate** for these GTM goals because:

- **Website-to-editor funnel is unverified end-to-end:** `website/` has only a
  home-page smoke script (`/`), no multi-route build/a11y/CDN tests, no CI
  integration, and no test validating CTA URLs against
  [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
  or active
  [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
  entries.
- **Controlled-hardware latency claims (`ENG-03`) are unmeasured in CI:**
  [performance-policy.mjs](../../../../scripts/performance-policy.mjs) skips
  sampling loops on GitHub runners (`NOT MEASURED`), and `test:performance`
  runs outside `verify` and `test:e2e`. Drag/zoom/icon-import budgets depend
  on manual controlled-host execution before Slice 60 release.
- **Pre-existing `lint:md` debt on GTM/website docs:** Running
  `./node_modules/.bin/markdownlint-cli2` fails today on
  [website/README.md](../../../../website/README.md) (`lines 3, 5` `MD013`) and
  `dev/designs/early-market-strategy/` (`03`, `04`, `06` `MD013`/`MD009`).
- **Deferred multi-browser / `<800px` editor risk:** `playwright.config.ts`
  tests Chromium (`Desktop Chrome`) only. Firefox/Safari/`<800px` editor gate
  `#8a` stays deferred to `0.2.20`, so `0.2.18` relies on
  [capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs) to
  keep browser support claims honest — yet `capability-truth.test.mjs` does
  **not** inspect `website/` HTML/JS copy.

#### (2) Known Critical Paths (Concrete Audit Findings)

1. **Website 5 Routes + Zero-CDN + A11y (`website/`, Slice 20):**
   - *Current gap:* Only [website/index.html](../../../../website/index.html)
     exists; `/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, and
     `/examples/` do not exist yet, and
     [website/vite.config.js](../../../../website/vite.config.js) registers
     only `main`. `website/index.html` (`lines 18–23`) loads fonts from
     `https://fonts.googleapis.com` and `https://fonts.gstatic.com`.
   - *Test gap:* [website/package.json](../../../../website/package.json) omits
     `@playwright/test` and `@axe-core/playwright` and lacks
     `website/package-lock.json`.
     [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs)
     only tests `/` at `1440x960`; its `startStaticServer` (`lines 25–44`)
     returns `404` for directories (`statSync(abs).isDirectory()`), lacks
     `.woff2`/`.coral` MIME types, does not assert `0` non-loopback network
     requests or `document.fonts.ready`, does not test `<800px` (`390x844`)
     responsive overflow, and runs zero `axe` WCAG 2.1 AA checks.
   - *CI gap:* [ci.yml](../../../../.github/workflows/ci.yml) and
     [ci-local.mjs](../../../../scripts/ci-local.mjs) never build or test
     `website/` even though
     [ci-path-tier.mjs](../../../../scripts/ci-path-tier.mjs) triggers
     full-matrix CI when `website/**` changes.
2. **Editor Layout / Chrome / Zoom at `800x600`, `1024x768`, `1280x800`,
   `1440x900` (Slice 30):**
   - *Code state:*
     [workspacePreferences.ts](../../../../packages/diagram-editor/src/workspacePreferences.ts)
     defaults to `sourceWidthPercent: 34`, `bottomCollapsed: false`, and an
     exact 8-key schema (`sourceCollapsed` absent; unknown/missing key count
     triggers reset).
     [AppHeader.tsx](../../../../packages/diagram-editor/src/components/AppHeader.tsx)
     (`line 105`) uses `48px` (`visual-system.css` `50px`).
     [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx)
     (`lines 196, 290`) sets `minSize={240}` non-collapsible Source and renders
     `.coral-document-summary` outside `#workspace-vertical`.
     [BottomPanel.tsx](../../../../packages/diagram-editor/src/BottomPanel.tsx)
     (`lines 398, 454`) counts only `diagnosticEntries` (omitting `parseErrors`)
     and expands on `onClick` only (missing `Enter`/`Space` `onKeyDown`).
     [CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx)
     (`lines 51, 886–887`) uses unconditional `fitView` with `{ padding: 0.2 }`,
     ignoring `fitViewOnLoad` (wired only in `PreferencesDialog.tsx:239`),
     `maxZoom: 1.0`, `controlSafeFitPadding` on load, and blank `100%` zoom.
   - *Test gap:*
     [acceptance028-visual-accessibility.spec.ts](../../../../e2e/acceptance028-visual-accessibility.spec.ts)
     tests `1440x900`, `1024x768`, and `800x600` (plus `2x` text scale at
     `1024x768`), **omitting `1280x800`**.
     [renderer028-fit.spec.ts](../../../../e2e/renderer028-fit.spec.ts) tests
     only manual `Fit diagram to view` at `1280x720` and `1024x640` (ignoring
     initial `fitView`, `maxZoom: 1.0`, blank `100%` zoom, and top-right `Style`
     overlay).
     [CanvasPane.test.tsx](../../../../packages/diagram-editor/test/components/CanvasPane.test.tsx)
     and
     [fitInsets.test.ts](../../../../packages/diagram-editor/test/fitInsets.test.ts)
     have zero `fitView` / `setViewport` / `FIT_VIEW_OPTIONS` assertions, and
     [editor.spec.ts](../../../../e2e/editor.spec.ts) (`line 691`) fixes a
     `12`-Tab reachability budget from `Document name` to `DSL editor` that must
     be re-verified once the `Source` toggle pill is added.
3. **Deep-Link Loading + `hasRecoveryData` Safety +
   `e2e/slice40-guidance.spec.ts` Canary (Slice 40):**
   - *Code state:*
     [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
     (`lines 1542–1551, 2164–2172`) parses only `example` + `catalog`, always
     opens `WelcomeDialog` (`setShowWelcome(true)`) even when
     `!hasRecoveryData`, and exposes no `DeepLinkCue`.
     [order-service.coral](../../../../packages/diagram-editor/src/example-sources/order-service.coral)
     currently lacks `pinned` anchors and the commented `dlq` `constraint`, and
     [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs)
     rejects `0.2.14`/`0.2.17` editions and `'anemone'` style.
   - *Test gap:*
     [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts)
     checks `Blank diagram`, loaded-source dock geometry, 10 `0.2.8` Welcome
     examples save/reopen, and `Help`/`About`, **not** `?example=...` deep
     links. Deep-link Chromium checks currently live only inside
     [example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs)
     (outside `npm run test:e2e`), and both it and
     [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx)
     assert the legacy `WelcomeDialog`-always-opens contract. No test verifies
     direct open keeping `replacementNeedsConfirmationRef === false` (zero dirty
     `coral-diagram-recovery` creation), `WELCOME_SEEN_KEY` invariance,
     non-focus-stealing `DeepLinkCue` dismissal, or `hasRecoveryData`
     conflict-dialog priority across `?example=` and `?entry=mermaid-paste`.
4. **Mermaid-Paste Entry (Slice 40 + `0.2.17` Transpiler):**
   - *Test gap:*
     [mermaidConvert.test.tsx](../../../../packages/diagram-editor/test/mermaidConvert.test.tsx)
     covers `handleConvertMermaidToCoral` (`useEditorController.ts:5017`)
     thoroughly in jsdom by opening `.mmd` files (`mermaidFileSource: true`) or
     updating DSL, while
     [acceptance028-foreign-source.spec.ts](../../../../e2e/acceptance028-foreign-source.spec.ts)
     and
     [acceptance028-malformed-mermaid.spec.ts](../../../../e2e/acceptance028-malformed-mermaid.spec.ts)
     only test keeping `.mmd` files in Mermaid format. **Zero Playwright E2E
     spec tests the Mermaid-paste entry flow** (`?entry=mermaid-paste`,
     switching radio/pasting headerless Mermaid, uncollapsing collapsed
     `EditorPane`, 1-click `Convert to Editable Coral`, loss-review
     confirmation, or 1-step Undo back to Mermaid in Chromium).
5. **`My Icons` Import/Save/Reopen + `sourceOwnedEdits028.ts` `0.2.14`/`0.2.17`
   Editions (Slice 50):**
   - *Critical code defect uncovered:*
     [sourceOwnedEdits028.ts](../../../../packages/diagram-editor/src/sourceOwnedEdits028.ts)
     (`line 721` `prepareLocalSymbol029`, `line 1157`
     `editSourceOwnedPortFields029`) calls `pinSourceOwnedEdition029(source)`
     unconditionally (`'0.2.9'`), which throws on `'0.2.14'` and `'0.2.17'`
     documents (`editionAdmitsUserSymbols029` already returns `true`). Search of
     `packages/diagram-editor/test/` confirms zero `sourceOwnedEdits028` tests
     cover `'0.2.14'` or `'0.2.17'` (`edition0214.test.ts` and
     `edition0217State.test.ts` live only in `packages/language/test/`).
   - *Severe unit-test blind spot:*
     [myIcons029.test.ts](../../../../packages/diagram-editor/test/myIcons029.test.ts)
     tests only `iconRecord029`, `readIconBundle029`, `writeIconBundle029`,
     `iconFromImport029`, and `importIcons029` cancellation. **Zero unit or
     component tests exist for
     [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx),
     [useMyIcons029.ts](../../../../packages/diagram-editor/src/useMyIcons029.ts),
     or `createMyIconStore029` in
     [myIcons029.ts](../../../../packages/diagram-editor/src/myIcons029.ts)** —
     leaving the `16 MiB` IndexedDB abort (`lines 68–70`), conflict
     confirmation (`line 60`), `100`-icon truncation (`line 98`), and pack
     import paths completely uncovered at unit level.
   - *E2E & script gaps:*
     [my-icons029.spec.ts](../../../../e2e/my-icons029.spec.ts) (25 lines) only
     tests reload persistence inside the same IndexedDB context — **no E2E test
     saves a `My Icons`-placed `.coral` file and reopens it in a clean browser
     context with empty storage plus SVG export** (`VAC-05.2`/`S50-AC-4`).
     [my-icons-import-performance029.spec.ts](../../../../e2e/my-icons-import-performance029.spec.ts)
     is excluded from `test:e2e` and skips unless `CORAL_ICON_SAMPLES_029` is
     set. [convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
     has zero automated tests.
6. **`<= 816 KiB` `@coral-viz/browser` Gzip Ceiling (`REQ-F1` / `ENG-03`):**
   - *Measured baseline:* On `packages/browser/dist/` in this worktree,
     `coral-browser.iife.js` gzip level 9 measures **`827,554` bytes (`808.16
     KiB`)** and `coral-browser.js` (ESM) measures **`827,534` bytes (`808.14
     KiB`)** against the `835,584`-byte (`816 KiB`) ceiling — leaving only
     **`8,030` bytes (`7.84 KiB`, `0.96%`)** of headroom.
   - *Test gap:*
     [bundle.test.ts](../../../../packages/browser/test/bundle.test.ts)
     enforces the gzip ceiling, zero `import(`/network/globals, and
     banner/notice parity, **but** no automated test asserts zero Slice 50
     starter-pack leakage into `@coral-viz/render/dist` or
     `@coral-viz/browser/dist`, nor checks Vite async chunk separation in
     `@coral-viz/diagram-editor/dist` (`assets/index-*.js` vs lazy pack JSON
     chunks). Also `ci-local.mjs` runs `build:public` without rebuilding
     `@coral-viz/diagram-editor`.

---

## 3. Concrete Test-Gap Proposals (`P5-01`–`P5-12`, Slices `10`–`60`)

| ID | Slice | Target Surface / File(s) | Concrete Gap Addressed & Pass Criteria | Effort | Risk | Recommended Disposition |
| --- | :---: | --- | --- | :---: | :---: | --- |
| `P5-01` | 10 | `website/README.md`, `dev/designs/early-market-strategy/*.md`, CI Playwright runner | Clear existing `lint:md` (`MD013`/`MD009`) debt so `npm run lint:md` is `0` errors repo-wide; verify headless Chromium / Playwright availability as a hard Slice 20/30 entry gate. | S | Low | Accept (Slice 10) |
| `P5-02` | 10 | `scripts/requirements-traceability.test.mjs` (new) or `scripts/capability-truth.test.mjs`, `dev/requirements/` | Reconcile `S20..S60` IDs in Slice 9/10; add automated traceability test checking every active `REQ-*`/`VerAC-*` maps to live test files (preventing silent test/AC drift). | S | Low | Accept (Slice 10) |
| `P5-03` | 20 | `website/package.json`, `website/package-lock.json`, `website/tests/home.spec.mjs` | Declare `@playwright/test` + `@axe-core/playwright`; upgrade static server (`/route/`, `301` `/route` -> `/route/`, `font/woff2`, `.coral`); assert `0` non-loopback requests, `0` CDN refs in `dist/`, `document.fonts.ready`, all 5 routes interactive, `<800px` (`390x844`) & `1440x960` `0` overflow, and `0` WCAG 2.1 AA axe violations. | M | Medium | Accept (Slice 20) |
| `P5-04` | 20 | `website/` fork smoke + `scripts/capability-truth.test.mjs` | Assert `0` `../../packages` or `../../dev` imports in `website/`, banned comparison/terminology phrasing checks, active `catalog.json` deep-link parity, and clean `npm ci && npm run build && npm run test:smoke` in an isolated temp copy (`git subtree split` check). | S | Low | Accept (Slice 20) |
| `P5-05` | 30 | `packages/diagram-editor/test/{workspacePreferences,useEditorController,BottomPanel,App,fitInsets}.test.*`, `AppHeader.test.tsx`, `CanvasPane.test.tsx` | Test `sourceWidthPercent: 26`, `bottomCollapsed: true`, `8 -> 9`-key `sourceCollapsed` migration, `Ctrl/Cmd+B` + `Welcome -> Blank` expand, drag-collapse guard against `sourceWidthPercent: 0`, `BottomPanel` `parseErrors` badge + `Enter`/`Space` expand, `FIT_VIEW_OPTIONS` (`padding: 0.08, maxZoom: 1.0`), `fitViewOnLoad`, `Style` overlay padding, blank `100%` reset, and mocked `useReactFlow` fallback. | M | Medium | Accept (Slice 30) |
| `P5-06` | 30 | `e2e/slice30-layout-overhaul.spec.ts` (new), `e2e/acceptance028-visual-accessibility.spec.ts`, `e2e/editor.spec.ts` | Verify `44px` header, `30px` collapsed `BottomPanel` + `.coral-document-summary` inside strip, `26%` (`minSize: 220`) collapsible Source, `<= 100%` initial `fitView`, `100%` blank zoom, uncapped `Zoom in`, and overlay clearance across **`800x600`, `1024x768`, `1280x800`, and `1440x900`** (light/dark), plus `<= 12`-Tab reachability and `2x` text scale. | M | Medium | Accept (Slice 30) |
| `P5-07` | 40 | `packages/diagram-editor/test/{deepLink.test.ts,components/DeepLinkCue.test.tsx,useEditorController.test.tsx,GuidanceDialogs.test.tsx,exampleCatalog.test.ts,exampleSources028.test.ts}` | Test strict URL allowlist (`?example=...&catalog=...`, `?entry=mermaid-paste&sample=...`), raw-DSL/retired-ID refusal, `!hasRecoveryData` direct open (`WelcomeDialog` off, `replacementNeedsConfirmationRef === false`, `WELCOME_SEEN_KEY` untouched), `hasRecoveryData` conflict priority (byte-identical `coral-diagram-recovery`), `order-service.coral` pinned anchors + commented `dlq` `constraint`, `0.2.14`/`0.2.17` + `anemone` catalog admission, and non-focus-stealing `DeepLinkCue`. | M | Medium | Accept (Slice 40) |
| `P5-08` | 40 | `e2e/slice40-deep-links.spec.ts` (new), `e2e/slice40-guidance.spec.ts`, `scripts/example-catalog-browser.mjs` | Keep `e2e/slice40-guidance.spec.ts` canary green untouched; reconcile `example-catalog-browser.mjs` while keeping invalid/cancel strict; add `e2e/slice40-deep-links.spec.ts` in `test:e2e` covering direct `?example=order-service&catalog=1.0.0` + `dlq` `Reflow`, `?entry=mermaid-paste` (incl. collapsed Source uncollapse + 1-click `Convert to Editable Coral` + loss review + 1-step Undo, `0` network/LLM calls), `hasRecoveryData` safety, keyboard `DeepLinkCue` dismiss, and `website/` -> local editor origin handoff using canonical `VITE_CORAL_EDITOR_ORIGIN` (`slice-04:127-135`). | M | Medium | Accept (Slice 40) |
| `P5-09` | 50 | `scripts/starter-icon-packs.test.mjs`, `packages/diagram-editor/test/{sourceOwnedSymbols029.test.ts,sourceOwnedSymbolEdits029.test.ts,myIcons029.test.ts,starterPacks.test.ts,components/MyIcons029.test.tsx}` | Test pack ingestion (SVGO + `prepareSvgIconImport029` + `admitSvgArtwork029` + `checkSvgIconBounds029` `<= 1%`), fix + test `sourceOwnedEdits028.ts` (`prepareLocalSymbol029` & `editSourceOwnedPortFields029`) on `'0.2.14'` & `'0.2.17'` documents, test `createMyIconStore029` `16 MiB` quota error + `useMyIcons029` propagation, test `starterPacks` lazy load/idempotency/conflict planning/palette search, and add full `MyIcons029.tsx` component tests (`> 100` filter, abort-on-close, conflict confirm). | M | High | Accept (Slice 50) |
| `P5-10` | 50 | `e2e/my-icons-starter-packs029.spec.ts` (new), `packages/diagram-editor/test/starterPackIsolation.test.ts` (new) | E2E: verify `0` pack chunks on startup, lazy chunk load on **Import pack**, idempotent re-import, placement + 1-step Undo, reload persistence, `.coral` save + **reopen in clean context with empty IndexedDB/`localStorage`** + matching SVG export, and `@diagram infrastructure` (`0.2.14`) placement. Isolation test: verify `0` starter-pack bytes in `render/dist` and `browser/dist` (`<= 816 KiB` gzip-9), and lazy chunks excluded from `diagram-editor/dist/assets/index-*.js`. | M | Medium | Accept (Slice 50) |
| `P5-11` | 60 | `package.json` (`verify:website`), `scripts/`, `scripts/online-delivery.integration.test.mjs`, `scripts/consumer-smoke.mjs`, `scripts/release-version.test.mjs` | Reconcile with `P7-04`: run `website/` standalone `build` + `test:smoke` via root `verify:website` as a mandatory Slice 60 pre-candidate gate while preserving `.github/workflows/ci.yml`'s `CLOSED_JOBS` 15-job constraint in `dev/release-policy.json` (using canonical `VITE_CORAL_EDITOR_ORIGIN` per `slice-04:127-135`); verify `website/scripts/generate-diagrams.mjs` in sandbox against packed `0.2.18` tarballs; bump `release-version`/`consumer-smoke` to `0.2.18` while verifying immutable `0.2.8`–`0.2.17` digests and `website/` colophon/capability truth; record exact `browser` gzip delta vs `835,584` B. | S | Medium | Accept (Slice 60) |
| `P5-12` | 60 | `dev/releases/0.2.18/verification-summary.md`, `dev/releases/0.2.18/closure.md`, `test:performance` | Record executed Tier 1 `VAC` human validation evidence (`VAC-01.1`, `VAC-01.2`, `VAC-05.2`, `VAC-06.1`, `VAC-07.1`, plus Slice 20–50 journeys) with explicit `Workarounds Required: 0`; execute `npm run test:performance` (incl. `slice028-scene-performance` & `my-icons-import-performance029`) on exclusive reference hardware or document an explicit owner-approved `NOT MEASURED` waiver. | S | Medium | Accept (Slice 60) |

---

## 4. Verification Status of This Prework Artifact

- Checked scope: **Analysis-only** (`git status --short` shows only this new
  file under `dev/releases/0.2.18/prework/`; zero source/config/test files
  modified, zero commits created).
- Verified with `./node_modules/.bin/markdownlint-cli2 --no-globs
  dev/releases/0.2.18/prework/slice-05-testing-adequacy.md` and
  `node scripts/check-markdown-links.mjs` after writing.
