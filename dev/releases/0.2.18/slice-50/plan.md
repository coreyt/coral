# Coral 0.2.18 — Slice 50 Plan: Curated Starter Icon Packs in `My Icons` (`#7`)

Status: **Reconciled Slice Plan (Pending Max-Tier Review Gate)** — reconciled
on `dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` against post-Slice-10/20/30
`HEAD` (`c7aa34dc`). Slice 10 (`63f558d6`), Slice 20 (`8a6088d5`), and Slice 30
(`c7aa34dc`) are complete; do not execute product edits until after the Section
3.1 **Max-tier** plan/design review gate.

## 1. Header & Context

Slice 50 delivers GTM item **`#7` (Curated Starter Icon Packs in `My Icons`)**
from [04-top-10-missing-features-early-market.md](../../../designs/early-market-strategy/04-top-10-missing-features-early-market.md)
and the [0.2.18 Release Plan](../plan.md):

- **Product goal:** Let cloud, Kubernetes, and platform engineers import
  ready-to-use, permissively licensed starter icon packs into **More -> My
  Icons** in one click, place self-contained `@symbol` definitions into `.coral`
  documents, and keep those icons across browser reloads and cross-host file
  reopens.
- **0.2.20 Stencil Dock runway:** Starter icons imported into `My Icons` carry
  structured `tags`, `name`, `size`, `outline`, `tint`, `source`, and `license`
  fields compatible with `userSymbolPaletteEntry029` and
  `searchSymbolPaletteEntries029` in
  [authoringModel.ts](../../../../packages/diagram-editor/src/authoringModel.ts),
  so `0.2.20`'s notation-scoped drag-and-drop stencil dock
  ([editor-stencil-palette-and-layout.md](../../../designs/editor-stencil-palette-and-layout.md),
  Step 2) can render and search them immediately without migrating browser
  storage.
- **Strict payload isolation:** Starter packs live exclusively in
  `@coral-viz/diagram-editor` and load via lazy dynamic `import()`. Zero bytes
  are added to `@coral-viz/render` core, `@coral-viz/language`, or
  `@coral-viz/browser`, preserving `@coral-viz/browser`'s `900 KiB`
  (`921,600`-byte) gzip-9 IIFE ceiling (`818.2 KiB` measured post-Slice-10 with
  `elkjs@0.12.1`) in
  [bundle.test.ts](../../../../packages/browser/test/bundle.test.ts) and
  [budgets-and-ceilings.md](../../../requirements/specs/budgets-and-ceilings.md).
- **Dependencies:** Depends on Slice 10's green baseline (`63f558d6`) and
  Slice 30's editor chrome/layout baseline (`c7aa34dc`); Slice 20 (`8a6088d5`)
  is complete, and Slice 40 has not yet started on `HEAD` (`c7aa34dc`), leaving
  Slice 50 independent and parallel-ready.

### Post-Slice-10/20/30 Reconciliation

Changes landed between the initial draft (`2171306c`) and post-Slice-10/20/30
`HEAD` (`c7aa34dc`, per [slice-10.md](../status/slice-10.md),
[slice-20.md](../status/slice-20.md), [slice-30.md](../status/slice-30.md), and
[slice-09-synthesis.md](../prework/slice-09-synthesis.md)):

- **Slice 10 (`63f558d6` — Baseline, Ceilings & Traceability):**
  - The owner-approved `2026-12-03` exemption for `elkjs@0.12.1` raised
    `@coral-viz/browser`'s prior `0.2.17` gzip-9 IIFE ceiling to **`900 KiB`**
    (`921,600` bytes; `818.2 KiB` measured) in
    [bundle.test.ts](../../../../packages/browser/test/bundle.test.ts),
    [budgets-and-ceilings.md](../../../requirements/specs/budgets-and-ceilings.md),
    and [system-requirements.md](../../../requirements/system-requirements.md).
    Slice 50 adds **`0` bytes** to `@coral-viz/browser` and `@coral-viz/render`
    core. *(Note: [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) lines 74 and
    319 still carry the pre-exemption ceiling figure; Slice 50 treats `900 KiB`
    as authoritative and reconciles `dev/ARCHITECTURE.md` during Phase 4.)*
  - [requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs)
    (`REQ_VERIFICATION_LEDGER`), updated
    [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`0.2.9 -> 0.2.17`, wrapped
    `<= 80` cols), and [capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json)
    (`my-icons` under `boundaries`) are now live.
  - [THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md)
    now records `radix-ui 1.8.1`, `react-resizable-panels 4.24.1`, and
    `libavoided-js 0.1.3` (`lines 1-38`).
- **Slice 20 (`8a6088d5` — Standalone Website V1):**
  - Shipped the decoupled 5-route Vite 8 MPA under `website/` with self-hosted
    Fontsource WOFF2 assets and `website/public/licenses/`;
    [online-delivery.mjs](../../../../scripts/online-delivery.mjs) excludes
    `'website'` via `forbiddenRoots`. Slice 50 edits zero `website/` files and
    adds deployed license notices solely under `site/licenses/` via
    `online-delivery.mjs`.
- **Slice 30 (`c7aa34dc` — Editor Chrome, Panes & Default Zoom):**
  - `@coral-viz/diagram-editor` runs on `react-resizable-panels@4.24.1`,
    `@xyflow/react@12.12.0`, `radix-ui@1.8.1`, `vite@8.3.6`, and `vitest@5.1.0`
    (`139/139` test files, `2,308` tests, `86.84%` Stmts), introduces
    [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
    tokens and `.coral-button*` / `.coral-dialog*` / `.coral-notice*` styling,
    and promoted `REQ-WS1` across `dev/requirements/` and
    `REQ_VERIFICATION_LEDGER`.
- **Pragmatic Check on `svgo`, `@resvg/resvg-wasm` & Offline Icon Sourcing:**
  - Root [package.json](../../../../package.json) does **not** declare `svgo`;
    instead, [packages/render/package.json](../../../../packages/render/package.json)
    declares `"svgo": "4.1.0"` (already invoked internally by
    `prepareSvgIconImport029` in
    [svgIconImport029.ts](../../../../packages/render/src/artwork/svgIconImport029.ts)),
    and [packages/diagram-editor/package.json](../../../../packages/diagram-editor/package.json)
    declares `@resvg/resvg-wasm@2.6.2` (already exercised in Node by
    [check-icons.mjs](../../../../scripts/check-icons.mjs)). Slice 50 adds
    **zero new npm dependencies** and does not import `svgo` directly from root
    scripts.
  - To guarantee **100% deterministic, offline-runnable builds (`ENG-02`)**
    with zero network fetches, zero flaky upstream scraping, and zero vendor
    trademark conflicts, Slice 50 ships **clean, self-contained, permissive
    `Apache-2.0` / `CC0-1.0` SVG primitives authored/vendored offline in-repo**
    under `packages/diagram-editor/third_party/starter-icons/`, validated
    strictly through `prepareSvgIconImport029` + `admitSvgArtwork029` +
    `checkSvgIconBounds029` + `iconRecord029` + `readIconBundle029`.
- **Additional Code & Test Facts Verified on `HEAD`:**
  - [GuidanceDialogs.tsx](../../../../packages/diagram-editor/src/GuidanceDialogs.tsx)
    resides directly under `src/`, and **both**
    [guidanceContent.test.ts](../../../../packages/diagram-editor/test/guidanceContent.test.ts)
    and
    [GuidanceDialogs.test.tsx](../../../../packages/diagram-editor/test/GuidanceDialogs.test.tsx)
    assert exact `aboutLicences(...)` table contents.
  - [my-icons-import-performance029.spec.ts](../../../../e2e/my-icons-import-performance029.spec.ts)
    reads `<img alt="<name>, 24 pixels, light" src="data:image/svg+xml,...">`
    from [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx),
    so `MyIcons029.tsx` must retain `<img>` previews (applying dark-contrast
    stroke preview only on the dark swatch when `tint === 'stroke'`).
  - [capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs)
    enforces `"vendor-specific"` and capability-matrix evidence bindings, and
    [ci-suites.mjs](../../../../scripts/ci-suites.mjs) registers root
    `node --test` suites (`scripts/*.test.mjs`).

---

## 2. Slice Prep

### 2.1 Goals of Slice 50

1. Ship **three curated, permissively licensed (`Apache-2.0` / `CC0-1.0`)
   starter icon packs** (Kubernetes & Cloud Native concepts, vendor-neutral
   generic cloud topology, and platform/DevOps primitives) authored/vendored
   **offline in-repo** and built deterministically with zero network fetches or
   new npm dependencies.
2. Provide **1-click pack import** inside
   [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
   with idempotent re-import, conflict protection for user-edited icons, and
   clear IndexedDB quota feedback.
3. Enforce **zero payload leakage** into `@coral-viz/render` core,
   `@coral-viz/browser` (`<= 900 KiB` gzip, `0` bytes added), and
   `@coral-viz/diagram-editor`'s initial startup bundle via Vite dynamic
   `import()` chunk splitting.
4. Guarantee **self-contained `.coral` portability** across edition `0.2.8`
   (pinned to `0.2.9`), `0.2.9`, `0.2.14` (including `@diagram infrastructure`
   and expanded `@diagram architecture`), and `0.2.17` (`@diagram uml-state`)
   documents, surviving browser reload, `.coral` save/reopen in a clean
   profile, and SVG export.
5. Retain complete **license and trademark hygiene** on each `@symbol`, in the
   `My Icons` dialog, in
   [THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md),
   in [AboutDialog](../../../../packages/diagram-editor/src/GuidanceDialogs.tsx),
   and in the deployed `licenses/` directory built by
   [online-delivery.mjs](../../../../scripts/online-delivery.mjs).

### 2.2 Proposed Local User Needs, Requirements & Acceptance Criteria

All identifiers below are **local temporary IDs (`S50-UN-*`, `S50-REQ-*`,
`S50-AC-*`)** scoped to Slice 50 and mapped to Slice 9 (`D10`:
`P3-18`–`P3-21`) promotions into
[user-needs.md](../../../requirements/user-needs.md) (`UN-05` `VAC-05.3`),
[system-requirements.md](../../../requirements/system-requirements.md)
(`REQ-D2`, `REQ-F1`),
[engineering-constraints.md](../../../requirements/engineering-constraints.md)
(`ENG-02`, `ENG-05`),
[budgets-and-ceilings.md](../../../requirements/specs/budgets-and-ceilings.md),
[dev/ARCHITECTURE.md](../../../ARCHITECTURE.md),
[requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs),
and [capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json)
in Phase 4.

#### Temporary User Needs

- **`S50-UN-1` (Cloud / Platform Diagram Author — Persona P1, Primary):** An
  architect or platform engineer opening Coral to diagram Kubernetes, generic
  cloud, or platform topologies needs to populate `My Icons` with a curated
  starter set in one action instead of hunting, sanitizing, and importing
  individual SVGs. *(Extends `UN-05`.)*
- **`S50-UN-2` (OSS Evaluator & Portable File Author — Persona P1, Primary):**
  An evaluator using starter icons needs confidence that licenses/trademark
  rules are respected, starter icons add no runtime bloat when unused, and
  saved `.coral` diagrams open identically on another machine with empty
  browser storage. *(Extends `UN-05`, `UN-08`.)*

#### Temporary Requirements

- **`S50-REQ-1` (Build-Time Curated Pack Pipeline & Strict SVG Admission):**
  Every starter pack asset MUST build deterministically **offline in-repo**
  from `packages/diagram-editor/third_party/starter-icons/` inputs using
  `convert-cloud-icons.mjs` + `prepareSvgIconImport029` (using
  `@coral-viz/render`'s existing `svgo@4.1.0`), `admitSvgArtwork029`,
  `checkSvgIconBounds029` (`@resvg/resvg-wasm`), and `iconRecord029`; carry
  valid `id`, `symbolId` (`local.<id>`), `name`, `tags`, `size`, `label`,
  `outline`, `tint`, `source`, and `license` metadata; and round-trip through
  `writeIconBundle029` / `readIconBundle029` (`coral.my-icons` v1) with zero
  network fetches and zero new npm dependencies. *(Traces to `S50-UN-1`,
  `S50-UN-2`, `REQ-D2`.)*
- **`S50-REQ-2` (Lazy Editor-Only Chunking & Core/Browser Isolation):** Starter
  pack artwork and definitions MUST reside solely in `@coral-viz/diagram-editor`
  and load only on demand via dynamic `import()` when the user views or imports
  a pack. `@coral-viz/render` core, `@coral-viz/language`, and
  `@coral-viz/browser` MUST receive `0` bytes of starter pack data, and
  `@coral-viz/browser` MUST remain within its `<= 900 KiB` gzip-9 ceiling
  (`0` bytes added). *(Traces to `S50-UN-2`, `REQ-F1`.)*
- **`S50-REQ-3` (One-Click Import, Idempotency & Bounded Storage UX):** The `My
  Icons` dialog MUST present each curated pack with title, icon count, summary,
  and license/attribution notice plus a 1-click import control. Importing an
  already-stored unmodified icon (`digest` match) MUST skip silently without
  duplication or overwrite prompts; conflicting IDs with differing digests MUST
  prompt cleanly before overwriting; exceeding the `16 MiB` IndexedDB store cap
  (`createMyIconStore029`) MUST surface an actionable status error rather than
  an opaque transaction abort. *(Traces to `S50-UN-1`, `REQ-D2`.)*
- **`S50-REQ-4` (Multi-Edition Placement & Portable Round-Trip):** Placing a
  starter icon into a diagram MUST embed its self-contained `@symbol`
  definition in one Undo step across edition `0.2.8` (pinned to `0.2.9`),
  `0.2.9`, `0.2.14` (including `@diagram infrastructure` and `@diagram
  architecture`), and `0.2.17` (`@diagram uml-state`) documents without throwing
  edition-downgrade errors. Saved `.coral` files MUST open and export identical
  SVG in a clean browser profile with empty IndexedDB and zero network fetches.
  *(Traces to `S50-UN-1`, `S50-UN-2`, `REQ-A2`, `REQ-C1`, `REQ-D2`.)*
- **`S50-REQ-5` (License & Trademark Attribution Hygiene):** Permissive
  licenses (`Apache-2.0` / `CC0-1.0`, and `ISC` / `MIT` / `CC-BY-4.0` if
  applicable) and vendor-neutral trademark boundaries MUST be preserved on each
  `@symbol` (`source`, `license`), inside the `My Icons` starter pack cards, in
  `THIRD_PARTY_NOTICES.md`, in the `AboutDialog` license table
  (`aboutLicences`), and in deployed `licenses/` files. Proprietary vendor
  cloud brand sets or restricted third-party marks MUST NOT be bundled.
  *(Traces to `S50-UN-2`, `ENG-05`.)*

#### Temporary Acceptance Criteria

- **`S50-AC-1` (Pack Integrity & SVG Admission):** Automated tests validate
  every generated starter pack icon against `admitSvgArtwork029`,
  `prepareSvgIconImport029`, `checkSvgIconBounds029` (`<= 1%` overhang),
  `iconRecord029`, `readIconBundle029`, and `<= 256` entries / `<= 4 MiB`
  artwork / `<= 5 MiB` JSON per pack.
- **`S50-AC-2` (Zero Core/Browser & Startup Bundle Bloat):** After building all
  packages, `packages/browser/test/bundle.test.ts` passes (`<= 900 KiB` gzip,
  `0` bytes added), `starterPackIsolation.test.ts` proves source import
  isolation and `packages/render/dist` + `packages/browser/dist` contain `0`
  starter pack definitions, and `verifyEditorBuild` in `online-delivery.mjs`
  plus `e2e/my-icons-starter-packs029.spec.ts` prove Vite emits separate async
  starter-pack chunks excluded from the entry `assets/index-*.js` chunk.
- **`S50-AC-3` (1-Click Import, Idempotency & Conflict Flow):** Component and
  E2E tests prove a user opens **More -> My Icons**, clicks **Import pack**,
  sees all pack icons stored and searchable by `tags`/`name`, re-imports with
  `0` duplicate errors or prompts, and receives a clear conflict confirmation
  when a stored icon was modified locally.
- **`S50-AC-4` (Edition-Safe Placement & Clean-Profile Portability):** Unit and
  Playwright tests place starter icons in `0.2.8` (auto-pinned `0.2.9`),
  `0.2.14` (`@diagram infrastructure`), and `0.2.17` (`@diagram uml-state`)
  documents, verify 1-step `Ctrl/Cmd+Z` Undo, reload the browser to confirm
  IndexedDB persistence, save `.coral`, open it in a fresh browser context with
  empty storage, and confirm matching canvas nodes and SVG export.
- **`S50-AC-5` (0.2.20 Stencil Search Compatibility):** Passing stored starter
  pack icons into `getSourceSymbolPaletteEntries029` and
  `searchSymbolPaletteEntries029` returns resolved `library` entries searchable
  by domain and category `tags` across light and dark themes.
- **`S50-AC-6` (License, Notice & Offline Build Verification):** Offline
  workspace build and `--check` pack verification succeed with zero network
  requests and zero added npm dependencies; notice tests and
  `online-delivery.mjs` verify all starter pack notices appear in
  `THIRD_PARTY_NOTICES.md`, `AboutDialog`, `MyIcons029`, and `licenses/`.

### 2.3 Architecture Read & Fit Check

Reading [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) and the implementation
files surfaced six concrete architectural constraints and existing gaps:

1. **Existing `My Icons` pipeline (`myIcons029.ts`, `MyIcons029.tsx`,
   `useMyIcons029.ts`):**
   - [myIcons029.ts](../../../../packages/diagram-editor/src/myIcons029.ts)
     already defines the `coral.my-icons` v1 JSON schema (`format`,
     `version: 1`, `icons: MyIcon029[]`) with digest verification via
     `documentSymbolDefinition029(normalized).digest`, caps of
     `ICON_BUNDLE_BYTES_029 = 5_242_880` (`5 MiB`), `256` entries, `4_194_304`
     (`4 MiB`) artwork UTF-8 bytes per bundle, and `16_777_216` (`16 MiB`)
     IndexedDB store (`coral.my-icons.v1`).
   - *Gap found:* `createMyIconStore029.put` (`myIcons029.ts:68-73`) calls
     `txAbort()` on `> 16 MiB` without preserving a typed `abortReason`, so
     `tx.onabort` (`tx.error ?? new Error('My Icons write failed.')`) masks the
     quota error, and
     [useMyIcons029.ts](../../../../packages/diagram-editor/src/useMyIcons029.ts)
     catches all errors into a generic string, while `MyIcons029.tsx:87` renders
     `{message || library.storageError}`, hiding `library.storageError` whenever
     `message` is non-empty. Also, `MyIcons029.tsx:95-98` truncates
     `visible.slice(0, 100)` (requiring pack/search filtering above `100` icons
     while keeping list `<button>` children strictly `<img alt="" ...
     />{icon.definition.name}` so `getByRole('button', { name, exact: true })`
     selectors never break), and `MyIcons029.tsx:104` renders `<img alt="<name>,
     <size> pixels, <dark|light>" src="data:image/svg+xml,...">` directly
     (referenced by
     [my-icons-import-performance029.spec.ts](../../../../e2e/my-icons-import-performance029.spec.ts)
     line 50), so dark-mode legibility for `tint: 'stroke'` icons must rewrite
     concrete `stroke="#..."` attributes to `#edf1f4` strictly on dark preview
     `<img>` elements (`dark === true` and `themeName === 'dark'` list
     thumbnails) while leaving canonical `light` previews and stored artwork
     untouched.
2. **SVG admission vs. interactive import normalization
   (`svgArtworkAdmission029.ts`, `svgIconImport029.ts`):**
   - [svgArtworkAdmission029.ts](../../../../packages/render/src/artwork/svgArtworkAdmission029.ts)
     enforces `coral.svg-artwork` v1: XML subset parser, element allowlist
     (`svg`, `g`, `defs`, `linearGradient`, `radialGradient`, `stop`, `clipPath`,
     `title`, `desc`, plus 7 shape primitives), no `<style>` blocks, no CSS
     `class`, no `<use>`, no `<text>`/`<image>`/`<foreignObject>`/`<filter>`/
     `<mask>`, no external URLs, and resolved `currentColor` (`color` must exist
     in-tree).
   - [svgIconImport029.ts](../../../../packages/render/src/artwork/svgIconImport029.ts)
     (`prepareSvgIconImport029`) is stricter still: `131,072` bytes (`128 KiB`),
     `<= 100` rendered shapes, `<= 3,000` geometry ops, depth `<= 8`, expands
     internal `<use>`, rejects `<clipPath>` / `clip-path`, runs
     `optimize` from `'svgo/browser'` (`svgo@4.1.0` declared in
     [packages/render/package.json](../../../../packages/render/package.json)),
     and pairs with `checkSvgIconBounds029` (`<= 1%` frame overhang in
     `@resvg/resvg-wasm`). Because `MyIcons029.tsx:41` re-runs `importIcons029`
     when users re-import exported `.json` bundles, every curated starter icon
     MUST pass **both** `admitSvgArtwork029` and `prepareSvgIconImport029` +
     `checkSvgIconBounds029` at build time.
3. **Critical edition-pinning bug for `0.2.14` / `0.2.17` documents:**
   - [header028.ts](../../../../packages/language/src/parser/header028.ts)
     defines `editionAdmitsUserSymbols029(version)` as `patch >= 9`, which
     admits `@symbol` in `0.2.9`, `0.2.14`, and `0.2.17`. However,
     `pinHeaderEdition029` defaults `version = '0.2.9'` and throws
     `Coral 0.2.14 cannot be pinned to the older 0.2.9.` whenever
     `editionAdmitsUserSymbols029(effectiveCoralVersion)` is already true.
   - Because `prepareLocalSymbol029` in
     [sourceOwnedEdits028.ts](../../../../packages/diagram-editor/src/sourceOwnedEdits028.ts)
     (line 721) and `editSourceOwnedPortFields029` (line 1157) call
     `pinSourceOwnedEdition029(source)` unconditionally, placing **any**
     `My Icons` symbol into a `@diagram infrastructure` (`0.2.14`),
     `@diagram erd` (`0.2.14`), `0.2.14` `@diagram architecture`, or `@diagram
     uml-state` (`0.2.17`) document currently fails. Guarding those calls with
     `!editionAdmitsUserSymbols029(...)` inside `sourceOwnedEdits028.ts` fixes
     placement across all modern editions without modifying
     `@coral-viz/language` or `pinHeaderEdition029` APIs.
   - *Additional `0.2.17` `uml-state` node-word gap:* In
     [packages/render/src/notations/index.ts](../../../../packages/render/src/notations/index.ts)
     (line 167), `approvedNotationTypeWords028('uml-state')` returns `[]`
     because `uml-state` words live in `approvedNotationTypeWords0217`, causing
     `useEditorController.ts:7371` (`sourceNodeWords028`) to fall back to
     `'service'` on `@diagram uml-state` (`0.2.17`). Extracting pure
     `defaultMyIconPlacementType029(notation, words)` (returning `'state'`
     whenever `notation === 'uml-state'`, otherwise `words.find((word) => word
     !== 'group') ?? 'service'`) keeps `0.2.17` placement valid without adding
     branching to `useEditorController.ts`, covered directly in
     `useEditorController.test.tsx`.
4. **Conversion script (`scripts/convert-cloud-icons.mjs`) & `svgo` packaging:**
   - [convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
     currently emits `.coral` text snippets only, uses a regex `<style>` class
     extractor, leaves `currentColor` unresolved, emits no
     `source`/`license`/`outline`/`tint` fields, and skips
     `prepareSvgIconImport029` / `checkSvgIconBounds029` / `coral.my-icons` JSON
     output.
   - Root `package.json` does **not** list `svgo`; `svgo@4.1.0` lives in
     `packages/render/package.json` (`prepareSvgIconImport029`) and
     `@resvg/resvg-wasm@2.6.2` lives in `packages/diagram-editor/package.json`
     (used in Node by `scripts/check-icons.mjs`). Importing
     `prepareSvgIconImport029` and `checkSvgIconBounds029` from
     `packages/render/dist/artwork/svgIconImport029.js` plus `@resvg/resvg-wasm`
     keeps `scripts/` 100% dependency-clean with zero `package.json` additions.
5. **Controller complexity & test coverage gates:**
   - [vite.config.ts](../../../../packages/diagram-editor/vite.config.ts)
     enforces `80%` statements/lines/functions and `75%` branches across
     `src/**` (`all: true`) and per-file on `useEditorController.ts` (`7,954`
     lines post-Slice-30). Starter-pack metadata, lazy loaders, import-merge
     planning, and UI state should live in clean, small modules
     (`starterPacks/`, `MyIcons029.tsx`, pure placement helper) rather than
     adding branches to `useEditorController.ts`.
6. **About-license & capability-truth test couplings:**
   - Both
     [guidanceContent.test.ts](../../../../packages/diagram-editor/test/guidanceContent.test.ts)
     and
     [GuidanceDialogs.test.tsx](../../../../packages/diagram-editor/test/GuidanceDialogs.test.tsx)
     assert the exact array returned by `aboutLicences(...)`, and
     [capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs)
     asserts `"vendor-specific"` in `capabilities.md` plus executable evidence
     bindings in `capability-matrix.json`.

### 2.4 Initial Design Draft

1. **Curated Starter Packs (Three Offline Permissive Packs, ~24–36 Icons Each):**
   - Author/vendor clean, self-contained, permissive **`Apache-2.0` /
     `CC0-1.0`** SVG primitives offline under
     `packages/diagram-editor/third_party/starter-icons/` (`<= 45` icons and
     `< 250 KiB` JSON per pack, `<= 100` shapes / `<= 3,000` ops per icon):
     - **`k8s-cncf` — Kubernetes & Cloud Native Primitives (`Apache-2.0` /
       `CC0-1.0`):** Pod, Deployment, StatefulSet, DaemonSet, Job, CronJob,
       ReplicaSet, Service, Ingress, Gateway, ConfigMap, Secret,
       PersistentVolume, PVC, StorageClass, Namespace, Node, Cluster,
       Autoscaler (HPA), NetworkPolicy, ServiceAccount, RBAC Role, Helm Chart,
       Sidecar Proxy, Container, Endpoint. Clean vendor-neutral geometric glyphs
       (`tint: 'stroke'`, `outline: 'rounded'` or `'rectangle'`) requiring zero
       external trademarked brand marks or network downloads.
     - **`cloud-generic` — Vendor-Neutral Cloud Topology (`Apache-2.0` /
       `CC0-1.0`):** Load balancer, CDN, DNS, WAF/firewall, VPC/network
       boundary, subnet, NAT/internet gateway, VPN/bastion, object storage,
       block volume, file share, distributed cache, message queue, event bus /
       pub-sub, serverless function, container registry, API gateway, compute VM,
       autoscaling group, IAM/identity, KMS/vault, telemetry/metrics, log
       collector, monitor/alert (`tint: 'stroke'`).
     - **`platform-primitives` — Platform & DevOps Primitives (`Apache-2.0` /
       `CC0-1.0`):** CI/CD pipeline, git branch, merge/PR, commit/tag, webhook,
       terminal/CLI, API endpoint, package/artifact, secret key, TLS
       certificate, OAuth/SSO lock, policy shield, schedule/cron, feature flag,
       schema registry, search index, queue worker, rate limiter, health check,
       distributed trace, dashboard, incident bell, runbook (`tint: 'stroke'`).
   - Monochrome stroke primitives in
     `packages/diagram-editor/third_party/starter-icons/` MUST declare explicit
     `fill="none"` and dark default stroke ink (`#1c2530`) with `tint: 'stroke'`
     so `admitSvgArtwork029` admits them cleanly without black default fills,
     canvas/SVG export tint them via `currentColor` across light/dark themes
     (`REQ-D2` / `VerAC-D2.1`), and `MyIcons029.tsx` rewrites concrete
     `stroke="#..."` attributes to `#edf1f4` strictly on dark preview `<img>`
     elements (`dark === true`, plus `themeName === 'dark'` list thumbnails)
     while keeping canonical `light` previews untouched.
2. **Offline Build-Time Ingestion & Verification Pipeline:**
   - Gate [convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
     CLI execution behind `if (process.argv[1] && import.meta.url ===
     pathToFileURL(resolve(process.argv[1])).href)` (avoiding top-level
     `process.exit(1)` on module import) while retaining existing
     `--provider`/`--input`/`--out`/`--size`/`--limit` `.coral` CLI
     compatibility and exporting pure-JS `sanitizeSvg` (`strip
     metadata/comments`, `<style>` class-rule inlining, finite `viewBox`
     fallback, default `color="#1c2530"` resolution when `currentColor` is
     present without an ancestor `color`) plus `prepareStarterIconSymbol`.
   - Implement `scripts/build-starter-icon-packs.mjs` reading
     `packages/diagram-editor/third_party/starter-icons/manifest.json` offline:
     1. Read each committed `.svg` file from `third_party/starter-icons/` (zero
        network requests, zero added npm packages).
     2. Run `sanitizeSvg` -> `prepareSvgIconImport029` (invoking
        `@coral-viz/render`'s bundled `svgo@4.1.0`, `SaxesParser`, `<use>`
        expansion, `<= 100` shapes / `<= 3,000` ops, depth `<= 8`, and
        `admitSvgArtwork029`) -> `checkSvgIconBounds029` (`@resvg/resvg-wasm`
        `<= 1%` overhang).
     3. Scale longest `viewBox` dimension to `56` or `64` diagram units, build
        `SuccessorUserSymbol029` with `source`, `license`, domain `tags`,
        `outline`, `tint`, and validate through canonical
        `projectInstalledSourceToSuccessor028`, `printUserSymbolDefinition029`,
        and `documentSymbolDefinition029`.
     4. Emit canonical `coral.my-icons` v1 JSON bundles (`writeIconBundle029`)
        with explicit `\n` LF line endings and normalized POSIX/sorted fields
        under `packages/diagram-editor/src/starterPacks/packs/` and validate
        every emitted bundle with `readIconBundle029`. Support `--check` in CI
        to assert generated pack JSON matches committed SVGs deterministically
        byte-for-byte on both Linux and Windows.
3. **Lazy-Loaded Editor-Only Modules (`import()`):**
   - `packages/diagram-editor/src/starterPacks/index.ts` exports **metadata
     only** (`STARTER_PACK_CATALOG`: `id`, `name`, `description`, `count`,
     `license`, `notice`, `tags`, plus `loadStarterPack(id):
     Promise<MyIcon029[]>` using an explicit literal `switch (id)` with
     static-string `import('./packs/k8s-cncf.json')`,
     `import('./packs/cloud-generic.json')`, and
     `import('./packs/platform-primitives.json')`, running `readIconBundle029`
     on the loaded payload).
   - Vite automatically splits each `packs/*.json` into its own async chunk so
     initial page load fetches zero starter icon artwork.
4. **1-Click Import UX in `MyIcons029.tsx`:**
   - Add a collapsible/compact **"Starter Icon Packs"** section at the top of
     [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
     showing cards for the 3 packs (title, icon count, license badge, concise
     provenance/non-endorsement notice, and **Import pack** button).
   - Clicking **Import pack**: lazy-loads the pack chunk via `loadStarterPack()`,
     plans import via a pure helper
     (`planStarterPackImport029(packIcons, library.icons)`):
     - Icons with identical `id` and identical `digest` are skipped
       (idempotent re-import: reports `"Added N icons (M already in My Icons)"`
       with zero confirmation prompts).
     - Icons with identical `id` and *different* `digest` (user customized an
       icon) surface an accessible inline `role="group"` conflict bar (replacing
       binary `window.confirm` for starter packs) with three explicit actions:
       **Replace modified and import**, **Keep my edits (import new only)**, and
       **Cancel**.
     - Preserves `abortReason` (`MyIconsStorageQuotaError` + DOM
       `QuotaExceededError`) in `myIcons029.ts`, surfaces it verbatim through
       `useMyIcons029.ts`, and renders `library.storageError` visibly in
       `role="status"` (or `role="alert"`) in `MyIcons029.tsx` without stale
       `message` masking it.
   - Add pack/tag quick filter controls above the list (never inside list
     `<button>` children, which remain strictly `<img alt="" ...
     />{icon.definition.name}`) and paginate/filter cleanly above `100` visible
     entries so imported packs remain browsable.
5. **Attribution, Storage & Edition Fixes:**
   - Update `prepareLocalSymbol029` and `editSourceOwnedPortFields029` in
     `sourceOwnedEdits028.ts` to skip `pinSourceOwnedEdition029` when
     `editionAdmitsUserSymbols029(effectiveCoralVersion)` is already true, and
     use an edition-aware default placement type word (`'state'` in
     `uml-state`).
   - Record all pack copyright/license/trademark notices in
     `packages/diagram-editor/THIRD_PARTY_NOTICES.md`, `guidanceContent.ts`
     (`aboutLicences`), and `scripts/online-delivery.mjs` (`copyLicenses` +
     `requiredLicenseFiles` for `licenses/starter-icons-*`).

### 2.5 Challenging Aspects & Design Mitigations

Four engineering and legal challenges shape Slice 50's design:

1. **Copyright Licensing, Trademarks & Zero Network Reliance:**
   - Official AWS, Azure, and GCP brand icon terms restrict standalone pack
     redistribution, while third-party icon repos introduce network fetch
     failures, upstream license churn, or CNCF/LF trademark logo rules.
   - *Design decision:* Do **not** fetch upstream icons during build/CI and do
     **not** bundle proprietary cloud brand logos. Author/vendor **clean,
     self-contained, permissive `Apache-2.0` / `CC0-1.0` SVG primitives
     offline in-repo** under
     `packages/diagram-editor/third_party/starter-icons/`, with explicit
     per-icon `source` / `license` metadata and clear non-endorsement /
     vendor-neutral notices in UI, `THIRD_PARTY_NOTICES.md`, `AboutDialog`, and
     deployed `licenses/`.
2. **Strict SVG Admission & `svgo` Packaging Boundary (`admitSvgArtwork029` /
   `prepareSvgIconImport029`):**
   - `prepareSvgIconImport029` (`packages/render/src/artwork/svgIconImport029.ts`)
     already wraps `optimize` from `'svgo/browser'` (`svgo@4.1.0` in
     `packages/render/package.json`) plus `SaxesParser` strict allowlisting,
     internal `<use>` expansion, `<clipPath>`/`<mask>`/`<filter>` rejection,
     `<= 100` shapes, and `<= 3,000` ops, followed by `admitSvgArtwork029` and
     `checkSvgIconBounds029` (`@resvg/resvg-wasm`). Meanwhile root
     `package.json` does **not** declare `svgo`.
   - *Design decision:* Keep zero new dependencies in root `package.json`. Run
     `convert-cloud-icons.mjs`'s lightweight pre-sanitizer ->
     `prepareSvgIconImport029` -> `admitSvgArtwork029` ->
     `checkSvgIconBounds029` (`@resvg/resvg-wasm`), and keep all committed
     starter SVGs simple, `<clipPath>`-free primitives with `fill="none"`,
     explicit `viewBox`, and explicit stroke/fill colors (`<= 1%` overhang,
     `<= 100` shapes).
3. **Vite Dynamic `import()` Chunk Splitting & Dark-Mode Preview Parity:**
   - Static JSON imports inline pack payloads into the initial editor chunk;
     explicit literal `switch (id)` dynamic imports (`import('./packs/k8s-cncf.json')`,
     `import('./packs/cloud-generic.json')`,
     `import('./packs/platform-primitives.json')`) inside
     `starterPacks/index.ts` force Vite/Rollup to emit standalone async chunks
     fetched only on user click.
   - Separately, `MyIcons029.tsx` uses `<img src="data:image/svg+xml,...">`
     previews (asserted by `e2e/my-icons-import-performance029.spec.ts:50`),
     so `MyIcons029.tsx` must retain `<img>` elements while rewriting concrete
     `stroke="#..."` attributes to `#edf1f4` strictly on dark preview `<img>`
     elements (`dark === true`, plus `themeName === 'dark'` list thumbnails with
     `alt=""`) when `tint === 'stroke'`, keeping canonical `light` previews
     and stored SVG untouched.
4. **Idempotency, Digest Consistency & `0.2.14` / `0.2.17` Edition Support:**
   - `iconRecord029` computes canonical digests using `@coralVersion "0.2.9"`
     (independent of target document edition). Guarding
     `pinSourceOwnedEdition029` in `sourceOwnedEdits028.ts` with
     `editionAdmitsUserSymbols029` and resolving edition-appropriate default
     node words for `onPlace` makes placement work seamlessly across `0.2.8`,
     `0.2.9`, `0.2.14`, and `0.2.17` without touching `@coral-viz/language`.

### 2.6 Architectural-Fit Check & Revised Design Draft

Comparing the draft against
[dev/ARCHITECTURE.md](../../../ARCHITECTURE.md),
[CLAUDE.md](../../../../CLAUDE.md), and post-Slice-10/20/30 `HEAD` yields these
refinements:

1. **Keep `@coral-viz/language`, `@coral-viz/render`, `@coral-viz/browser`,
   `website/`, and `package.json` dependencies untouched:** Do **not** modify
   `pinHeaderEdition029` in `@coral-viz/language`, do **not** add starter-pack
   bytes to `@coral-viz/render` core or `@coral-viz/browser`, do **not** modify
   `website/`, and do **not** add `svgo` or icon packages to `package.json`.
   Fix `prepareLocalSymbol029` and `editSourceOwnedPortFields029` in
   `packages/diagram-editor/src/sourceOwnedEdits028.ts` using
   `!editionAdmitsUserSymbols029(...)`.
2. **Keep `useEditorController.ts` lean:** Do not add starter-pack state or
   network/chunk orchestration to `useEditorController.ts`. `MyIcons029.tsx`
   already receives `library` (`useMyIcons029`) and `onPlace`; pack lazy-loading
   and merge logic belong in `packages/diagram-editor/src/starterPacks/` +
   `myIcons029.ts`, and any edition-aware node type fallback (`uml-state` ->
   `'state'`) belongs in a pure helper (`myIcons029.ts` or
   `notationSemantics.ts`).
3. **Verify `coral.my-icons` v1 canonical equivalence at build time:**
   Build-time generation runs `prepareSvgIconImport029` +
   `admitSvgArtwork029` + `checkSvgIconBounds029` +
   `projectInstalledSourceToSuccessor028` + `documentSymbolDefinition029` +
   `readIconBundle029`, so runtime 1-click pack import verifies JSON schema +
   digests synchronously (via `readIconBundle029`) without spawning the
   `@resvg/resvg-wasm` worker on already-verified packs.
4. **Pack sizing & deterministic IDs:** Prefix every starter icon ID by pack
   (`k8s_pod`, `cloud_load_balancer`, `plat_pipeline`) and cap each starter pack
   at `<= 45` icons (`< 250 KiB` JSON) so all three packs combined fit well
   under `MyIcons029`'s `256`-entry batch cap and `16 MiB` IndexedDB store cap.
   Show a visible count badge and pack filter (`All`, `My Custom`, `Kubernetes`,
   `Generic Cloud`, `Platform`) outside list `<button>` rows in `MyIcons029.tsx`
   so users never hit the `100`-row blind spot and existing exact-name button
   selectors continue to match.
5. **Dual-check `scripts/convert-cloud-icons.mjs` compatibility:** Preserve the
   existing `--provider --input --out --size --limit` CLI contract of
   `convert-cloud-icons.mjs` behind a `pathToFileURL` main-module guard while
   exporting its reusable sanitizer so `scripts/build-starter-icon-packs.mjs`
   shares one conversion path.
6. **Check `online-delivery.mjs` license & chunk-split requirements:** Mirror
   the `fonts-*` pattern in `scripts/online-delivery.mjs` (`copyLicenses` +
   `requiredLicenseFiles`) by placing starter pack license/attribution texts
   under `packages/diagram-editor/third_party/starter-icons/` (`README.md`
   passing `npm run lint:md`, `Apache-2.0.txt`, `CC0-1.0.txt`) and copying them
   into `site/licenses/starter-icons-*` alongside updating
   `packages/diagram-editor/THIRD_PARTY_NOTICES.md`, `guidanceContent.ts`, and
   `verifyEditorBuild` async pack-chunk assertions.

### 2.7 Prerequisite Work & Confirmations for Review Gate

Before Slice 50 enters implementation, the Max-tier plan/design review gate
confirms:

1. **Pack Roster & Attribution (`Apache-2.0` / `CC0-1.0`):** Confirm the 3
   offline starter pack rosters (`k8s-cncf`, `cloud-generic`,
   `platform-primitives`, `24–36` icons each) authored/vendored offline under
   `Apache-2.0` / `CC0-1.0` with zero proprietary vendor cloud marks and clear
   notices in `THIRD_PARTY_NOTICES.md`, `licenses/`, `AboutDialog`, and
   `MyIcons029`.
2. **Offline Build Contract (`ENG-02`):** Confirm storing clean raw SVGs +
   `manifest.json` + license texts under
   `packages/diagram-editor/third_party/starter-icons/` alongside generated
   `packages/diagram-editor/src/starterPacks/packs/*.json`, verified
   deterministically offline via `node scripts/build-starter-icon-packs.mjs
   --check` with zero new `package.json` dependencies.
3. **`ENG-06` Notation Gate Non-Applicability:** Slice 50 adds **no** syntax,
   keywords, relation spellings, or changes to `printUserSymbolDefinition029`.
   Confirm during review that `prepareLocalSymbol029`'s
   `editionAdmitsUserSymbols029` guard preserves canonical printing unchanged.
4. **Post-Slice-30 UI Alignment & Slice 40 Coordination:** Reuse Slice 30's
   [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
   classes/tokens in `MyIcons029.tsx`, and note Slice 40 has not yet modified
   `guidanceContent.ts`.
5. **Requirements, Traceability & Docs Scope (`Slice 9 D10`):** Confirm Phase 4
   updates `UN-05` (`VAC-05.3`), `REQ-D2`/`REQ-F1`, `ENG-02`/`ENG-05`,
   `dev/ARCHITECTURE.md` (syncing the `900 KiB` browser ceiling and adding
   `starterPacks/` + `sourceOwnedEdits028` guard), `REQ_VERIFICATION_LEDGER`
   in `requirements-traceability.test.mjs`, `capability-matrix.json`
   (`my-icons`), and `docs/use/{how-to/import-icons,reference/capabilities,reference/notations}.md`
   while preserving `capability-truth.test.mjs` (`"vendor-specific"` and
   `"proprietary vendor-specific cloud icon packs are not bundled"`).

---

## 3. Full Actionable Slice Plan

### 3.1 Pre-Implementation Reconciliation & Plan/Design Review Gate

Follow [slice-execution-prompt.md](../../../templates/slice-execution-prompt.md):

1. **Reconciled against `dev/0.2.18` (`HEAD` `c7aa34dc`):** Slice 10
   (`63f558d6`), Slice 20 (`8a6088d5`), and Slice 30 (`c7aa34dc`) are merged
   and accounted for in Section 1 (`900 KiB` browser ceiling, `svgo@4.1.0`
   exclusively in `@coral-viz/render`, offline `Apache-2.0`/`CC0-1.0` icon
   sourcing, `visual-system.css` tokens, `guidanceContent.test.ts`, and
   `my-icons-import-performance029.spec.ts` `<img>` contract).
2. **Promote/reconcile `S50-*` specs in Phase 4:** Map `S50-UN-*`, `S50-REQ-*`,
   and `S50-AC-*` into Slice 9 (`D10`: `P3-18`–`P3-21`, `P4-07`, `P6-11`) updates
   across `dev/requirements/*`, `dev/ARCHITECTURE.md`,
   `scripts/requirements-traceability.test.mjs`, and
   `scripts/fixtures/capability-matrix.json`.
3. **Max-tier Plan & Design Review Gate:** Invoke a **Max-tier** subagent to
   critically review both the reconciled slice plan and design (architecture
   isolation, offline `Apache-2.0`/`CC0-1.0` licensing/trademark compliance,
   SVG sanitization, IndexedDB idempotency/quota handling, `0.2.14`/`0.2.17`
   edition safety, and `uml-state` placement word handling). Fix valid findings
   in at most **one `FIX-1` cycle**, re-verify, and commit plan work before
   writing product code.

### 3.2 Ordered TDD (RED/GREEN) Implementation Phases

#### Phase 1: Offline Build-Time Ingestion & Verification Pipeline

- **Target files:**
  - [scripts/convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
  - `scripts/build-starter-icon-packs.mjs` (new)
  - `scripts/starter-icon-packs.test.mjs` (new)
  - [scripts/ci-suites.mjs](../../../../scripts/ci-suites.mjs) (register
    `starter-icon-packs` under `CONTRACTS` so it runs after `build:public`)
  - `packages/diagram-editor/third_party/starter-icons/` (clean offline raw
    `Apache-2.0`/`CC0-1.0` SVG primitives with `fill="none"` on all monochrome
    stroke icons, `README.md` passing root `npm run lint:md` at `<= 80` cols
    with `# Heading` and zero bare URLs, `Apache-2.0.txt`, `CC0-1.0.txt`, and
    `manifest.json`)
  - `packages/diagram-editor/src/starterPacks/packs/` (`k8s-cncf.json`,
    `cloud-generic.json`, `platform-primitives.json`)
- **RED:**
  - Add `scripts/starter-icon-packs.test.mjs` testing: (a) `<style>` class
    inlining, `<use>` expansion, `currentColor` resolution, and `viewBox`
    normalization; (b) explicit rejection of non-admissible `<filter>`,
    `<mask>`, `<foreignObject>`, external `http://` refs, and `> 100` shapes;
    (c) importing `convert-cloud-icons.mjs` safely without triggering CLI
    `process.exit(1)`; (d) deterministic offline `coral.my-icons` v1 pack
    generation (LF `\n` line endings and normalized sorted JSON) where every
    entry passes `prepareSvgIconImport029`, `admitSvgArtwork029`,
    `checkSvgIconBounds029` (`<= 1%` overhang), `iconRecord029`, and
    `readIconBundle029`, preserves `source` and `license`, stays within
    `<= 256` entries / `<= 4 MiB` artwork / `<= 5 MiB` bundle bytes, and matches
    committed packs byte-for-byte on Linux and Windows under `--check` with zero
    network requests.
  - Run `node --test scripts/starter-icon-packs.test.mjs` and confirm RED
    failure before writing the generator.
- **GREEN:**
  - Gate [convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
    CLI execution behind `if (process.argv[1] && import.meta.url ===
    pathToFileURL(resolve(process.argv[1])).href)` and export `sanitizeSvg` and
    `prepareStarterIconSymbol` using pure-JS pre-sanitization plus
    `@coral-viz/render` (`admitSvgArtwork029`,
    `projectInstalledSourceToSuccessor028`, `printUserSymbolDefinition029`,
    `documentSymbolDefinition029`), `@coral-viz/render/artwork-import`
    (`prepareSvgIconImport029` with `@coral-viz/render`'s `svgo@4.1.0`, plus
    `checkSvgIconBounds029`), and `@resvg/resvg-wasm` (no new root `package.json`
    dependencies), preserving existing `--provider --input --out` CLI behavior.
  - Author clean `Apache-2.0`/`CC0-1.0` SVG primitives (explicit `fill="none"`
    on monochrome stroke icons), `manifest.json`, and `lint:md`-clean
    `README.md` (`<= 80` cols, `# Heading`, no bare URLs) under
    `packages/diagram-editor/third_party/starter-icons/`.
  - Implement `scripts/build-starter-icon-packs.mjs` (supporting `--check`)
    writing deterministic LF `\n`-terminated canonical `coral.my-icons` v1
    JSON packs (sorted metadata/entries, normalized POSIX provenance strings)
    under `packages/diagram-editor/src/starterPacks/packs/` and failing fast if
    any icon fails admission/bounds or any license file is missing.
  - Register `starter-icon-packs` in `CONTRACTS` in
    [scripts/ci-suites.mjs](../../../../scripts/ci-suites.mjs), run
    `node scripts/build-starter-icon-packs.mjs`, and verify
    `starter-icon-packs.test.mjs` turns GREEN.

#### Phase 2: Edition-Safe Placement, Storage Quota Errors & Lazy Pack Loader

- **Target files:**
  - [sourceOwnedEdits028.ts](../../../../packages/diagram-editor/src/sourceOwnedEdits028.ts)
  - [myIcons029.ts](../../../../packages/diagram-editor/src/myIcons029.ts)
  - [useMyIcons029.ts](../../../../packages/diagram-editor/src/useMyIcons029.ts)
  - [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
    (minimal 1-line call to `defaultMyIconPlacementType029` in `myIcons.onPlace`)
  - `packages/diagram-editor/src/starterPacks/index.ts` (new)
  - [sourceOwnedSymbols029.test.ts](../../../../packages/diagram-editor/test/sourceOwnedSymbols029.test.ts)
  - [sourceOwnedSymbolEdits029.test.ts](../../../../packages/diagram-editor/test/sourceOwnedSymbolEdits029.test.ts)
  - [myIcons029.test.ts](../../../../packages/diagram-editor/test/myIcons029.test.ts)
  - [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx)
  - `packages/diagram-editor/test/starterPacks.test.ts` (new)
- **RED:**
  - In `sourceOwnedSymbols029.test.ts` and `sourceOwnedSymbolEdits029.test.ts`:
    test `appendSourceOwnedNode028` and `editSourceOwnedPortFields029` with
    `local.*` definitions on `0.2.14` (`@diagram infrastructure` and `@diagram
    architecture` with `@coralVersion "0.2.14"`) and `0.2.17` (`@diagram
    uml-state` with `@coralVersion "0.2.17"`), asserting the existing
    `@coralVersion` is preserved and not downgraded to `0.2.9`.
  - In `myIcons029.test.ts`: test `createMyIconStore029.put` preserving
    `abortReason` (`MyIconsStorageQuotaError` when merged artwork exceeds
    `16_777_216` bytes plus DOM `QuotaExceededError`), `useMyIcons029`
    exposing that message verbatim on `storageError`, and
    `defaultMyIconPlacementType029(notation, words)` always returning `'state'`
    for `uml-state` and `words.find((word) => word !== 'group') ?? 'service'`
    otherwise.
  - In `useEditorController.test.tsx`: add a test exercising `myIcons.onPlace`
    on both `@diagram uml-state` (`0.2.17`) and `@diagram architecture`
    documents to protect `perFile: true` coverage on `useEditorController.ts`.
  - In `starterPacks.test.ts`: test `STARTER_PACK_CATALOG` metadata, lazy
    `loadStarterPack(id)` resolving validated `MyIcon029[]` via
    `readIconBundle029`, every icon across all 3 packs passing
    `admitSvgArtwork029`, `iconRecord029`, `getSourceSymbolPaletteEntries029`,
    and `searchSymbolPaletteEntries029`, and `planStarterPackImport029` handling
    fresh imports, exact-digest idempotent skips, and modified-ID conflict
    detection.
- **GREEN:**
  - Read `effectiveVersion` via
    `parseInstalledDocument028(source).header.effectiveCoralVersion ?? ''`
    at both `prepareLocalSymbol029` (`line 721`) and
    `editSourceOwnedPortFields029` (`line 1157`) in `sourceOwnedEdits028.ts`
    and call `pinSourceOwnedEdition029` only when
    `!editionAdmitsUserSymbols029(effectiveVersion)`.
  - Add pure `defaultMyIconPlacementType029(notation, words)` in `myIcons029.ts`
    (always returning `'state'` when `notation === 'uml-state'`, otherwise
    `words.find((word) => word !== 'group') ?? 'service'`) and call it in
    `useEditorController.ts` (`myIcons.onPlace`) without adding control-flow
    branches.
  - Update `createMyIconStore029` (`myIcons029.ts`) to retain `abortReason`
    across `tx.abort()` / `tx.onabort` / `tx.onerror`
    (`MyIconsStorageQuotaError` and `QuotaExceededError`) and update
    `useMyIcons029.ts` to expose it verbatim via `storageError`.
  - Implement `packages/diagram-editor/src/starterPacks/index.ts` with eager
    catalog metadata, an explicit literal `switch (id)` calling static-string
    `import('./packs/k8s-cncf.json')`, `import('./packs/cloud-generic.json')`,
    and `import('./packs/platform-primitives.json')`, `readIconBundle029`
    verification, and `planStarterPackImport029`.

#### Phase 3: 1-Click Starter Pack UX in `MyIcons029.tsx`

- **Target files:**
  - [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
  - `packages/diagram-editor/test/components/MyIcons029.test.tsx` (new)
- **RED:**
  - Write component tests covering: (a) rendering the Starter Icon Packs section
    with pack titles, icon counts, `Apache-2.0` / `CC0-1.0` license badges, and
    vendor-neutral attribution notice; (b) clicking **Import pack** lazy-loads
    only the clicked pack, saves icons, updates `role="status"` (`"Imported N
    icons..."`), and selects the first imported icon; (c) re-clicking **Import
    pack** skips identical icons with zero `window.confirm` prompts and
    announces `"All N icons already in My Icons"`; (d) colliding modified icons
    surface an inline `role="group"` conflict bar with three actions (**Replace
    modified and import**, **Keep my edits (import new only)**, and **Cancel**)
    with zero `window.confirm` calls; (e) quota/storage errors render visibly in
    `role="status"` (or `role="alert"`) without stale `message` masking
    `library.storageError`; (f) pack/category filter controls stay outside list
    `<button>` children (which remain strictly `<img alt="" ...
    />{icon.definition.name}` for `getByRole('button', { name, exact: true })`)
    while keeping `> 100` icons reachable; (g) closing/aborting during async
    load ignores stale results safely (`REQ-C1` / `VerAC-C1.2`); (h) dark
    preview `<img>` elements (`dark === true`, plus `themeName === 'dark'` list
    thumbnails) rewrite concrete `stroke="#..."` attributes to `#edf1f4` when
    `tint === 'stroke'` while leaving canonical `light` previews (`<name>, 24
    pixels, light`) untouched.
- **GREEN:**
  - Implement Starter Icon Packs shelf, external pack/source filter control,
    async load guard (`AbortController` / mounted ref), inline 3-way conflict
    `role="group"` bar, unmasked quota error status display, dark-preview
    `stroke="#..." -> #edf1f4` rewrite strictly on dark preview `<img>` elements
    for `tint === 'stroke'`, and provenance notice display in `MyIcons029.tsx`
    using Slice 30
    [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
    classes (`.coral-button`, `.coral-button--secondary`, `.coral-button--quiet`,
    `.coral-notice`) while preserving all existing button/status/preview
    selectors tested by `e2e/my-icons029.spec.ts` and
    `e2e/my-icons-import-performance029.spec.ts`.

#### Phase 4: Notices, Requirements, Docs & Online Delivery Hygiene

- **Target files:**
  - [THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md)
  - [guidanceContent.ts](../../../../packages/diagram-editor/src/guidanceContent.ts)
  - [GuidanceDialogs.test.tsx](../../../../packages/diagram-editor/test/GuidanceDialogs.test.tsx)
  - [guidanceContent.test.ts](../../../../packages/diagram-editor/test/guidanceContent.test.ts)
  - [online-delivery.mjs](../../../../scripts/online-delivery.mjs)
  - [online-delivery.test.mjs](../../../../scripts/online-delivery.test.mjs)
  - [user-needs.md](../../../requirements/user-needs.md) (`UN-05` `VAC-05.3`)
  - [system-requirements.md](../../../requirements/system-requirements.md)
    (`REQ-D2`, `REQ-F1`)
  - [engineering-constraints.md](../../../requirements/engineering-constraints.md)
    (`ENG-02`, `ENG-05`)
  - [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`starterPacks/`,
    `sourceOwnedEdits028` guard, `900 KiB` ceiling sync, wrapped `<= 80`)
  - [requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs)
    (`REQ_VERIFICATION_LEDGER`)
  - [capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json)
    (`my-icons` starter-pack evidence)
  - [import-icons.md](../../../../docs/use/how-to/import-icons.md),
    [capabilities.md](../../../../docs/use/reference/capabilities.md), and
    [notations.md](../../../../docs/use/reference/notations.md)
- **RED:**
  - Update both `GuidanceDialogs.test.tsx` and `guidanceContent.test.ts` to
    assert `aboutLicences` includes the starter icon pack notices (`Coral
    Starter Icon Packs`, `Apache-2.0 / CC0-1.0`).
  - Update `editorFixture` in `scripts/online-delivery.test.mjs` (`lines
    64-88`) to include the 3 async starter-pack chunks (`k8s-cncf`,
    `cloud-generic`, `platform-primitives`), add negative tests in
    `online-delivery.test.mjs` proving `verifyEditorBuild` fails if any pack
    chunk is missing or if starter-pack IDs leak into `assets/index-*.js`, and
    assert `copyLicenses` / `writeSiteIntegrity` require
    `licenses/starter-icons-*` files.
  - Update `requirements-traceability.test.mjs` and `capability-matrix.json`
    targets.
- **GREEN:**
  - Add full starter pack copyright, `Apache-2.0` / `CC0-1.0` license texts,
    and vendor-neutral non-endorsement notice to
    `packages/diagram-editor/THIRD_PARTY_NOTICES.md`.
  - Update `aboutLicences` in `guidanceContent.ts`, `verifyEditorBuild` (`lines
    266-285` asserting `assets/index-*.js` has `0` starter-pack IDs and all 3
    pack payloads reside in non-`index` chunks under `assets/`), `copyLicenses`,
    and `requiredLicenseFiles` in `scripts/online-delivery.mjs`.
  - Update authoritative requirements/architecture docs (`Slice 9 D10`) and
    concise user notes in `import-icons.md`, `capabilities.md`, and
    `notations.md` (preserving `"vendor-specific"` and `"proprietary
    vendor-specific cloud icon packs are not bundled"` for
    `capability-truth.test.mjs`).

#### Phase 5: E2E Save/Reopen & Package/Bundle Isolation Verification

- **Target files:**
  - `e2e/my-icons-starter-packs029.spec.ts` (new)
  - `packages/diagram-editor/test/starterPackIsolation.test.ts` (new)
- **RED & GREEN:**
  - Add `starterPackIsolation.test.ts` verifying **source import isolation**
    (no static starter-pack JSON imports in editor entry or non-lazy modules)
    plus built `@coral-viz/render` (`packages/render/dist`) and
    `@coral-viz/browser` (`packages/browser/dist`) outputs contain `0`
    starter-pack definitions/strings — running reliably during `unitSuites()`
    after `build:public` without requiring `packages/diagram-editor/dist`.
    (Vite chunk splitting of `assets/index-*.js` vs non-`index` pack chunks is
    verified by `verifyEditorBuild` in `scripts/online-delivery.mjs` +
    `online-delivery.test.mjs` and at runtime in Playwright.)
  - Add Playwright spec `e2e/my-icons-starter-packs029.spec.ts` (compliant with
    [offline-retirement.test.mjs](../../../../scripts/offline-retirement.test.mjs)
    `lines 75-82`: use `page.route` / request listeners for zero-network
    verification, never `setOffline(true)` or hardcoded version strings):
    1. Start clean editor; verify zero starter-pack chunks are fetched on
       initial startup.
    2. Open **More -> My Icons**, click **Import pack** on Kubernetes & Cloud
       Native, confirm only that pack's lazy chunk loads, icons appear, and
       re-importing skips idempotently.
    3. Place an icon onto the diagram, verify `Ctrl/Cmd+Z` Undo and Redo,
       reload the page to verify IndexedDB persistence, then save `.coral` file.
    4. Open a brand-new Playwright browser context (empty IndexedDB and
       `localStorage`), load the saved `.coral` file, attach `page.route` /
       request listeners confirming zero off-page or pack chunk requests, and
       verify the starter icon renders on canvas and exports identical SVG.
    5. Repeat placement on `@diagram infrastructure` (`@coralVersion "0.2.14"`)
       and `@diagram uml-state` (`@coralVersion "0.2.17"`) documents to verify
       multi-edition placement.

### 3.3 Blast-Radius Check, Code Review & Verification Matrix

1. **Blast-Radius Check:**
   - `@coral-viz/language` & `@coral-viz/render`: **Zero source changes**;
     verify `packages/render/dist` and `packages/language/dist` gain zero
     starter-pack bytes or runtime dependencies.
   - `@coral-viz/browser`: **Zero source changes**; re-build and verify
     [bundle.test.ts](../../../../packages/browser/test/bundle.test.ts) stays
     `<= 900 KiB` (`921,600` bytes) gzip-9 with zero delta from post-Slice-10
     baseline (`818.2 KiB` measured).
   - `website/` & root `package.json`: **Zero edits** (`0` added npm packages).
   - `@coral-viz/diagram-editor`: Isolated to `starterPacks/`, `MyIcons029.tsx`,
     `myIcons029.ts`, `useMyIcons029.ts`, `sourceOwnedEdits028.ts` edition
     guard, 1-line `onPlace` `defaultMyIconPlacementType029` call in
     `useEditorController.ts`, `guidanceContent.ts`, and
     `THIRD_PARTY_NOTICES.md`. Verify existing
     [my-icons029.spec.ts](../../../../e2e/my-icons029.spec.ts),
     [my-icons-import-performance029.spec.ts](../../../../e2e/my-icons-import-performance029.spec.ts),
     and
     [symbolPalette029.test.ts](../../../../packages/diagram-editor/test/symbolPalette029.test.ts)
     remain green.
2. **Pro-Tier Code Review:** Invoke a **Pro-tier** code review subagent across
   the full Slice 50 diff before final verification (checking XSS/SVG admission
   safety, IndexedDB `abortReason` quota handling, abort safety, license
   accuracy, `useEditorController.ts` branch coverage, and doc/traceability
   consistency).
3. **Standard-Tier Verification Matrix:** Run all checks via a **Standard-tier**
   subagent after the final edit:

| Check | Scope & Pass Criterion | Command |
| --- | --- | --- |
| Toolchain & build | Node `26.8.2`, clean build of all 6 workspaces | `npm run check:toolchain && npm run build` |
| Starter pack build & tests | All offline packs generate deterministically (`--check`) and pass `prepareSvgIconImport029`, `admitSvgArtwork029`, `checkSvgIconBounds029` | `node scripts/build-starter-icon-packs.mjs --check && node --test scripts/starter-icon-packs.test.mjs` |
| Editor unit & coverage gate | `myIcons029`, `starterPacks`, `starterPackIsolation`, `MyIcons029`, `sourceOwnedSymbols029`, `sourceOwnedSymbolEdits029`, `useEditorController`, `guidanceContent`, `GuidanceDialogs` pass; `>= 80%` / `75%` coverage | `npm run test:coverage -w @coral-viz/diagram-editor` |
| Browser ceiling & isolation | `@coral-viz/browser` IIFE `<= 900 KiB` gzip (`0` bytes added); `0` dynamic imports or starter-pack bytes | `npm test -w @coral-viz/browser` |
| E2E Playwright journeys | `my-icons029.spec.ts`, `my-icons-starter-packs029.spec.ts` (lazy chunk, idempotency, reload, clean-profile `.coral` reopen + SVG export, `0.2.14` & `0.2.17`) | `npx playwright test e2e/my-icons029.spec.ts e2e/my-icons-starter-packs029.spec.ts` |
| Online delivery & traceability | `verifyEditorBuild` (non-`index` pack chunks & `0` leaks), `licenses/starter-icons-*`, `THIRD_PARTY_NOTICES.md`, `REQ_VERIFICATION_LEDGER` | `npm run test:online-delivery && node --test scripts/requirements-traceability.test.mjs && npm run build:online && npm run test:online-delivery:integration` |
| Lint, Markdown & docs | Zero ESLint, markdownlint (incl. `third_party/starter-icons/README.md`), link, or capability-truth errors | `npm run lint && npm run lint:md && node scripts/check-markdown-links.mjs && npm run check:docs && npm run test:capability-truth` |

### 3.4 Risks, Rollback, Status Record & Exit Criteria

- **Risks & Mitigations:**
  - *Complex or oversized SVGs failing strict admission:* SVGs using `<clipPath>`,
    `<mask>`, or `> 100` shapes are rejected by `prepareSvgIconImport029`.
    Mitigation: author/vendor clean `<clipPath>`-free `Apache-2.0`/`CC0-1.0`
    primitives (`fill="none"` on monochrome stroke icons) offline in-repo and
    enforce `build-starter-icon-packs.mjs --check` in CI; never weaken
    `admitSvgArtwork029` or `prepareSvgIconImport029`.
  - *Chunk-inlining regression in Vite:* A stray static import could inline pack
    JSON into `assets/index-*.js`. Mitigation: `starterPackIsolation.test.ts`
    checks source imports + `packages/{render,browser}/dist` during
    `unitSuites()`, while `verifyEditorBuild` in `scripts/online-delivery.mjs`
    and `e2e/my-icons-starter-packs029.spec.ts` fail if starter pack IDs appear
    inside `assets/index-*.js` or omit standalone pack chunks.
  - *Trademark misuse or network-fetch flake:* Bundling AWS/Azure/GCP brand
    marks or fetching external repos at build time creates legal and offline CI
    risks. Mitigation: ship 100% offline in-repo `Apache-2.0`/`CC0-1.0`
    vendor-neutral primitives with explicit non-endorsement notices and zero
    network requests.
  - *Coverage gate regression on `useEditorController.ts`:* Per-file `80%`/`75%`
    gate in `vite.config.ts`. Mitigation: keep `useEditorController.ts` changes
    to a single branch-free helper call (`defaultMyIconPlacementType029`), add a
    `useEditorController.test.tsx` test for `myIcons.onPlace`, and place all
    Slice 50 logic in well-tested pure modules.
- **Rollback Plan:** Slice 50 assets and code are additive inside
  `@coral-viz/diagram-editor`, `scripts/`, `docs/`, `dev/`, and
  `online-delivery.mjs` (plus the isolated `prepareLocalSymbol029` /
  `editSourceOwnedPortFields029` edition guard in `sourceOwnedEdits028.ts`).
  Reverting the Slice 50 commit cleanly restores pre-slice behavior with zero
  schema or IndexedDB migration cleanup required (`coral.my-icons.v1` entries
  remain valid `MyIcon029` records).
- **Durable Status Record:** Write `dev/releases/0.2.18/status/slice-50.md` upon
  completion recording exact pack manifests, SHA-256 digests, measured
  `@coral-viz/browser` gzip bytes before/after, Vite chunk sizes, coverage
  results, E2E pass logs, and HITL notice sign-off.
- **Exit Criteria:**
  1. Reconciled plan passed **Max-tier** plan and design review (at most one
     `FIX-1` cycle) and HITL confirmed starter pack roster and attribution.
  2. All TDD phases, **Pro-tier** code review, and **Standard-tier**
     verification matrix checks pass with zero unaddressed defects.
  3. `@coral-viz/browser` remains `<= 900 KiB` gzip (`0`-byte pack leakage) and
     `@coral-viz/render` core adds `0` starter-pack bytes.
  4. `dev/releases/0.2.18/status/slice-50.md` is written and committed cleanly.
