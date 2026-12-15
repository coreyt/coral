# Coral 0.2.20 Release Plan

Status: **Approved (Slice 10 Baseline Frozen, FIX-1)** — active pre-candidate
work runs on branch `dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20`, cut from
`main` (`91603f86`, `docs(roadmap): adopt 0.2.20-0.8.0 workbench strategy,
requirements, and launch plan`) on top of published immutable
**Coral `0.2.18`** (`v0.2.18` / `f14edd1f`). Slice 70 promotes/aligns
`release/0.2.20` (`refs/heads/release/0.2.20`) for exact-SHA `final_candidate=true`
hosted CI per `CLAUDE.md`, `ENG-06`, and [release-policy.json](../../release-policy.json).

## 1. Locked Owner Decisions & Release Objective

Per owner direction (`2026-12-15`), **Coral `0.2.20`** uses **Streamlined
Prework** and closes the `0.2.18` launch-readiness audit alongside Group 1's
remaining capabilities:

1. **Primary `.coral` Save, CLI `.coral.json` Diagnostics & Honest Loss
   Accounting (Slice 20, `REQ-F4`, `REQ-D3`, `T2`, `T3`):**
   - Primary **Save (`Ctrl/Cmd+S`)** on source-owned Coral documents uses
     **permission-aware File System Access API write-back**
     (`showSaveFilePicker` / active `.coral` handle in interactive Chromium)
     with **automatic ordinary `.coral` Blob download fallback** in Firefox,
     Safari, and headless tests (`!window.showSaveFilePicker`,
     `navigator.webdriver` without injected mock, or `SecurityError` /
     `NotAllowedError`; `AbortError` cancels cleanly without download fallback).
   - **Non-source-owned Save & Handle Lifecycle:** Never attach write-back
     handles to foreign (`.mmd`/`.dot`/`.puml`) or `.coral.json` workspace files.
     Clear `activeFileHandle` on opening non-`.coral` files, Mermaid conversion,
     Welcome/example resets, Blank, or deep links. On non-source-owned foreign or
     GraphIR documents, `Ctrl/Cmd+S` preserves original files untouched and
     retains workspace `.coral.json` download/refusal cues; on empty or
     malformed Coral source drafts, `Save` saves exact `.coral` text verbatim.
   - **API & Header Selector Safety:** Keep `@coral-viz/viz` `FileControls`
     strictly backwards-compatible (calling with `document`/`onGetDocument`
     continues downloading `${stem}.coral.json` with zero breaking API changes),
     and expose additive callbacks plus `data-coral-control` attributes so
     `AppHeader.tsx` (`fileControlsHostRef` responsive Load) and
     `visual-system.css` never rely on positional `querySelectorAll('button')[1]`
     or `:nth-of-type` indices.
   - **CLI, MCP & Docs Parity:** Retain **Save Workspace** (`.coral.json`), add
     **Save As** (`.coral`) and **Copy CLI Render Command** (active `--style`,
     `--theme`, `--direction`), teach `coral validate` and `coral render`
     (`svg`/`html`/`txt`/`ascii`) to emit `coral.cli.workspace-json.unsupported`
     on `.coral.json` inputs, classify/expose **semantic**, **layout**, and
     **cosmetic/info** Mermaid conversion omissions transparently across
     `@coral-viz/language`, editor, CLI, and MCP without labeling info-stripped
     conversions `"0 loss"`, migrate `e2e/support/user-journey.ts`
     (`saveDocument` vs `saveWorkspace`) across affected specs, preserve
     `.coral.json` in `docs/use/reference/file-and-export-formats.md`
     (`dev/docs-feature-map.json:16`), and align `save-open-and-recover.md` and
     `07-mermaid-replacement-readiness.md:93`.
2. **Notation-Scoped Drag-and-Drop Stencil Palette V1 (Slice 30, Step 2):**
   - Deliver Step 2 of
     [editor-stencil-palette-and-layout.md](../../designs/editor-stencil-palette-and-layout.md):
     unconditional source-owned stencil catalog derivation (`0.2.8`, `0.2.14`,
     `0.2.17` + `uml-sequence` `participant`/`actor` + `My Icons` + document
     `@symbol`), collapsible wide rail / narrow tabbed dock,
     `application/x-coral-stencil` drop isolated from `handleShellDrop`,
     `SequencePane` drop/click parity, top-level (or `group`-only) fallback over
     non-`group` containers, pin-aware atomic 1-Undo source insertion in
     `sourceOwnedEdits028.ts`, and full keyboard `Enter`/`Space` parity.
   - **Locked drop authoring rule:** Dragging a stencil onto the canvas emits
     **unpinned `@ (x, y)` by default**; **`Shift`-drop** appends **`pinned`**.
   - **Contract & Docs Lock:** Update `docs/use/how-to/place-and-edit-objects.md`
     (keeping `"Properties panel"` for `dev/docs-feature-map.json:8`),
     `scripts/check-docs-structure.mjs:105-112`,
     `scripts/canvas-creation-contract.test.mjs`, `dev/documentation-style.md`,
     a superseding note in `dev/designs/canvas-object-creation.md` (preserving
     Slice 35 historical record), `editor-stencil-palette-and-layout.md:121-122`,
     and `scripts/fixtures/capability-matrix.json`.
3. **Executable Website Samples, Grounded Copy & Lightweight `#8a` Gate
   (Slice 40, `T1`, `REQ-H1`, `#8a`, `ENG-04`):**
   - Wire `process.env.CORAL_CLI_PATH` and CLI Mermaid transpilation +
     `coral validate` checks for all `MERMAID_SAMPLES` into
     `website/scripts/generate-diagrams.mjs`, run freshness/validation in
     `scripts/verify-website.mjs`, update `website/tests/home.spec.mjs:400-405`
     (validating CLI-generated `@diagram` samples instead of forbidding headers),
     remove unqualified `"0 loss"` badges, label the Hero workbench as an
     interactive illustration linked to the live editor, ground BOTH
     `website/compare/index.html` (`Text-first OSS` + Mermaid Chart visual editor)
     and `website/learn/spatial-intent/index.html:123` (plus `home.spec.mjs:454`)
     with exact routing benchmark versions, layout settings, and 12-case scope
     limits, and update copy/visuals for the Stencil Palette and primary `.coral`
     Save.
   - Build `NarrowReadOnlyView0220` as an independent `<800px` responsive shell
     branch bypassing `.coral-app-shell { min-width: 800px }` (`visual-system.css`)
     and `Panel` `minSize` constraints while preserving recovery notices and
     deep links; verify `website/` mobile viewports (`390x844`).
   - Add `playwright.crossBrowser.config.ts`, `e2e/cross-browser-smoke0220.spec.ts`,
     and `npm run test:e2e:cross-browser` in root `package.json` to run local /
     Slice 70 desktop **Firefox + WebKit** `#8a` smoke checks without altering
     `.github/workflows/ci.yml`'s closed 16-job inventory, keeping
     `Firefox`/`Safari`/`Edge` marked `experimental` and `mobile` `unsupported`
     per `ENG-04` and `scripts/capability-truth.test.mjs:212-257`.
4. **Combined Core Diagram Craft Quick Wins & `0.2.21` Revisit Note
   (Slice 50, `REQ-B3`, `REQ-B5`, `REQ-E2`):**
   - **Visual Rendering Craft (presentation layer only; `0` catalog digest
     change; no new WOFF2 fonts beyond the 2 fonts asserted in
     `packages/browser/test/bundle.test.ts:83-93`):** Lift `parrotfishCore.ts`
     container (`line 264`), `k8s` (`line 329`), and rectangle-only icon-badge
     (`lines 696-697`) gates to expand duotone glyphs, style
     `infrastructure`/`architecture`/`bpmn` containers, add provider badge pills,
     and style `@diagram sketch` under `anemone`; fix
     `packages/viz/src/components/SequenceDiagram.tsx:60-61` theme clobbering
     and extend `SequenceTheme` (`sequence.ts:996-1003`) additively (`api-compat`
     safe) for `anemone`/`parrotfish` visual parity while keeping `lowfi`/`hifi`
     monochrome byte-identical.
   - **Layout, Routing & Plain-Text Craft:** Fix `textRenderer/index.ts:24,44-45`
     so pure `layout [direction: ...]` hints do not trigger `text.geometry.ignored`
     or bypass `compactLayout`; enrich `block`/`aiml`/`data-engineering`/`code`
     text labels; lift/guard `spatial.ts:5241-5242` together with
     `batchRouter0211.ts:757,2932,3061` via spatial-grid neighbor checks and
     dedicated self-loop (`source === target`) handling; and expand
     `layoutCorpus0211.test.ts` from 9 to all 13 notations using an explicit
     `prepareSequenceScene028` timeline path for `uml-sequence` (avoiding
     `serialize.ts:1017` spatial-scene rejection). Regenerate `website/` assets
     after Slice 50.
   - **Mandatory `0.2.21` Revisit Note:** Deeper Core Diagram Craft items
     (edition-gated `POLYLINE`/`SPLINES` defaults, clipart-over-text refactors,
     `uml-state` compartments, `validation.rules`, and `enum` literal bodies)
     MUST be revisited in **`0.2.21`** before `0.2.22`.

### Explicit Non-Goals & Deferred Scope

- Official GitHub Action (`#5`, `REQ-F5`), anchor-aligned PR diffs,
  Markdown/VitePress plugins, browser payload splitting (`816 KiB` target), and
  `coral-plan/1` promotion remain in **`0.2.22`**.
- `coral_apply_plan` (`#4`) remains in **`0.2.24`**.
- Saved-source canvas waypoints (`#6`) and primary `Show HN` launch remain in
  **`0.2.26`** (while `0.2.20` prepares the website for targeted technical
  preview; any external repo fork/push awaits explicit owner HITL envelope).
- Frozen saved-source editions `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17` plus
  Language Specification `1.3.0` remain immutable; `0.2.20` makes **zero**
  `.coral` syntax or catalog-digest changes (`packages/render/src/symbols/architecture.ts`
  stays `0` B diff).

## 2. Streamlined Prework Baseline (Slice 10 Triage)

Live baseline checks executed on `/mnt/data/worktrees/dev-0.2.20` at
`91603f86` (`2026-12-15`):

| Area | Check / Observation | Baseline Result | Action in `0.2.20` |
| --- | --- | --- | --- |
| Worktree & Branch | `git worktree add /mnt/data/worktrees/dev-0.2.20 -b dev/0.2.20 main` | Clean at `91603f86` | Commit `dev/ROADMAP.md`, `plan.md` & `status/slice-10.md` in Slice 10; Slice 70 aligns `release/0.2.20` |
| Release Toolchain | `npm run check:toolchain` | **PASS** (`Node 26.8.2`, `npm 12.0.2`) | Retain `24.19.0` minimum runtime & TS `6.0.3` (`ENG-01`) |
| Workspace Build | `npm run build` (`npm ci` at root & `website/`) | **PASS** (all 6 packages + editor built) | Keep fresh candidate builds per slice |
| Dependency Audit | `npm run audit:dependencies` | **PASS** (`0` high/critical, `14` moderate dev/transitive) | Re-verify after all edits in Slice 70 (`ENG-05`) |
| Markdown & Docs | `npm run lint:md`, `npm run check:docs`, `npm run test:capability-truth`, `node --test scripts/canvas-creation-contract.test.mjs` | **PASS** (`208` files `0` issues; `38/38` doc tests; `16/16` capability tests; canvas contract pass) | Update doc & canvas-creation contract tests cleanly in Slice 30 |
| Browser Payload | `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` | **PASS** (`22/22`; IIFE `818.2 KiB`, ESM `818.2 KiB <= 900 KiB`, 2 fonts) | Keep `<= 900 KiB` & 2-font limit; `0 B` from Slice 30; guard Slice 50 growth (`<= +15 KiB`) |
| Website Baseline | `npm run verify:website` | **PASS** (Vite `8.3.6`, 5-route MPA, zero-CDN, a11y + smoke) | Hold `website/package.json` on `^0.2.18` pre-publish (`ETARGET` guard); prove `0.2.20` via `CORAL_CLI_PATH` + packed tarballs |
| Cross-Browser Binaries | Playwright `1.65.0` cache (`~/.cache/ms-playwright/`) | Chromium `1254`, Firefox `1572`, WebKit `2388` present | Add `playwright.crossBrowser.config.ts` & `test:e2e:cross-browser` in Slice 40 (`#8a`) |
| Core Craft Backlog | Audited `ROADMAP.md` backlog | Quick wins scoped to Slice 50 | Record explicit `0.2.21` revisit note across roadmap, plan & verification summary |

## 3. Mod-10 Slice Architecture & Dependency Order

| Slice | Name | Traces To | Primary Scope & Deliverables | Plan / Artifact |
| --- | --- | --- | --- | --- |
| **Slice 10** | Streamlined Prework & Plan Freeze | `ENG-01`, `ENG-06` | Worktree `/mnt/data/worktrees/dev-0.2.20`, dependency/docs/browser/Playwright triage, `0.2.21` revisit note in `dev/ROADMAP.md`, Max-tier reviewed `plan.md` + `status/slice-10.md` commit. | [plan.md](plan.md) |
| **Slice 20** | Primary `.coral` Save, CLI Diagnostics & Honest Loss Accounting | `UN-13`, `UN-06`, `REQ-F4`, `REQ-D3`, `T2`, `T3` | FS Access `.coral` write-back + Blob fallback, non-source-owned & handle lifecycle rules, backward-compatible `FileControls` + `data-coral-control` hooks, `Save As`, `Save Workspace`, `Copy CLI Render Command`, CLI `coral.cli.workspace-json.unsupported`, semantic/layout/cosmetic Mermaid loss classification + banner/CLI/MCP/60-corpus assertions, docs & E2E migration. | [slice-20/plan.md](slice-20/plan.md) |
| **Slice 30** | Notation-Scoped Stencil Palette V1 (Step 2) | `UN-01`, `UN-03`, `UN-05`, `REQ-C1`, `REQ-C2`, `REQ-D2` | Unconditional edition-aware stencil catalog (`participant`/`actor` + `My Icons` + `@symbol`), collapsible `StencilDock`, `application/x-coral-stencil` drop, `SequencePane` & non-`group` fallback, pin-aware 1-Undo `@ (x, y)` / `Shift`-`pinned` helper, keyboard `Enter`/`Space`, `place-and-edit-objects.md` + `canvas-creation-contract.test.mjs` + `check-docs-structure.mjs` + design/style/capability updates. | [slice-30/plan.md](slice-30/plan.md) |
| **Slice 40** | Executable Website Samples, Grounded Copy & `#8a` Gate | `T1`, `REQ-H1`, `#8a`, `ENG-04` | CLI-generated & validated website Mermaid samples (`CORAL_CLI_PATH` + `verify-website.mjs`), `home.spec.mjs` header & copy updates, honest loss badges, Hero illustration label, `/compare/` + `/learn/spatial-intent/` grounding, independent `<800px` `NarrowReadOnlyView0220`, local Firefox + WebKit `test:e2e:cross-browser` smoke, updated capability matrix. | `slice-40/plan.md` |
| **Slice 50** | Core Diagram Craft Quick Wins (`0.2.21` Follow-Up Tracked) | Standing Pillar, `REQ-B3`, `REQ-B5`, `REQ-E2` | Presentation-layer `parrotfishCore` icons/containers/provider badges/`sketch` (`0` digest change, 2-font limit), `SequenceDiagram` + additive `SequenceTheme` parity, `textRenderer` `layout [direction: ...]` fix + enriched labels, `spatial.ts` + `batchRouter0211` spatial-grid & self-loop handling, 13-notation corpus + `prepareSequenceScene028`, website SVG regen. | `slice-50/plan.md` |
| **Slice 60** | Pre-Tag Almost-Escape & Stress Hunt | `almost-escape-hunt`, `ENG-03` | Mine `v0.2.14`–`v0.2.18` commits, draft Max-reviewed `find-a-bug-plan.md`, run non-vacuous adversarial + 2-core constrained probes on real built artifacts & `/tmp` fixtures, fix confirmed defects via TDD + Pro-tier review. | `slice-60/find-a-bug-plan.md` |
| **Slice 70** | Release Hardening, Full Matrix & Candidate Closure | `ENG-01`–`ENG-06`, `release-publish-gate` | Atomic `0.2.20` bump across manifests, `package-lock.json`, runtime constants, `release-version.test.mjs`, `bundle.test.ts:180`, `example-catalog.test.mjs:60`, `ci-workflow.test.mjs`, `ci-path-tier.mjs`, `renderer-candidate.json`/`.mjs`/`.test.mjs` (`publicationAuthorized: false` pre-HITL), `dev/release-policy.json`, docs/website colophons (holding `website/package.json` on `^0.2.18` pre-publish), packed-tarball website parity, full gate matrix, `release/0.2.20` & HITL envelope. | `verification-summary.md` |

```mermaid
flowchart LR
    S10["Slice 10 (Prework & Plan Freeze)"] --> S20["Slice 20 (Primary .coral Save & Honest Loss)"]
    S20 --> S30["Slice 30 (Stencil Palette V1 Step 2)"]
    S30 --> S40["Slice 40 (Website Samples, Copy & #8a)"]
    S40 --> S50["Slice 50 (Core Diagram Craft Quick Wins)"]
    S50 --> S60["Slice 60 (Almost-Escape Hunt)"]
    S60 --> S70["Slice 70 (0.2.20 Hardening & HITL Gate)"]
```

## 4. Governance, Review & Verification Rules

1. **Per-Slice Micro-Loop:** Every feature slice (`20`–`50`) writes a scoped
   `dev/releases/0.2.20/slice-<N>/plan.md` with requirements, blast radius, and
   TDD test strategy, passes a read-only Max-tier (`research`, `Model: "pro"`)
   adversarial design/plan review (at most one `FIX-1` cycle), executes TDD
   RED/GREEN implementation via scoped workers, passes a read-only Pro-tier
   (`research`, `Model: "pro"`) adversarial diff + verification review (`<= 4`
   `FIX-n` cycles) to `APPROVE`, records status in
   `dev/releases/0.2.20/status/slice-<N>.md`, and commits cleanly. Slices `20`
   and `30` execute sequentially on `/mnt/data/worktrees/dev-0.2.20` to avoid
   merge conflicts in `useEditorController.ts` and `AppView.tsx`.
2. **Worktree & Terminology Invariants:** All Coral worktrees stay under
   `/mnt/data/worktrees/`. Prose, docs, UI copy, comments, and commits never use
   retired terminology banned by repository rules (refer to architecture
   diagrams simply as **architecture** or **architecture diagrams**), and
   `website/` remains strictly fork-ready with zero `packages/*` or `dev/*`
   static imports and zero banned competitor phrasing.
3. **Compatibility & Payload Invariants:** All public `@coral-viz/*` APIs are
   strictly additive (`npm run api-compat` green); `0.2.8`–`0.2.17` frozen
   catalog digests and `packages/render/src/symbols/architecture.ts` stay
   unchanged; `@coral-viz/browser` gzip-9 IIFE & ESM remain `<= 900 KiB`
   (`921,600` B) with the exact two bundled WOFF2 font faces.
4. **No Silent Green & HITL Publication Lock:** Every status record cites real
   observed commands and exit codes; unrun cells stay `UNAVAILABLE / NOT RUN`.
   `release/0.2.20`, `main`, tag `v0.2.20`, npm, Pages, GitHub Release, and any
   external website repository fork remain untouched until the owner explicitly
   approves the single Authorization Envelope at the end of Slice 70.
