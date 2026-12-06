# Coral 0.2.18 Release Plan

Status: **Draft (Release & Slice Planning)** — active pre-candidate work lives
on branch `dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18`, branched from
released **Coral `0.2.17`** (`origin/main` `f9e918ee`, tag `v0.2.17` /
`795b1d36`). Slice 60 promotes/aligns `release/0.2.18`
(`refs/heads/release/0.2.18`) for exact-SHA `final_candidate=true` CI per
`CLAUDE.md`, `ENG-06`, and `dev/release-policy.json`.

## 1. Objective & Go-To-Market Alignment

Coral `0.2.17` closed and shipped `#1` (deterministic Mermaid-to-Coral
transpiler across 5 families, `60/60` corpus pass), `#2` (standalone `coral`
CLI, verified MCP, reconciled docs), Edition `0.2.17` visual UML State,
Anemone v2 / Parrotfish Classic, and the all-13-notation Plain-Text & ASCII
Renderer (`renderText`).

**Coral `0.2.18`** clears the Group 1 GTM runway ahead of `0.2.20`'s
drag-and-drop stencil palette and Wave 2 (`Show HN`) launch:

1. **Website V1 Completion (In-Repo, Fork-Ready Boundary):** Build the 4
   remaining core sub-routes (`/embed/mcp/`, `/learn/spatial-intent/`,
   `/compare/`, `/examples/`) on top of the bootstrapped standalone Vite home
   page (`website/`, commit `53ed4260`); migrate root `/` off Google Fonts CDN
   to self-hosted WOFF2 fonts with OFL notices; wire `/` nav and CTA links to
   the sub-routes and editor deep-links; configure Vite MPA `rollupOptions.input`;
   declare `@playwright/test` and commit `website/package-lock.json` for true
   fork portability; and keep `website/` strictly decoupled from `packages/*`
   monorepo internals and `online-delivery.mjs` (`build/site`).
2. **Editor Pane, Chrome & Default Zoom Overhaul (Step 1):** Reclaim canvas
   space in `@coral-viz/diagram-editor` per
   [editor-stencil-palette-and-layout.md](../../designs/editor-stencil-palette-and-layout.md)
   (default-collapsed `BottomPanel`, collapsible `26%` `EditorPane`, merged
   `.coral-document-summary`, `44px` `AppHeader`, recalibrated initial
   `fitView` capped at `100%` zoom, blank documents at `100%` zoom).
3. **Deep-Linked Preloaded Examples (`#3`) & Lightweight Cue:** Own the
   shareable URL contract in `@coral-viz/diagram-editor` so website/campaign
   CTAs open pre-pinned flagship diagrams directly (without overwriting unsaved
   recovery data), add a 1-click **"Paste Mermaid -> Convert to Coral"** entry,
   and show a lightweight dismissible status cue instead of a throwaway
   no-toolbar modal.
4. **Curated Starter Icon Packs in `My Icons` (`#7`):** Provide 1-click import
   of licensed Apache-2.0/CC0 starter packs (CNCF/K8s, generic cloud, platform
   primitives wrapping `convert-cloud-icons.mjs`) lazy-loaded exclusively in
   `@coral-viz/diagram-editor` (zero bytes added to `@coral-viz/render` core or
   `@coral-viz/browser`), surviving save/reopen and feeding `0.2.20`'s stencil
   dock.

### Explicit Non-Goals / Deferred Scope

- **Browser payload optimization & code-splitting**
  ([payload-optimization-design-note.md](../../designs/payload-optimization-design-note.md),
  Phases 1–3) remains allocated to **`0.2.22`** alongside `#5` (GitHub Action
  and VitePress/Astro docs plugins) per owner decision (`2026-12-01`). `0.2.18`
  honors the granted `900 KiB` (`921,600`-byte) gzip ceiling exemption for
  `@coral-viz/browser`.
- **Notation-scoped drag-and-drop stencil palette (Step 2)**, **Firefox/Safari
  & `<800px` read-only gate (`#8a`)**, and **website fork + `Show HN` launch**
  remain in **`0.2.20`**.
- **Saved-source editions `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17`** and
  **Language Specification `1.3.0`** remain immutable; `0.2.18` introduces no
  breaking syntax or public API changes.

## 2. Independent Identities, Branching & Toolchain

- **Published baseline:** `0.2.17` (immutable until coordinated `0.2.18`
  candidate kickoff in Slice 60).
- **Target release version:** `0.2.18` across all six workspace packages
  (`@coral-viz/language`, `@coral-viz/render`, `@coral-viz/browser`,
  `@coral-viz/viz`, `@coral-viz/mcp-server`, `@coral-viz/diagram-editor`).
- **Two-stage branch contract:** Pre-candidate development runs on `dev/0.2.18`
  in `/mnt/data/worktrees/dev-0.2.18`. Slice 60 promotes/aligns
  `release/0.2.18` (`refs/heads/release/0.2.18`) alongside
  `dev/releases/0.2.18/renderer-candidate.json`,
  `scripts/renderer-candidate-config.mjs`, `dev/release-policy.json`, and
  `scripts/release-version.test.mjs` before exact-SHA `final_candidate=true`
  CI (matching `0.2.17`).
- **Build runtime:** Node.js `26.8.2`, npm `12.0.2`, TypeScript `6.0.3` (public
  Node types stay on `24.x`; minimum published consumer runtime stays Node.js
  `24.19.0`).
- **External pinned core dependencies:** `@graph-ir/core@0.2.4`,
  `libavoided-js@0.1.3`.
- **Worktree policy:** All Coral worktrees live under `/mnt/data/worktrees/`
  (active: `/mnt/data/worktrees/dev-0.2.18`).

## 3. Model Tier & Harness Routing Convention

All planning, review, and execution roles in this release use **generic
capability tiers** so this plan works identically across every harness used in
this repository:

| Capability Tier | Antigravity (Google / Gemini) | Codex (OpenAI / GPT) | Claude Code (Anthropic / Claude) | Release & Slice Role |
| --- | --- | --- | --- | --- |
| **Max** | Gemini 4 Carbon (`gemini-4-carbon`; subagent `pro`) | GPT-6.2 Astra (`gpt-6.2-astra`) | Claude Fable 5.2 (`claude-fable-5-2`) | Critical release-plan and slice-plan reviews, deep architectural/design audits. |
| **Pro** | Gemini 4 Neon (`gemini-4-neon`; subagent `pro`, or `inherit` if parent >= Pro) | GPT-6.2 Sol (`gpt-6.2-sol`) | Claude Opus 5.5 (`claude-opus-5-5`) | Draft slice plans, code reviews, multi-file refactoring, complex design. |
| **Standard** | Gemini 4 Hydrogen (`gemini-4-hydrogen`; subagent `flash`) | GPT-6.1 Terra (`gpt-6.1-terra`) | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | TDD feature implementation, UI/CSS work, test/verification execution, parallel workers. |
| **Light** | Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`; subagent `flash_lite`) | GPT-6 Luna (`gpt-6-luna`) | Claude Haiku 5.5 (`claude-haiku-5-5`) | Fast classification, inventory sweeps, log/transcript triage, schema extraction. |

*Harness notes:* In Codex, pair **Max**/**Pro** with `reasoning_effort` set to
`xhigh`/`high` (`high`/`medium` for Pro). In Claude Code, `opus`/`sonnet`/
`haiku` map to Pro/Standard/Light, and `claude-opus-5-5` is the Max fallback if
a seat lacks `Fable 5.2` access.

## 4. Part A — Prework (Slices 0–10)

Slices 0–8 are **analysis-only**: each writes durable findings under
`dev/releases/0.2.18/prework/` and **takes no repository action**. Slice 9
synthesizes and scores all proposals for an interactive HITL session; Slice 10
executes only HITL-approved prework and establishes a green baseline before
Slice 20 begins.

| Slice | Name | Scope & Durable Output (`dev/releases/0.2.18/prework/`) | Action Policy |
| --- | --- | --- | --- |
| **Slice 0** | Environment & Project Infra | Confirm `dev/0.2.18` baseline SHA (`6` commits ahead of `f9e918ee`), `/mnt/data/worktrees/dev-0.2.18`, `dev/0.2.18` -> `release/0.2.18` promotion path, Node `26.8.2` / npm `12.0.2` / TS `6.0.3` / Node `24.19.0` floor, `x64`/`arm64` + Linux/macOS/Windows + Chromium/Playwright runner access (flagging missing runner/browser access as a Slice 9 blocker). Output: `slice-00-env-infra.md`. | Write durably; take no action. |
| **Slice 1** | Library & Dependabot Sweep | Audit pending Dependabot PRs, `.github/workflows/*.yml` pinned Action SHAs, root `overrides` (`vitepress` `vite@6.4.5` vs `vite@8.3.5`), `website/package.json` missing lockfile + undeclared `@playwright/test`, and intentional pins (`@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`, TS `6.0.3`, `@types/node` `24.x`, React 18.3/19). Output: `slice-01-libraries.md`. | Write durably; take no action. |
| **Slice 2** | Repo-Wide Cruft Audit | Audit program docs, `dev/`, developer notes, and public docs (`keep`, `deprecate-in-place`, `archive`, `delete`); explicitly triage pre-existing `lint:md` and broken-link debt in `dev/designs/early-market-strategy/*.md`, `website/README.md`, and `dev/templates/*.md`. Output: `slice-02-cruft.md`. | Write durably; take no action. |
| **Slice 3** | Product Docs & Architecture CRUD Drafts | Draft CRUD changes using **temporary IDs** (do not edit authoritative `dev/requirements.md`, `dev/ARCHITECTURE.md`, or `CLAUDE.md` before Slice 9 HITL approval) across User Needs, Requirements, ACs, `budgets-and-ceilings.md`, `supported-diagram-types.md`, `migration-conversion.md`, and stale `CLAUDE.md:14` (`payload management carried from 0.2.17`), allocated to Slices `20`–`60`. Output: `slice-03-product-docs-crud.md`. | Write durably; take no action. |
| **Slice 4** | Architecture Review & Code Alignment | Synthesize Slices 0–3 architecture proposals; review `website/` fork-readiness boundary, coexistence of `website/examples/` vs `scripts/example-catalog.mjs` (`build/site/examples/`), `@coral-viz/diagram-editor` shell/preferences separation, and `My Icons` pack storage/attribution vs `@coral-viz/render`. Output: `slice-04-architecture-review.md`. | Write durably; take no action. |
| **Slice 5** | Testing & Verification Adequacy | Audit traceability (`requirements -> ACs -> tests`) and critical paths: website routes/a11y, editor layout/chrome/zoom, deep-link loading + recovery safety, Mermaid-paste entry, `My Icons` save/reopen, and `<= 900 KiB` (`921,600 B`) owner-approved browser IIFE exemption (`2026-12-03`, `elkjs@0.12.1`, measured `818.2 KiB` gzip-9; zero growth in `@coral-viz/browser` from Slices 50/52/60). Output: `slice-05-testing-adequacy.md`. | Write durably; take no action. |
| **Slice 6** | Stale Documentation Evidence Audit | Review evidence and transcripts for stale User-facing, Developer/SDK, and Contributor docs, including `CLAUDE.md:14`, `docs/use/reference/{capabilities,notations}.md`, `docs/use/how-to/start-from-an-example.md`, architecture terminology, and `website/` version colophon (`0.2.17` -> `0.2.18`). Output: `slice-06-stale-docs.md`. | Write durably; take no action. |
| **Slice 7** | CI/CD & Release Friction Audit | Review `0.2.17` closure evidence and transcripts for build, preflight, `ci-local`, CI matrix, packaging, gitleaks, npm registry, Pages, and `website/` build/lint/verify integration (`eslint.config.mjs`, `ci-local.mjs`, `online-delivery.mjs`); propose pragmatic fixes. Output: `slice-07-cicd-friction.md`. | Write durably; take no action. |
| **Slice 8** | Placeholder | Write `slice-08-placeholder.md` confirming intentional non-allocation; activated only by explicit HITL amendment. | Reserved. |
| **Slice 9** | Prework Synthesis, HITL & Slice 10 Plan | Collect Slices 0–8 and score every proposal: `understood` (`1–5`), `risk` (`1–5`, including postponement risk), `effort` (`XS`/`S`/`M`/`L`/`XL`), `disposition` (`include` / `postpone` / `reject` / `investigate`). Run HITL session, author `slice-10/plan.md`, run **Max-tier** review (up to 4 `FIX-n` cycles), and obtain explicit HITL approval and freeze of `slice-10/plan.md`. Output: `slice-09-synthesis.md` + `slice-10/plan.md`. | HITL decision gate. |
| **Slice 10** | Approved Prework Execution | Execute only HITL-approved prework from Slice 9 (including fixing existing `lint:md` / `check:docs` debt) and verify a green baseline (**hard gate before Slice 20**). | Implements approved prework. |

## 5. Part B — Feature Slices (Mod-10, Starting at 20)

Work already completed on `dev/0.2.18` prior to this slice plan: roadmap/plan
alignment (`85146ca3`), architecture terminology cleanup (`5b53671c`),
standalone Vite website V1 home page `/` (`53ed4260`), and early-market
strategy + payload optimization design docs (`baf64437`).

The remaining `0.2.18` work is partitioned into **five mod-10 feature/closure
slices (`20`–`60`) plus the Slice 52 post-feature polish pass**:

| Slice | Name | GTM Rank | Primary Scope & Boundaries | Draft Plan Path |
| --- | --- | :---: | --- | --- |
| **Slice 20** | Website V1 Sub-Routes & Fork-Ready Completion | — | Build `/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, `/examples/` in `website/`; migrate `/` off Google Fonts CDN to self-hosted WOFF2 + OFL notices; wire `/` nav and CTA links; configure Vite MPA `rollupOptions.input`; add `@playwright/test` + `website/package-lock.json` and directory-route serving in `home.spec.mjs`; enforce strict fork boundary (no private `dev/` imports; clear separation from `build/site/examples/` and `online-delivery.mjs`). | [slice-20/plan.md](slice-20/plan.md) |
| **Slice 30** | Editor Pane, Chrome & Default Zoom Overhaul (Step 1) | — | Implement Step 1 of `editor-stencil-palette-and-layout.md` in `@coral-viz/diagram-editor`: default-collapsed `BottomPanel` (`30px` strip + live error/warning badge), collapsible `EditorPane` (`26%`, `minSize: 220`, `Ctrl/Cmd+B`), `coral.workspace.v1` preference migration in `workspacePreferences.ts`, `.coral-document-summary` preserved inside collapsed bottom strip, `44px` `AppHeader` (`AppHeader.tsx` + `visual-system.css`), post-mount/scene-ready `fitView` (`padding: 0.08`, `maxZoom: 1.0`, `controlSafeFitPadding`), and `100%` zoom for blank documents. | [slice-30/plan.md](slice-30/plan.md) |
| **Slice 40** | Deep-Linked Preloaded Examples & Lightweight Cue | **`#3`** | Own the canonical URL schema (`?example=<id>&catalog=...`, Mermaid-paste entry param, configurable editor origin for `website/` local/CI tests) in `useEditorController.ts`; load pre-pinned flagship diagrams directly without overwriting unsaved recovery data (`hasRecoveryData`); update `exampleCatalog.mjs`/`catalog.json` (`runtimeVersion`, flagship notations, `capability-truth.test.mjs`, `example-catalog.test.mjs`); add 1-click **"Paste Mermaid -> Convert to Coral"** entry and lightweight dismissible cue (no throwaway no-toolbar modal); keep `e2e/slice40-guidance.spec.ts` canary green. | [slice-40/plan.md](slice-40/plan.md) |
| **Slice 50** | Curated Starter Icon Packs in `My Icons` | **`#7`** | Package licensed Apache-2.0/CC0 starter packs (CNCF/K8s, generic cloud, platform primitives) built from pinned upstream sources via `convert-cloud-icons.mjs` + `admitSvgArtwork029`, **lazy-loaded exclusively in `@coral-viz/diagram-editor`** (zero bytes added to `@coral-viz/render` core or `@coral-viz/browser` under its `<= 900 KiB` / `921,600 B` owner-approved exemption, `2026-12-03`, `elkjs@0.12.1`, measured `818.2 KiB` gzip-9); preserve license/trademark attribution (`THIRD_PARTY_NOTICES` / `licenses/`); verify 1-click import, `coral.my-icons` v1 & document `@symbol` save/reopen round-trip, and `0.2.20` stencil-dock readiness. | [slice-50/plan.md](slice-50/plan.md) |
| **Slice 52** | Post-Feature Polish & Cross-Surface Craft | — | Resolve the five Slices 30–50 adversarial review opportunities before Slice 60: single-source `website/` catalog data and SVG previews from `catalog.json` / `scripts/example-catalog.mjs` while keeping `website/` fork-ready; extend `MyIcons029` `previewSvgDataUrl029` dark previews for `tint === 'fill'` and `currentColor` with canonical light previews intact; expose `My Icons` in Command Palette (`Ctrl+K`), add `Escape` dismissal + post-convert focus restoration on `<DeepLinkCue />`, and clear `deepLinkCue` when leaving `'mermaid'` via `handleDslTypeChange`; re-fit `CanvasPane` once on cue dismissal before user pan/zoom; and clean non-frozen legacy comments/capitalization (`diagramUtils.ts:717`, `manifest.json:323`) while leaving frozen `packages/render/src/symbols/architecture.ts:161-214` and `plantuml.c4.unsupported` untouched. | [slice-52/plan.md](slice-52/plan.md) |
| **Slice 60** | Release Hardening, Integration & `0.2.18` Closure | — | Promote/align `release/0.2.18`, bump all 6 workspace packages + `website/` colophon to `0.2.18`, configure `dev/releases/0.2.18/renderer-candidate.json`, `scripts/renderer-candidate-config.mjs`, `dev/release-policy.json`, and `scripts/release-version.test.mjs`; run end-to-end integration + full release gates (`check:toolchain`, `build`, `verify`, `test:e2e`, `test:coverage:gate`, `api-compat`, `check:gitleaks`/`test:gitleaks`, `test:route-robustness`, `test:performance`, `build:online` + `test:online-delivery:integration`, `smoke:consumer`, `check:minimum-runtime`, `test:release-version`, `test:release-closure`, `website/` build+smoke); write `verification-summary.md` & `closure.md`; obtain explicit HITL authorization before tag/npm/Pages/GitHub release. | [slice-60/plan.md](slice-60/plan.md) |

### Slice Dependency Order

```mermaid
flowchart LR
    P["Slices 0–9 (Prework Audits & HITL)"] --> S10["Slice 10 (Approved Prework)"]
    S10 --> S20["Slice 20 (Website V1 Sub-Routes)"]
    S10 --> S30["Slice 30 (Editor Step 1 Layout/Zoom)"]
    S30 --> S40["Slice 40 (#3 Deep-Linked Examples & Mermaid Entry)"]
    S30 --> S50["Slice 50 (#7 Curated My Icons Starter Packs)"]
    S20 --> S40
    S20 --> S52["Slice 52 (Post-Feature Polish & Craft)"]
    S40 --> S52
    S50 --> S52
    S52 --> S60["Slice 60 (Hardening & 0.2.18 Closure)"]
```

Slices 20 and 30 can run in parallel after Slice 10's green baseline. Slice 40
depends on Slice 30's editor chrome/startup layout and shares its URL contract
with Slice 20's CTA links. Slice 50 depends on Slice 30's editor baseline and
can run in parallel with Slice 40. Slice 52 consolidates cross-surface polish
across Slices 20, 30, 40, and 50 before Slice 60 candidate kickoff.

## 6. Planning, Execution & Release Governance

1. **Release Plan Review (Part B Gate):** This plan is critically reviewed by a
   **Max-tier** subagent. Valid findings are fixed in at most **one `FIX-1`
   cycle** and re-verified before committing.
2. **Draft Slice Plans (Part C Gate):** A **Pro-tier** subagent authors each
   draft slice plan (`slice-20/plan.md` through `slice-60/plan.md`). Every
   draft must include a **Slice Prep** section (goals, proposed local User
   Needs/Requirements/ACs, architecture read & fit check, draft design,
   challenging aspects + web-research approaches, revised design draft, and
   prerequisite work surfaced for the next reviewer) plus the full actionable
   slice plan.
3. **Slice Execution & Verification Protocol (`dev/templates/slice-execution-prompt.md`):**
   Before implementing any feature slice (`20`–`60`), reconcile
   `slice-<N>/plan.md` against the current tree, run a **Max-tier** critical
   plan review (max 1 `FIX-1` cycle) and **Max-tier** design review for any
   design changes, implement via TDD (RED/GREEN) with **Pro-tier** code review
   and **Standard-tier** test/verification subagents (invoked directly via
   harness-native subagents, never through Steward/Orchestrator/external
   orchestration MCP tools), and record a durable status report under
   `dev/releases/0.2.18/status/slice-<N>.md`.
4. **HITL Source Notation Gate (`CLAUDE.md`, `ENG-06`):** Any change affecting
   Coral source syntax, `@symbol` canonical printing/spellings, or diagnostics
   requires a before/after human HITL review before implementation.
5. **Verification & Pre-Commit Checks:** Every commit touching `plan.md` must
   pass `./node_modules/.bin/markdownlint-cli2 --no-globs
   dev/releases/0.2.18/plan.md` and `node scripts/check-markdown-links.mjs`
   with zero errors on `plan.md`. Prior to Slice 60 release closure, the branch
   must pass the full `ENG-01`/`ENG-03`/`ENG-05` suite: `npm run
   check:toolchain`, `npm run build`, `npm run verify`, `npm run test:e2e`,
   `npm run test:coverage:gate`, `npm run api-compat`, `npm run
   check:gitleaks`, `npm run test:gitleaks`, `npm run test:route-robustness`,
   `npm run test:performance`, `npm run build:online`, `npm run
   test:online-delivery:integration`, `npm run smoke:consumer`, `npm run
   check:minimum-runtime`, `npm run test:release-version`, `npm run
   test:release-closure`, browser bundle ceiling (`<= 900 KiB` / `921,600 B`
   owner-approved exemption, `2026-12-03`, `elkjs@0.12.1`, measured `818.2 KiB`
   gzip-9; zero growth in `@coral-viz/browser` from Slices 50/52/60), and
   `website/` standalone build + Playwright smoke.
