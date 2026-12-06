# Coral 0.2.18 — Slice 52 Status: Post-Feature Polish & Cross-Surface Craft

Status: **Complete** — implemented on `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` against finalized
[Slice 52 Plan](../slice-52/plan.md) (Max-tier reviewed, `FIX-1` applied at
`d92e46e1`).

## 1. Delivered Scope

1. **Single-Source `website/` Catalog Sync & `--check` Gate (`S52-REQ-1`):**
   - Added [sync-website-catalog.mjs](../../../../scripts/sync-website-catalog.mjs)
     reading `loadExampleCatalog()` (`15` entries across `13` notations,
     bijection-checked against `FLAGSHIP_WEBSITE_ORDER`), generating pure
     Node-safe [generated-catalog.js](../../../../website/src/data/generated-catalog.js)
     and [examples-data.js](../../../../website/src/data/examples-data.js),
     rendering all `15` `website/src/assets/diagrams/example-*.svg` via
     `packages/render/dist/cli.js` (`--style`, `--theme light`, `--direction`),
     and enforcing zero `../../packages` or `../../dev` references in `website/`.
   - Re-exported `ACTIVE_CATALOG_IDS` / `CATALOG_VERSION` from
     `generated-catalog.js` in [links.js](../../../../website/src/data/links.js)
     (with `import.meta.env?.VITE_CORAL_EDITOR_ORIGIN` guard) and
     `CATALOG_EXAMPLES` in
     [diagram-sources.js](../../../../website/src/data/diagram-sources.js).
   - Updated [generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs)
     to pass `--direction`, achieving `15/15` byte-identical SVGs between
     monorepo sync and standalone `website/` regeneration; wired
     [home.spec.mjs](../../../../website/tests/home.spec.mjs) to
     `ACTIVE_CATALOG_IDS.length` and registered `checkWebsiteCatalogParity()` in
     [example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs).
2. **Dark-Mode SVG Preview Parity in `MyIcons029` (`S52-REQ-2`):**
   - Extended non-exported `previewSvgDataUrl029` in
     [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
     for `tint === 'stroke'`, `tint === 'fill'`, and `currentColor` / root
     `color` overrides on dark previews (`#edf1f4`) using attribute-boundary
     lookbehind regexes (`(?<![\w-])`) and inline `style="..."` handling while
     leaving `stop-color` / `none` / `url(...)` and canonical `light` previews
     byte-identical.
3. **Keyboard, Command Palette & `<DeepLinkCue />` Focus Polish (`S52-REQ-3`):**
   - Added `openMyIcons` with full dialog mutual exclusion in
     [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts),
     wired both `commands` (`id: 'my-icons'`, `View`, `transfersFocus: true`)
     and `overflowItems` `'My Icons'` to `openMyIcons`, updated
     `captureModalInvoker`, and forwarded `restoreFocusTo` into `MyIcons029`.
   - Cleared `mermaid-paste` `deepLinkCue` in `handleDslTypeChange` strictly
     after refusal checks; added `Escape` dismissal + exported
     `restoreWorkspaceFocus` in
     [DeepLinkCue.tsx](../../../../packages/diagram-editor/src/components/DeepLinkCue.tsx);
     added guarded cue-unmount focus restoration in
     [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx); updated
     [keyboard-shortcuts.md](../../../../docs/use/reference/keyboard-shortcuts.md).
   - Also fixed pre-existing `WelcomeDialog` gating in
     [panel.test.tsx](../../../../packages/diagram-editor/test/onDeviceModel/panel.test.tsx)
     (`controller.welcome.onClose()` in `open()`/`openWithLayout()`).
4. **One-Shot Viewport Re-Centering on `<DeepLinkCue />` Dismissal (`S52-REQ-4`):**
   - Wired `topCueVisible={Boolean(controller.deepLinkCue)}` from `AppView.tsx`
     to [CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx),
     tracking user camera ownership via memoized `onMoveStart` (`event !== null`)
     and `FloatingToolbar` `onUserViewportInteraction`, resetting per
     `documentKey` inside synchronous `useLayoutEffect`, and firing a one-shot
     `fitView` (`controlSafeFitPadding(..., 24)`, `maxZoom: 1.0`) when
     `.react-flow` expands vertically (`> baseline + 1px`) before user pan/zoom.
5. **Non-Frozen Legacy Cleanup & Frozen Digest Preservation (`S52-REQ-5`):**
   - Cleaned [diagramUtils.ts](../../../../packages/diagram-editor/src/hooks/diagramUtils.ts)
     (`line 717`) and capitalized `"Coral"` in
     [manifest.json](../../../../packages/diagram-editor/third_party/starter-icons/manifest.json)
     (`line 323`).
   - Verified `0` bytes changed in
     [architecture.ts](../../../../packages/render/src/symbols/architecture.ts)
     and refusal code `plantuml.c4.unsupported` intact.

## 2. Review & Verification Summary

- **Max-tier Plan Review:** Passed with `FIX-1` (`d92e46e1`).
- **Pro-tier Code Review:** Caught 1 `useEffect` -> `useLayoutEffect` race in
  `CanvasPane.tsx:489`; fixed and re-verified (`PASS`).
- **Standard-tier Verification Matrix:**
  - `git diff --exit-code packages/render/src/symbols/architecture.ts`: **PASS**
  - `npm run check:toolchain && npm run build && npm run typecheck`: **PASS**
  - `node scripts/sync-website-catalog.mjs --check`,
    `node --test scripts/example-catalog.test.mjs`, and
    `npm run verify:website`: **PASS** (`15` examples / `13` notations, `4/4`
    catalog tests, 5-route MPA smoke + WCAG 2.1 AA)
  - `npm run test:coverage -w @coral-viz/diagram-editor -- --maxWorkers=2`:
    **PASS** (`144/144` files, `2,400` passed / `1` skipped; overall `87.45%`
    Stmts / `80.83%` Branch; `useEditorController.ts` `86.92%` Stmts / `79.57%`
    Branch)
  - Workspace & pack gates: `@coral-viz/language` (`44/44`, `1,716` passed),
    `@coral-viz/render` (`141/141`, `3,170` passed), `@coral-viz/browser`
    (`22/22`, `386` passed, `818.2 KiB <= 900 KiB` gzip-9),
    `build-starter-icon-packs.mjs --check` & `starter-icon-packs.test.mjs`
    (`4/4` passed)
  - Playwright E2E (`slice40-deep-links`, `slice30-layout-overhaul`,
    `my-icons029`, `my-icons-starter-packs029`): **PASS** (`20/20`)
  - Lint, Markdown, links, docs & truth: `npm run lint` (`0` errors),
    `npm run lint:md` (`0` issues), `check-markdown-links.mjs` (PASS),
    `npm run check:docs` (`38/38`), `npm run test:capability-truth` (`16/16`)
