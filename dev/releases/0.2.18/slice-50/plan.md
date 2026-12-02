# Coral 0.2.18 — Slice 50 Plan: Curated Starter Icon Packs in `My Icons` (`#7`)

Status: **Draft Slice Plan** — authored for `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18`. Do not execute product edits before Slice 10
baseline closure, Slice 30 completion, and the Section 3.1 **Max-tier**
plan/design review gate.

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
  `@coral-viz/browser`, preserving `@coral-viz/browser`'s `816 KiB`
  (`835,584`-byte) gzip ceiling in
  [bundle.test.ts](../../../../packages/browser/test/bundle.test.ts) and
  [budgets-and-ceilings.md](../../../requirements/specs/budgets-and-ceilings.md).
- **Dependencies:** Depends on Slice 10's green baseline and Slice 30's editor
  chrome/layout baseline; can run in parallel with Slice 40.

---

## 2. Slice Prep

### 2.1 Goals of Slice 50

1. Ship **three curated, permissively licensed starter icon packs** (CNCF /
   Kubernetes infrastructure, vendor-neutral generic cloud topology, and
   platform/DevOps primitives) built deterministically from pinned upstream
   sources.
2. Provide **1-click pack import** inside
   [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
   with idempotent re-import, conflict protection for user-edited icons, and
   clear IndexedDB quota feedback.
3. Enforce **zero payload leakage** into `@coral-viz/render` core,
   `@coral-viz/browser` (`<= 816 KiB` gzip), and `@coral-viz/diagram-editor`'s
   initial startup bundle via Vite dynamic `import()` chunk splitting.
4. Guarantee **self-contained `.coral` portability** across edition `0.2.8`
   (pinned to `0.2.9`), `0.2.9`, `0.2.14` (including `@diagram infrastructure`
   and expanded `@diagram architecture`), and `0.2.17` documents, surviving
   browser reload, `.coral` save/reopen in a clean profile, and SVG export.
5. Retain complete **license and trademark attribution** on each symbol, in the
   `My Icons` dialog, in
   [THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md),
   in [AboutDialog](../../../../packages/diagram-editor/src/GuidanceDialogs.tsx),
   and in the deployed `licenses/` directory built by
   [online-delivery.mjs](../../../../scripts/online-delivery.mjs).

### 2.2 Proposed Local User Needs, Requirements & Acceptance Criteria

All identifiers below are **local temporary IDs (`S50-UN-*`, `S50-REQ-*`,
`S50-AC-*`)** scoped to Slice 50 pending Slice 3/9 reconciliation into
[user-needs.md](../../../requirements/user-needs.md) and
[system-requirements.md](../../../requirements/system-requirements.md). No
authoritative product requirement files are edited during draft planning.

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
  Every starter pack asset MUST build deterministically from pinned upstream
  inputs using the repository conversion pipeline, carry valid `id`, `symbolId`
  (`local.<id>`), `name`, `tags`, `size`, `label`, `outline`, `tint`,
  `source`, and `license` metadata, pass `admitSvgArtwork029`,
  `prepareSvgIconImport029`, `checkSvgIconBounds029`, and `iconRecord029`, and
  round-trip through `writeIconBundle029` / `readIconBundle029`
  (`coral.my-icons` v1). *(Traces to `S50-UN-1`, `S50-UN-2`, `REQ-D2`.)*
- **`S50-REQ-2` (Lazy Editor-Only Chunking & Core/Browser Isolation):** Starter
  pack artwork and definitions MUST reside solely in `@coral-viz/diagram-editor`
  and load only on demand via dynamic `import()` when the user views or imports
  a pack. `@coral-viz/render` core, `@coral-viz/language`, and
  `@coral-viz/browser` MUST receive `0` bytes of starter pack data, and
  `@coral-viz/browser` MUST remain within its `<= 816 KiB` gzip ceiling.
  *(Traces to `S50-UN-2`, `REQ-F1`.)*
- **`S50-REQ-3` (One-Click Import, Idempotency & Bounded Storage UX):** The `My
  Icons` dialog MUST present each curated pack with title, icon count, summary,
  and license/trademark notice plus a 1-click import control. Importing an
  already-stored unmodified icon (`digest` match) MUST skip silently without
  duplication or overwrite prompts; conflicting IDs with differing digests MUST
  prompt cleanly before overwriting; exceeding the `16 MiB` IndexedDB store cap
  (`createMyIconStore029`) MUST surface an actionable status error rather than
  an opaque transaction abort. *(Traces to `S50-UN-1`, `REQ-D2`.)*
- **`S50-REQ-4` (Multi-Edition Placement & Portable Round-Trip):** Placing a
  starter icon into a diagram MUST embed its self-contained `@symbol`
  definition in one Undo step across edition `0.2.8` (pinned to `0.2.9`),
  `0.2.9`, `0.2.14` (including `@diagram infrastructure` and `@diagram
  architecture`), and `0.2.17` documents without throwing edition-downgrade
  errors. Saved `.coral` files MUST open and export identical SVG in a clean
  browser profile with empty IndexedDB and zero network fetches. *(Traces to
  `S50-UN-1`, `S50-UN-2`, `REQ-A2`, `REQ-C1`, `REQ-D2`.)*
- **`S50-REQ-5` (License & Trademark Attribution Hygiene):** Upstream permissive
  licenses (Apache-2.0, CC-BY-4.0, ISC, MIT, CC0) and applicable trademark
  usage notes MUST be preserved on each `@symbol` (`source`, `license`), inside
  the `My Icons` starter pack cards, in `THIRD_PARTY_NOTICES.md`, in the
  `AboutDialog` license table, and in deployed `licenses/` files. Proprietary
  vendor cloud brand sets prohibiting pack redistribution MUST NOT be bundled.
  *(Traces to `S50-UN-2`, `ENG-05`.)*

#### Temporary Acceptance Criteria

- **`S50-AC-1` (Pack Integrity & SVG Admission):** Automated tests validate
  every generated starter pack icon against `admitSvgArtwork029`,
  `prepareSvgIconImport029`, `checkSvgIconBounds029` (`<= 1%` overhang),
  `iconRecord029`, `readIconBundle029`, and `<= 256` entries / `<= 4 MiB`
  artwork / `<= 5 MiB` JSON per pack.
- **`S50-AC-2` (Zero Core/Browser & Startup Bundle Bloat):** After building all
  packages, `packages/browser/test/bundle.test.ts` passes (`<= 816 KiB` gzip),
  `packages/render/dist` contains `0` starter pack definitions, and Vite's
  `diagram-editor` build emits separate async starter-pack chunks excluded from
  the entry `assets/index-*.js` chunk.
- **`S50-AC-3` (1-Click Import, Idempotency & Conflict Flow):** Component and
  E2E tests prove a user opens **More -> My Icons**, clicks **Import pack**,
  sees all pack icons stored and searchable by `tags`/`name`, re-imports with
  `0` duplicate errors or prompts, and receives a clear conflict confirmation
  when a stored icon was modified locally.
- **`S50-AC-4` (Edition-Safe Placement & Clean-Profile Portability):** Unit and
  Playwright tests place starter icons in `0.2.8` (auto-pinned `0.2.9`),
  `0.2.14` (`@diagram infrastructure`), and `0.2.17` documents, verify 1-step
  `Ctrl/Cmd+Z` Undo, reload the browser to confirm IndexedDB persistence, save
  `.coral`, open it in a fresh browser context with empty storage, and confirm
  matching canvas nodes and SVG export.
- **`S50-AC-5` (0.2.20 Stencil Search Compatibility):** Passing stored starter
  pack icons into `getSourceSymbolPaletteEntries029` and
  `searchSymbolPaletteEntries029` returns resolved `library` entries searchable
  by domain and category `tags` across light and dark themes.
- **`S50-AC-6` (License, Notice & Offline Build Verification):** Offline
  workspace build succeeds with zero network requests; notice tests and
  `online-delivery.mjs` verify all starter pack notices appear in
  `THIRD_PARTY_NOTICES.md`, `AboutDialog`, `MyIcons029`, and `licenses/`.

### 2.3 Architecture Read & Fit Check

Reading [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) and the implementation
files surfaced five concrete architectural constraints and existing gaps:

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
     `txAbort()` on `> 16 MiB` without surfacing a typed quota error, causing
     [useMyIcons029.ts](../../../../packages/diagram-editor/src/useMyIcons029.ts)
     to show only a generic failure message. Also, `MyIcons029.tsx:98` truncates
     `visible.slice(0, 100)`, which requires pack/search filtering if a user
     imports multiple packs totaling `> 100` icons.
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
     internal `<use>`, rejects `<clipPath>` / `clip-path`, and pairs with
     `checkSvgIconBounds029` (`<= 1%` frame overhang in `@resvg/resvg-wasm`).
     Because `MyIcons029.tsx:41` re-runs `importIcons029` when users re-import
     exported `.json` bundles, every curated starter icon MUST pass **both**
     `admitSvgArtwork029` and `prepareSvgIconImport029` +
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
4. **Conversion script (`scripts/convert-cloud-icons.mjs`) gaps:**
   - [convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
     currently emits `.coral` text snippets only, uses a naive regex `<style>`
     class extractor, ignores `<use>`, leaves `currentColor` unresolved, emits
     no `source`/`license`/`outline`/`tint` fields, and skips
     `prepareSvgIconImport029` / `checkSvgIconBounds029` / `coral.my-icons` JSON
     output.
5. **Controller complexity & test coverage gates:**
   - [vite.config.ts](../../../../packages/diagram-editor/vite.config.ts)
     enforces `80%` statements/lines/functions and `75%` branches across
     `src/**` (`all: true`) and per-file on `useEditorController.ts` (`7,835`
     lines). Starter-pack metadata, lazy loaders, import-merge planning, and UI
     state should live in clean, small modules (`starterPacks/`,
     `MyIcons029.tsx`) rather than adding branches to `useEditorController.ts`.
   - `MyIcons029.tsx` currently resolves preview symbols with
     `documentCatalog029('architecture', ...)` and `onPlace` picks
     `sourceNodeWords028.find((word) => word !== 'group') ?? 'service'`; once
     `prepareLocalSymbol029` preserves `0.2.14`/`0.2.17`, both paths work
     without adding new notation coupling to `render`.

### 2.4 Initial Design Draft

1. **Curated Starter Packs (Three Permissive Packs, ~30–40 Icons Each):**
   - **`k8s-cncf` — Kubernetes & Cloud Native:** Workload, service, config,
     storage, RBAC, and gateway icons from pinned `kubernetes/community`
     (`icons/svg/infrastructure_components/unlabeled` and
     `icons/svg/resources/unlabeled`, Apache-2.0 / CC-BY-4.0 + LF trademark
     notice). `tint: 'none'`, `outline: 'rounded'` or `'rectangle'`.
   - **`cloud-generic` — Vendor-Neutral Cloud Topology:** Load balancer, CDN,
     DNS, WAF/firewall, VPC/subnet, object storage, block volume, cache, queue /
     pub-sub, serverless function, container registry, API gateway, bastion/VPN,
     telemetry/metrics (hand-authored Coral Apache-2.0 or pinned CC0/MIT SVGs,
     normalized monochrome or clean palette). `tint: 'stroke'` where single-hue
     line icons benefit from light/dark theme contrast.
   - **`platform-primitives` — Platform & DevOps Primitives:** CI/CD pipeline,
     git branch/merge, webhook, terminal/CLI, secret/key, certificate/TLS, auth
     shield, alert bell, schedule/cron, feature flag, schema registry, search
     index (pinned Lucide **ISC** / Tabler **MIT** subset). Monochrome stroke
     icons configured with `tint: 'stroke'` so dark mode stays legible per
     `REQ-D2` (`VerAC-D2.1`).
2. **Build-Time Ingestion & Verification Pipeline:**
   - Extend [convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
     (retaining existing `--provider`/`--out` `.coral` CLI compatibility) or
     extract a shared normalizer plus `scripts/build-starter-icon-packs.mjs`.
   - Input: pinned local third-party SVG snapshot directories plus
     `packages/diagram-editor/src/starterPacks/upstream-manifest.json` recording
     exact upstream repository, commit SHA / release tag, license SPDX, and
     trademark note so normal builds run **100% offline** (`ENG-02`).
   - Processing steps per SVG: strip XML/DOCTYPE/comments/metadata -> run SVGO
     (`inlineStyles` with `onlyMatchedOnce: false`, `convertStyleToAttrs`,
     `convertColors`, `convertTransform`, `removeScripts`,
     `removeUnknownsAndDefaults`) -> ensure finite `viewBox` -> resolve
     `currentColor` -> run `prepareSvgIconImport029` (expands internal `<use>`,
     rejects `<clipPath>`, checks `<= 100` shapes and `<= 3,000` ops) -> run
     `admitSvgArtwork029` -> run `checkSvgIconBounds029` (`@resvg/resvg-wasm`
     `<= 1%` overhang) -> scale longest side to `56` or `64` units -> construct
     `SuccessorUserSymbol029` with `source`, `license`, domain `tags`, and
     `iconRecord029` -> emit canonical `coral.my-icons` v1 JSON bundle
     (`writeIconBundle029`) + SHA-256 verification digest.
3. **Lazy-Loaded Editor-Only Modules (`import()`):**
   - `packages/diagram-editor/src/starterPacks/index.ts` exports **metadata
     only** (`PACK_CATALOG`: `id`, `name`, `description`, `count`, `license`,
     `trademarkNotice`, `noticeUrl`, `tags`, plus
     `loadPack(): Promise<MyIcon029[]>` calling `import('./packs/<id>.json')`
     and running `readIconBundle029` on the loaded bundle payload).
   - Vite automatically splits each `packs/*.json` into its own async chunk so
     initial page load fetches zero starter icon artwork.
4. **1-Click Import UX in `MyIcons029.tsx`:**
   - Add a collapsible/compact **"Starter Icon Packs"** section at the top of
     [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
     showing cards for the 3 packs (title, icon count, license badge, concise
     trademark/attribution note, and **Import pack** button).
   - Clicking **Import pack**: lazy-loads the pack chunk via `loadPack()`,
     plans import via a pure helper
     (`planStarterPackImport029(packIcons, library.icons)`):
     - Icons with identical `id` and identical `digest` are skipped
       (idempotent re-import: reports `"Added N icons (M already in My Icons)"`
       with zero confirmation prompts).
     - Icons with identical `id` and *different* `digest` (user customized an
       icon) trigger a clear conflict prompt: replace modified icons vs. keep
       existing customizations (importing only new/unmodified ones).
     - Checks combined store UTF-8 artwork bytes against `16_777_216` (`16 MiB`)
       up front and surfaces a clear quota message if exceeded.
   - Add pack/tag quick filter chips (or pack filter dropdown alongside the
     search input) and increase or paginate cleanly above `100` visible entries
     so imported packs remain browsable.
5. **Attribution, Storage & Edition Fixes:**
   - Update `prepareLocalSymbol029` and `editSourceOwnedPortFields029` in
     `sourceOwnedEdits028.ts` to skip `pinSourceOwnedEdition029` when
     `editionAdmitsUserSymbols029(effectiveCoralVersion)` is already true.
   - Record all pack copyright/license/trademark notices in
     `packages/diagram-editor/THIRD_PARTY_NOTICES.md`, `guidanceContent.ts`
     (`aboutLicences`), and `scripts/online-delivery.mjs` (`copyLicenses` +
     `requiredLicenseFiles` for any new `licenses/` files).

### 2.5 Challenging Aspects & Web Research

Targeted `search_web` research identified four key engineering and legal
challenges that shape Slice 50's design:

1. **Copyright Licensing vs. Trademark Rules for Cloud & CNCF Icons:**
   - *Web research findings:* Official AWS Architecture Icons use proprietary
     terms prohibiting standalone pack redistribution; Microsoft Azure and
     Google Cloud official icon terms restrict redistribution outside diagrams/
     training and forbid modifying or cropping brand marks. Conversely,
     `kubernetes/community` `icons/` is dual-licensed **Apache-2.0 / CC-BY-4.0**
     with explicit Linux Foundation trademark usage rules (diagrams/reference OK
     without implying endorsement), `cncf/artwork` follows LF trademark usage
     guidelines, **Lucide** is **ISC** (with historical **MIT** notices from
     Feather), and **Tabler Icons** is **MIT** (neither ISC nor MIT requires
     visible in-canvas credit, only copyright/license notice preservation).
   - *Design impact:* Do **not** bundle proprietary AWS/Azure/GCP brand icon
     packs. Restrict Slice 50 to `kubernetes/community` (Apache-2.0/CC-BY-4.0),
     vendor-neutral cloud icons (Apache-2.0/CC0), and platform primitives
     (ISC/MIT), with explicit trademark disclaimers in the UI and notices.
2. **Flattening `<style>`, `<defs>`, `<use>`, and Transforms for Strict SVG
   Admission (`admitSvgArtwork029` / `prepareSvgIconImport029`):**
   - *Web research findings:* SVGO's `inlineStyles` (`onlyMatchedOnce: false`,
     `removeMatchedSelectors: true`), `convertStyleToAttrs`, `convertTransform`,
     and `convertShapeToPath` convert Illustrator-style CSS rules and nested
     groups into portable attributes, **but** SVGO is an optimizer rather than a
     security sanitizer and does not eliminate `<clipPath>`, `<mask>`,
     `<filter>`, or external `<use>` references on its own. Meanwhile,
     `prepareSvgIconImport029` (`svgIconImport029.ts`) already pairs
     `SaxesParser` strict allowlisting + internal `<use>` expansion with SVGO
     and `admitSvgArtwork029`, while rejecting `<clipPath>` and `> 100` shapes.
   - *Design impact:* Run SVGO `inlineStyles` + `convertStyleToAttrs` +
     `convertColors` + `convertTransform` *before* `prepareSvgIconImport029` +
     `admitSvgArtwork029` + `checkSvgIconBounds029` in the build script. Any
     upstream SVG that uses unsupported `<clipPath>`, `<mask>`, `<filter>`, or
     exceeds `100` shapes / `3,000` ops either gets simplified/baked cleanly at
     build time or is excluded explicitly by the pinned pack manifest (never
     weakening `admitSvgArtwork029` or `prepareSvgIconImport029`).
3. **Vite Dynamic `import()` Chunk Splitting for Optional JSON Packs:**
   - *Web research findings:* Static JSON imports (`import pack from './p.json'`)
     are inlined directly into the importing JS bundle, bloating initial load.
     Dynamic `import('./packs/<id>.json')` (or lazy
     `import.meta.glob('./packs/*.json')` without `{ eager: true }`) instructs
     Vite/Rollup to emit standalone async chunks fetched only when triggered,
     avoiding `manualChunks` circular-chunk hazards on static imports.
   - *Design impact:* Use explicit per-pack dynamic
     `import('./packs/<id>.json')` loaders inside `starterPacks/index.ts`,
     verified by inspecting Vite build output chunks (`assets/index-*.js` vs
     `assets/<pack>-*.js`).
4. **Idempotency, Digest Consistency & `0.2.14` / `0.2.17` Edition Support:**
   - `MyIcons029.tsx` treats `.json` imports as `coral.my-icons` v1 bundles and
     validates digests via `iconRecord029`, which prints `@coralVersion "0.2.9"`
     for canonical digest calculation (fine because
     `documentSymbolDefinition029` hashes the normalized
     `SuccessorUserSymbol029` structure, independent of document edition).
     However, placing into `0.2.14` / `0.2.17` documents fails unless
     `prepareLocalSymbol029` checks `editionAdmitsUserSymbols029` first.

### 2.6 Architectural-Fit Check & Revised Design Draft

Comparing the initial draft against
[dev/ARCHITECTURE.md](../../../ARCHITECTURE.md),
[CLAUDE.md](../../../../CLAUDE.md), and our research yields these refinements:

1. **Keep `@coral-viz/language` and `@coral-viz/render` untouched:** Do **not**
   modify `pinHeaderEdition029` in `@coral-viz/language` (its existing tests
   assert refusing `0.2.9 -> 0.2.8` and downgrades). Instead, fix
   `prepareLocalSymbol029` and `editSourceOwnedPortFields029` in
   `packages/diagram-editor/src/sourceOwnedEdits028.ts` so they call
   `pinSourceOwnedEdition029` **only** when `!editionAdmitsUserSymbols029(...)`.
2. **Keep `useEditorController.ts` lean:** Do not add starter-pack state or
   network/chunk orchestration to `useEditorController.ts`. `MyIcons029.tsx`
   already receives `library` (`useMyIcons029`) and `onPlace`; pack lazy-loading
   and merge logic belong in `packages/diagram-editor/src/starterPacks/` +
   `myIcons029.ts`.
3. **Verify `coral.my-icons` v1 canonical equivalence at build time:**
   Build-time generation runs `iconRecord029`-equivalent canonical normalization
   (`admitSvgArtwork029` + `prepareSvgIconImport029` + `checkSvgIconBounds029` +
   `projectInstalledSourceToSuccessor028` + `documentSymbolDefinition029`) so
   runtime 1-click pack import verifies JSON schema + digests synchronously
   (via `readIconBundle029`) without needing to spawn the `@resvg/resvg-wasm`
   worker on already-verified packs — making 1-click import sub-100ms while
   retaining full runtime digest verification!
4. **Pack sizing & deterministic IDs:** Prefix every starter icon ID by pack
   (`k8s_pod`, `cloud_load_balancer`, `plat_pipeline`) and cap each starter pack
   at `<= 45` icons (`< 250 KiB` JSON) so all three packs combined fit well
   under `MyIcons029`'s `256`-entry batch cap and `16 MiB` IndexedDB store cap.
   Show a visible count badge and pack filter (`All`, `My Custom`, `Kubernetes`,
   `Generic Cloud`, `Platform`) in `MyIcons029.tsx` so users never hit the
   `100`-row blind spot.
5. **Dual-check `scripts/convert-cloud-icons.mjs` compatibility:** Preserve the
   existing `--provider --input --out --size --limit` CLI contract of
   `convert-cloud-icons.mjs` while exporting/extracting its SVG normalizer so
   `scripts/build-starter-icon-packs.mjs` shares one conversion path.
6. **Check `online-delivery.mjs` license requirements:** Mirror the `fonts-*`
   pattern in `scripts/online-delivery.mjs` (`copyLicenses` +
   `requiredLicenseFiles`) by placing upstream starter pack license/attribution
   texts under `packages/diagram-editor/third_party/starter-icons/` and copying
   them into `site/licenses/starter-icons-*` alongside updating
   `packages/diagram-editor/THIRD_PARTY_NOTICES.md` and `guidanceContent.ts`.

### 2.7 Prerequisite Work Surfaced for the Next Reviewer

Before Slice 50 enters implementation, the reconciliation reviewer and owner
should confirm:

1. **HITL Pack & Notice Confirmation:** Confirm the exact 3 pack rosters (~30–45
   icons each), exact pinned upstream source commits/tags
   (`kubernetes/community` and Lucide/Tabler or authored Apache-2.0/CC0 cloud
   SVGs), and verbatim attribution/trademark text for `THIRD_PARTY_NOTICES.md`,
   `licenses/`, `AboutDialog`, and `MyIcons029`.
2. **Offline Vendoring Contract (`ENG-02`):** Confirm storing pinned upstream
   raw SVGs + manifest under
   `packages/diagram-editor/third_party/starter-icons/` (alongside generated
   JSON packs) vs. generated JSON + provenance manifest with deterministic
   regeneration command (`npm run build:starter-packs`).
3. **Confirm `ENG-06` Notation Gate Non-Applicability:** Slice 50 adds **no**
   syntax, keywords, relation spellings, or changes to
   `printUserSymbolDefinition029`. Confirm during plan review that
   `prepareLocalSymbol029`'s `editionAdmitsUserSymbols029` guard preserves
   canonical printing unchanged and requires no `ENG-06` notation gate (or
   explicitly trigger HITL if any `@symbol` field formatting changes).
4. **Post-Slice-30 / Slice-40 UI Reconciliation:** Reconcile `MyIcons029.tsx`
   CSS classes with Slice 30's `visual-system.css` tokens and reconcile
   `guidanceContent.ts` / `GuidanceDialogs.test.tsx` with Slice 40 if Slice 40
   already modified `guidanceContent.ts`.
5. **Review `docs/use/how-to/import-icons.md` & `capabilities.md`:** Check if
   [import-icons.md](../../../../docs/use/how-to/import-icons.md) and
   [capabilities.md](../../../../docs/use/reference/capabilities.md) need a
   concise update noting built-in permissive starter packs (while keeping
   "proprietary vendor-specific cloud icon packs are not bundled" accurate!).

---

## 3. Full Actionable Slice Plan

### 3.1 Pre-Implementation Reconciliation & Plan/Design Review Gate

Follow [slice-execution-prompt.md](../../../templates/slice-execution-prompt.md):

1. **Reconcile against `dev/0.2.18`:** Verify Slice 10 and Slice 30 are merged
   and inspect `MyIcons029.tsx`, `myIcons029.ts`, `sourceOwnedEdits028.ts`,
   `guidanceContent.ts`, and `online-delivery.mjs` for drift since this draft.
2. **Promote/finalize local `S50-*` specs:** Confirm temporary IDs (`S50-UN-*`,
   `S50-REQ-*`, `S50-AC-*`) or map them to Slice 3/9 approved IDs if Slice 9
   already landed them.
3. **Max-tier Plan & Design Review Gate:** Invoke a **Max-tier** subagent to
   critically review both the reconciled slice plan and design (architecture
   isolation, licensing/trademark compliance, SVG sanitization, IndexedDB
   idempotency/quota handling, and `0.2.14`/`0.2.17` edition safety). Fix valid
   findings in at most **one `FIX-1` cycle**, re-verify, and commit plan work
   before writing product code.

### 3.2 Ordered TDD (RED/GREEN) Implementation Phases

#### Phase 1: Build-Time Ingestion & Verification Pipeline

- **Target files:**
  - [scripts/convert-cloud-icons.mjs](../../../../scripts/convert-cloud-icons.mjs)
  - `scripts/build-starter-icon-packs.mjs` (new)
  - `scripts/starter-icon-packs.test.mjs` (new)
  - `packages/diagram-editor/third_party/starter-icons/` (pinned raw SVG
    inputs, license texts, and `upstream-manifest.json`)
  - `packages/diagram-editor/src/starterPacks/packs/` (`k8s-cncf.json`,
    `cloud-generic.json`, `platform-primitives.json`)
- **RED:**
  - Add `scripts/starter-icon-packs.test.mjs` testing: (a) `<style>` CSS class
    inlining, `<use>` expansion, `currentColor` resolution, and viewBox
    normalization; (b) explicit rejection of non-admissible `<filter>`,
    `<mask>`, `<foreignObject>`, external `http://` refs, and `> 100` shapes;
    (c) deterministic `coral.my-icons` v1 pack generation where every entry
    passes `admitSvgArtwork029`, `prepareSvgIconImport029`,
    `checkSvgIconBounds029`, `iconRecord029`, and `readIconBundle029`, preserves
    `source` and `license`, and stays within `<= 256` entries / `<= 4 MiB`
    artwork / `<= 5 MiB` bundle bytes.
  - Run tests and confirm RED failure before writing the generator.
- **GREEN:**
  - Extract reusable `sanitizeAndPrepareStarterSvg` helpers in
    `scripts/convert-cloud-icons.mjs` (using SVGO `inlineStyles`,
    `convertStyleToAttrs`, `convertColors`, `convertTransform`, `removeScripts`,
    then `prepareSvgIconImport029` + `admitSvgArtwork029` +
    `checkSvgIconBounds029`) while preserving `--provider --input --out` CLI
    behavior.
  - Implement `scripts/build-starter-icon-packs.mjs` reading
    `upstream-manifest.json`, producing canonical `coral.my-icons` v1 JSON packs
    under `packages/diagram-editor/src/starterPacks/packs/`, and failing fast if
    any icon is rejected or any upstream license file is missing.
  - Run `node scripts/build-starter-icon-packs.mjs` and verify
    `starter-icon-packs.test.mjs` turns GREEN.

#### Phase 2: Edition-Safe Placement, Storage Quota Errors & Lazy Pack Loader

- **Target files:**
  - [sourceOwnedEdits028.ts](../../../../packages/diagram-editor/src/sourceOwnedEdits028.ts)
  - [myIcons029.ts](../../../../packages/diagram-editor/src/myIcons029.ts)
  - [useMyIcons029.ts](../../../../packages/diagram-editor/src/useMyIcons029.ts)
  - `packages/diagram-editor/src/starterPacks/index.ts` (new)
  - [sourceOwnedSymbols029.test.ts](../../../../packages/diagram-editor/test/sourceOwnedSymbols029.test.ts)
  - [myIcons029.test.ts](../../../../packages/diagram-editor/test/myIcons029.test.ts)
  - `packages/diagram-editor/test/starterPacks.test.ts` (new)
- **RED:**
  - In `sourceOwnedSymbols029.test.ts`: test `appendSourceOwnedNode028` and
    `editSourceOwnedPortFields029` with `local.*` definitions on `0.2.14`
    (`@diagram infrastructure` and `@diagram architecture` with
    `@coralVersion "0.2.14"`) and `0.2.17` (`@diagram uml-state` with
    `@coralVersion "0.2.17"`), asserting the existing `@coralVersion` is
    preserved and not downgraded to `0.2.9`.
  - In `myIcons029.test.ts`: test `createMyIconStore029.put` rejecting with a
    specific `MyIconsStorageQuotaError` (`exceeds 16 MiB`) when merged artwork
    exceeds `16_777_216` bytes, and `useMyIcons029` surfacing that message.
  - In `starterPacks.test.ts`: test `STARTER_PACK_CATALOG` metadata, lazy
    `loadStarterPack(id)` resolving validated `MyIcon029[]` via
    `readIconBundle029`, every icon across all 3 packs passing
    `admitSvgArtwork029`, `iconRecord029`, `getSourceSymbolPaletteEntries029`,
    and `searchSymbolPaletteEntries029`, and `planStarterPackImport029` handling
    fresh imports, exact-digest idempotent skips, and modified-ID conflict
    detection.
- **GREEN:**
  - Guard `pinSourceOwnedEdition029` in `prepareLocalSymbol029` and
    `editSourceOwnedPortFields029` (`sourceOwnedEdits028.ts`) with
    `!editionAdmitsUserSymbols029(effectiveVersion)`.
  - Update `createMyIconStore029` (`myIcons029.ts`) and `useMyIcons029.ts` to
    propagate typed `16 MiB` storage limit errors cleanly.
  - Implement `packages/diagram-editor/src/starterPacks/index.ts` with eager
    catalog metadata, dynamic `import('./packs/<id>.json')` switch/map,
    `readIconBundle029` verification, and `planStarterPackImport029`.

#### Phase 3: 1-Click Starter Pack UX in `MyIcons029.tsx`

- **Target files:**
  - [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
  - `packages/diagram-editor/test/components/MyIcons029.test.tsx` (new or
    update existing component test)
- **RED:**
  - Write component tests covering: (a) rendering the Starter Icon Packs section
    with pack titles, icon counts, license summary, and trademark notice; (b)
    clicking **Import pack** lazy-loads only the clicked pack, saves icons,
    updates status (`"Imported N icons..."`), and selects the first imported
    icon; (c) re-clicking **Import pack** skips identical icons with zero
    `window.confirm` prompts and announces `"All N icons already in My Icons"`;
    (d) modifying a colliding stored icon prompts once before overwriting (or
    allows keeping existing icons); (e) pack/category filter chips keep `> 100`
    total stored icons cleanly reachable alongside search; (f) closing/aborting
    during async load ignores stale results safely (`REQ-C1` / `VerAC-C1.2`).
- **GREEN:**
  - Implement Starter Icon Packs shelf, pack/source filter control, async load
    guard (`AbortController` / mounted ref), idempotent merge + conflict dialog
    flow, and provenance notice display in `MyIcons029.tsx` using existing
    `.coral-button`, `.coral-field`, and `CoralDialog` primitives.

#### Phase 4: Attribution Notices, Docs & Online Delivery Hygiene

- **Target files:**
  - [THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md)
  - [guidanceContent.ts](../../../../packages/diagram-editor/src/guidanceContent.ts)
  - [GuidanceDialogs.test.tsx](../../../../packages/diagram-editor/test/GuidanceDialogs.test.tsx)
  - [online-delivery.mjs](../../../../scripts/online-delivery.mjs)
  - `scripts/online-delivery.test.mjs`
  - [import-icons.md](../../../../docs/use/how-to/import-icons.md)
  - [capabilities.md](../../../../docs/use/reference/capabilities.md)
- **RED:**
  - Update `GuidanceDialogs.test.tsx` to assert `aboutLicences` includes the
    starter icon pack licenses; update `online-delivery.test.mjs` to assert
    `copyLicenses` / `writeSiteIntegrity` require the `licenses/starter-icons-*`
    files.
- **GREEN:**
  - Add full copyright, license texts (Apache-2.0, CC-BY-4.0, ISC, MIT), and
    Linux Foundation / Kubernetes trademark attribution to
    `packages/diagram-editor/THIRD_PARTY_NOTICES.md`.
  - Update `aboutLicences` in `guidanceContent.ts`, `copyLicenses` and
    `requiredLicenseFiles` in `scripts/online-delivery.mjs`, and concise user
    notes in `import-icons.md` / `capabilities.md`.

#### Phase 5: E2E Save/Reopen & Bundle Isolation Verification

- **Target files:**
  - `e2e/my-icons-starter-packs029.spec.ts` (new)
  - `packages/diagram-editor/test/starterPackIsolation.test.ts` (new)
- **RED & GREEN:**
  - Add `starterPackIsolation.test.ts` (post-build / source-import check)
    asserting `@coral-viz/render` and `@coral-viz/browser` contain zero starter
    pack identifiers/strings and `diagram-editor/dist` keeps pack JSON in lazy
    chunks rather than `assets/index-*.js`.
  - Add Playwright spec `e2e/my-icons-starter-packs029.spec.ts`:
    1. Start clean editor; verify zero starter-pack chunks are fetched on
       initial startup.
    2. Open **More -> My Icons**, click **Import pack** on Kubernetes & Cloud
       Native, confirm lazy chunk loads, icons appear, and re-importing skips
       idempotently.
    3. Place an icon onto the diagram, verify `Ctrl/Cmd+Z` Undo and Redo,
       reload the page to verify IndexedDB persistence, then save `.coral` file.
    4. Open a brand-new Playwright browser context (empty IndexedDB and
       `localStorage`), load the saved `.coral` file, verify the starter icon
       renders on canvas and exports identical SVG with zero network errors.
    5. Repeat placement on a `@diagram infrastructure` (`@coralVersion
       "0.2.14"`) document to verify multi-edition placement.

### 3.3 Blast-Radius Check, Code Review & Verification Matrix

1. **Blast-Radius Check:**
   - `@coral-viz/language` & `@coral-viz/render`: **Zero source changes**;
     verify `packages/render/dist` and `packages/language/dist` gain zero
     starter-pack bytes or runtime dependencies.
   - `@coral-viz/browser`: **Zero source changes**; re-build and verify
     [bundle.test.ts](../../../../packages/browser/test/bundle.test.ts) stays
     `<= 816 KiB` (`835,584` bytes) gzip with zero delta from baseline.
   - `@coral-viz/diagram-editor`: Isolated to `starterPacks/`, `MyIcons029.tsx`,
     `myIcons029.ts`, `useMyIcons029.ts`, `sourceOwnedEdits028.ts` edition
     guard, `guidanceContent.ts`, and `THIRD_PARTY_NOTICES.md`. Verify existing
     [my-icons029.spec.ts](../../../../e2e/my-icons029.spec.ts) and
     [symbolPalette029.test.ts](../../../../packages/diagram-editor/test/symbolPalette029.test.ts)
     remain green.
2. **Pro-Tier Code Review:** Invoke a **Pro-tier** code review subagent across
   the full Slice 50 diff before final verification (checking XSS/SVG admission
   safety, IndexedDB transaction error handling, abort safety, license accuracy,
   and coverage discipline).
3. **Standard-Tier Verification Matrix:** Run all checks via a **Standard-tier**
   subagent after the final edit:

| Check | Scope & Pass Criterion | Command |
| --- | --- | --- |
| Toolchain & build | Node `26.8.2`, clean build of all 6 workspaces | `npm run check:toolchain && npm run build` |
| Starter pack build & tests | All pinned packs generate deterministically and pass `admitSvgArtwork029`, `prepareSvgIconImport029`, `checkSvgIconBounds029` | `node scripts/build-starter-icon-packs.mjs --check && npm test -- scripts/starter-icon-packs.test.mjs` |
| Editor unit & coverage gate | `myIcons029`, `starterPacks`, `MyIcons029`, `sourceOwnedSymbols029`, `GuidanceDialogs` pass; `>= 80%` / `75%` coverage | `npm run test:coverage -w @coral-viz/diagram-editor` |
| Browser ceiling & isolation | `@coral-viz/browser` IIFE `<= 816 KiB` gzip; `0` dynamic imports or starter-pack bytes | `npm test -w @coral-viz/browser` |
| E2E Playwright journeys | `my-icons029.spec.ts`, `my-icons-starter-packs029.spec.ts` (lazy chunk, idempotency, reload, clean-profile `.coral` reopen + SVG export, `0.2.14`) | `npx playwright test e2e/my-icons029.spec.ts e2e/my-icons-starter-packs029.spec.ts` |
| Online delivery & notices | `verifyEditorBuild`, `licenses/starter-icons-*` files, `THIRD_PARTY_NOTICES.md` | `npm test -- scripts/online-delivery.test.mjs && npm run build:online && npm run test:online-delivery:integration` |
| Lint, Markdown & docs | Zero ESLint, markdownlint, link, or capability-truth errors | `npm run lint && npm run lint:md && node scripts/check-markdown-links.mjs && npm run check:docs && npm run test:capability-truth` |

### 3.4 Risks, Rollback, Status Record & Exit Criteria

- **Risks & Mitigations:**
  - *Complex upstream SVGs failing strict admission:* Complex Kubernetes or
    cloud SVGs using `<clipPath>`, `<mask>`, or `> 100` shapes will be rejected
    at build time. Mitigation: SVGO pre-flattening in the pack builder plus
    explicit curated inclusion lists in `upstream-manifest.json`; never weaken
    `admitSvgArtwork029` or `prepareSvgIconImport029`.
  - *Chunk-inlining regression in Vite:* A stray static import could inline pack
    JSON into `assets/index-*.js`. Mitigation: `starterPackIsolation.test.ts`
    fails CI if starter pack IDs appear inside the main editor chunk or
    `@coral-viz/browser`.
  - *Trademark misuse risk:* Including proprietary AWS/Azure/GCP brand marks
    violates vendor redistribution rules. Mitigation: strictly ship permissive
    CNCF/Kubernetes (`Apache-2.0`/`CC-BY-4.0` + LF notice), vendor-neutral
    cloud (`Apache-2.0`/`CC0`), and Lucide/Tabler (`ISC`/`MIT`) primitives.
  - *Coverage gate regression on `useEditorController.ts`:* Per-file `80%`/`75%`
    gate in `vite.config.ts`. Mitigation: keep `useEditorController.ts`
    untouched (or minimal) and place all Slice 50 logic in well-tested pure
    modules.
- **Rollback Plan:** Slice 50 assets and code are additive inside
  `@coral-viz/diagram-editor`, `scripts/`, and `online-delivery.mjs` (plus the
  isolated `prepareLocalSymbol029` edition guard in `sourceOwnedEdits028.ts`).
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
  3. `@coral-viz/browser` remains `<= 816 KiB` gzip (`0`-byte pack leakage) and
     `@coral-viz/render` core adds `0` starter-pack bytes.
  4. `dev/releases/0.2.18/status/slice-50.md` is written and committed cleanly.
