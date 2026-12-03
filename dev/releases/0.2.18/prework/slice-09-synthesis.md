# Coral 0.2.18 Prework — Slice 9: Synthesis, Scoring & HITL Decisions

Status: **HITL Decisions Locked (`2026-12-02`) — Ready for Slice 10 Review** —
written on `dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` (`HEAD` `2171306c`,
`6` commits ahead of `origin/main` `f9e918ee`). Authoritative docs (`CLAUDE.md`,
`dev/requirements*`, `dev/ARCHITECTURE.md`) remain unmodified pending Max-tier
review of [Slice 10 Plan](../slice-10/plan.md) and Slice 10 execution.

## 1. Executive Summary & Decision Packages

Auditing all nine prework inputs
([Slice 0](slice-00-env-infra.md) through [Slice 8](slice-08-placeholder.md))
surfaces **`103` raw proposals** across `P0`–`P7` and **`0` in `P8`** (Slice 8
remains an inactive placeholder unless activated by HITL):

- **Source counts (`103`):** `P0` (`6`), `P1` (`8`), `P2` (`14`), `P3` (`24`),
  `P4` (`21`), `P5` (`12`), `P6` (`12`), `P7` (`6`), `P8` (`0`).
- **Disposition summary (post-HITL `2026-12-02`):** `95` active execution
  proposals (`include` across Slices `10`–`60`, reflecting `H3 = Option B`
  pulling `P1-03` and `P1-04` into Slice 10), `6` zero-edit baseline retention
  locks (`include` in `Slice 9 record`), `2` deferred items (`postpone` to
  `0.2.20+`: `P0-02`, `P0-04`), `0` `reject`, and `0` `investigate`.
- **Cross-slice deduplication:** `103` overlapping raw items consolidate cleanly
  into **`14` Decision Packages (`D01`–`D14`)**, assigning one clear owner per
  artifact for [Slice 10 execution](../slice-10/plan.md) and Slices 20–60
  feature delivery.

| Package | Decision Package Title | Target Slice | Consolidated Proposal IDs (Count) | Notes & HITL Link |
| --- | --- | :---: | --- | --- |
| `D01` | Markdown lint, link & strategy cruft cleanup | `Slice 10` | `P2-01`, `P2-02`, `P2-03`, `P2-04`, `P2-06`, `P2-07`, `P2-08`, `P5-01`, `P7-01` (`9`) | Clears `469` `lint:md` + `105` link errors; `H2` Option A |
| `D02` | Targeted dependency, Actions & audit hygiene | `Slice 10` | `P1-01`, `P1-02`, `P1-07`, `P1-08`, `P4-09` (`5`) | `viz` `libavoided-js`, Actions `v7.1.0`, `audit`; `H3` Option B |
| `D03` | `website/` boundary, 16th CI job & branch push | `Slice 10` | `P0-01`, `P0-05`, `P7-04` (`3`) | `verify:website`, 16th `website` CI job, push `dev/0.2.18`; `H1` Option B, `H5` Option A |
| `D04` | Lockfile, consumer & release-script guards | `Slice 10` | `P5-02`, `P7-02`, `P7-03`, `P7-05` (`4`) | Traceability, `@types/node` lock, `0.2.17+` predicates |
| `D05` | Baseline program, requirements & SDK docs sync | `Slice 10` | `P2-05`, `P2-11`, `P3-01`–`P3-05`, `P4-10`, `P6-01`–`P6-07` (`15`) | Reconciles `0.2.17` truth + `CLAUDE.md:14`; `H4` Option A |
| `D06` | `dev/ARCHITECTURE.md` `0.2.17` baseline & wrap | `Slice 10` | `P3-06`, `P4-01`, `P4-02`, `P4-03` (`4`) | Updates `0.2.9 -> 0.2.17`, `renderText`, `<= 80` cols; `H4` Option A |
| `D07` | Website V1 sub-routes, WOFF2 & fork readiness | `Slice 20` | `P1-05` (rem.), `P3-07`–`P3-10`, `P4-04`, `P4-11`, `P4-12`, `P5-03`, `P5-04`, `P6-08` (`11`) | `5`-route MPA, Fontsource WOFF2, `@axe-core/playwright`; `H1` Option B |
| `D08` | Editor Step 1 chrome, panes & bounded fit | `Slice 30` | `P3-11`–`P3-13`, `P4-05`, `P4-13`–`P4-15`, `P5-05`, `P5-06`, `P6-09` (`10`) | `44px` header, `30px` strip, `26%` source, `<= 100%` fit |
| `D09` | Allowlisted deep links, recovery & Mermaid paste | `Slice 40` | `P3-14`–`P3-17`, `P4-06`, `P4-16`, `P4-17`, `P5-07`, `P5-08`, `P6-10` (`10`) | `deepLink.ts`, `DeepLinkCue`, `15`-entry catalog |
| `D10` | Curated `My Icons` packs & edition guard | `Slice 50` | `P3-18`–`P3-21`, `P4-07`, `P4-18`–`P4-20`, `P5-09`, `P5-10`, `P6-11` (`11`) | Lazy packs, `0.2.14`/`0.2.17` guard, `<= 816 KiB` safe |
| `D11` | `0.2.18` candidate hardening & release closure | `Slice 60` | `P0-03`, `P0-06`, `P3-22`–`P3-24`, `P4-08`, `P4-21`, `P5-11`, `P5-12`, `P6-12`, `P7-06` (`11`) | `release/0.2.18` promotion, `VAC`, `test:performance`, 16-job CI |
| `D12` | Retained baseline guardrails & non-cruft keeps | `Slice 9 record` | `P1-06`, `P2-09`, `P2-10`, `P2-12`, `P2-13`, `P2-14` (`6`) | Zero-edit retention locks (`overrides`, fixtures, `docs/`) |
| `D13` | Dependabot npm dev & prod package rollups | `Slice 10` | `P1-03`, `P1-04` (`2`) | Pulled into Slice 10 (`H3` Option B); `@types/node@24.13.5` kept |
| `D14` | Multi-browser & extra OS/arch runner matrix | `Postpone to 0.2.20+` | `P0-02`, `P0-04` (`2`) | Chromium + 3-OS CI accepted for `0.2.18`; `H5` Option A |

### Key Deduplications & Cross-Slice Ownership Locks

- **`CLAUDE.md:14` (`P2-11` / `P3-01` / `P4-10` / `P6-01`):** Delete the stale
  `0.2.17` payload-management carryover phrase once in **Slice 10** (moving
  payload optimization to `0.2.22`, superseding the duplicate task in
  [slice-60/plan.md](../slice-60/plan.md)), while keeping
  [dev/releases/0.2.17/closure.md](../../0.2.17/closure.md) immutable.
  [Slice 60](../slice-60/plan.md) updates `CLAUDE.md` only for the `0.2.18`
  version bump (`P3-24`, `P6-12`).
- **`website/` CI & lockfile ownership (`P0-01` / `P1-05` / `P7-04` / `P4-21`
  / `P5-11`):** Under locked **`H1` Option B**, **Slice 10** (`D03`) expands
  `.github/workflows/ci.yml`, `CLOSED_JOBS` (`scripts/ci-final-candidate.mjs`
  & `scripts/ci-workflow.test.mjs`), [dev/release-policy.json](../../../release-policy.json),
  and [scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs)
  for a **16th required CI job (`website`)**, pulls minimal `@playwright/test`
  declaration in `website/package.json` + initial `website/package-lock.json`
  generation into Slice 10 so the 16th job passes immediately on `dev/0.2.18`,
  hardens `eslint.config.mjs`, `website/.gitignore`, and `online-delivery.mjs`
  (`forbiddenRoots`), and adds root `npm run verify:website`. **Slice 20**
  (`D07`, remaining `P1-05`, `P4-11`) adds the 4 sub-routes, Fontsource WOFF2,
  `@axe-core/playwright`, and upgraded MPA smoke tests (refreshing
  `website/package-lock.json`); **Slice 60** (`D11`, `P5-11`, `P4-21`)
  validates packed `0.2.18` diagram parity and executes the 16-job CI proof.
- **Canonical editor origin env var (`Slice 20` vs `Slice 40`):** Per
  [Slice 4](slice-04-architecture-review.md) and locked `B1`, standardize on
  **`VITE_CORAL_EDITOR_ORIGIN`** in `website/src/data/links.js` (already
  aligned in [Slice 20](../slice-20/plan.md) and
  [Slice 40](../slice-40/plan.md)).
- **`capability-matrix.json` phased updates (`P6-03` / `P4-17`):** Slice 10
  (`D05`) reconciles `boundary-network`, `platform-voice-input`,
  `notation-uml-sequence`, and initial `my-icons` boundaries; Slice 40 (`D09`)
  adds `notation-block`, `notation-infrastructure`, `notation-uml-state`, and
  `10 -> 13` catalog parity (`P4-17`); Slice 50 (`D10`) updates `my-icons`
  starter-pack evidence.
- **Composite Slice 10 wrappers (`P4-10`, `P6-07`):** `P4-10` spans `D01`,
  `D02`, and `D05`, and `P6-07` pairs `06-handoff-website-0.2.18-and-wave1.md`
  with `dev/ROADMAP.md`; both execute once without duplicate edits.

---

## 2. Full Proposal Scoring Ledger (`103` Proposals)

Scoring rubric used across all `103` proposals (`P0-01`..`P7-06`):

- **`Understood (1–5)`:** `5` = exact files, lines, and command outputs
  verified in Slices 0–7; `4` = clear scope with minor TDD or HITL detail left
  to confirm (`H1`–`H5` or UI/catalog design).
- **`Risk Inc / Postp (1–5)` (`I / P`):** `I` = regression risk if included
  (`1` negligible, `2` low bounded, `3` moderate code/UI/release coupling);
  `P` = risk if postponed (`1` negligible, `2` low debt, `3` moderate drift,
  `4` high GTM/AC/UX gap, `5` CI/build/release/security blocker).
- **`Effort (XS–XL)`:** Preserved from Slices 0–7 (`XS` <= 1h, `S` <= 0.5d,
  `M` 0.5–2d, `L` 2–4d, `XL` > 4d).
- **`Recommended Disposition`:** Normalized strictly to `include`, `postpone`,
  `reject`, or `investigate`.

| ID | Decision Group | Target Slice | Understood (1–5) | Risk Inc / Postp (1–5) | Effort (XS–XL) | Recommended Disposition | Summary |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `P0-01` | `D03` | `Slice 10` | 5 | `2 / 5` | S | `include` | Bootstrap `website/package.json` (`@playwright/test`) + lockfile, `verify:website`, and 16th `website` CI job (`H1` Option B). |
| `P0-02` | `D14` | `Postpone to 0.2.20+` | 5 | `1 / 1` | XS | `postpone` | Accept Chromium-only Playwright matrix in `0.2.18`; keep Firefox/Safari `#8a` in `0.2.20`. |
| `P0-03` | `D11` | `Slice 60` | 5 | `1 / 3` | XS | `include` | Run Slice 60 `test:performance` locally (`workers: 1`) and record host specs (`H5`). |
| `P0-04` | `D14` | `Postpone to 0.2.20+` | 5 | `1 / 1` | XS | `postpone` | Keep 3-OS CI (`ubuntu-latest`, `macos-15`, `windows-latest`); defer arm64 runners. |
| `P0-05` | `D03` | `Slice 10` | 5 | `1 / 3` | XS | `include` | Push `dev/0.2.18` (`6` commits ahead) to `origin` after Slice 10 green baseline (`H5`). |
| `P0-06` | `D11` | `Slice 60` | 5 | `1 / 5` | XS | `include` | Keep `0.2.17` release pins frozen until Slice 60 promotion checklist updates them. |
| `P1-01` | `D02` | `Slice 10` | 5 | `1 / 3` | XS | `include` | Bump `@coral-viz/viz` `libavoided-js` `0.1.2 -> 0.1.3` + `THIRD_PARTY_NOTICES.md`. |
| `P1-02` | `D02` | `Slice 10` | 5 | `1 / 2` | XS | `include` | Bump `setup-node`/`setup-python` to `v7.1.0` + `workflow-policy.mjs`; close stale PRs. |
| `P1-03` | `D13` | `Slice 10` | 4 | `3 / 2` | M | `include` | Apply 12-pkg dev rollup (`2d26b96c3c`) + `jsdom@30.1.3` (`H3` Option B; keep `@types/node@24.13.5`). |
| `P1-04` | `D13` | `Slice 10` | 4 | `3 / 2` | M | `include` | Apply 6-pkg prod rollup (`3e0acad195`, incl. `elkjs@0.12.1`, `react-resizable-panels@4.24.1`) + delta (`H3` Option B). |
| `P1-05` | `D07` | `Slice 10 / 20` | 5 | `1 / 5` | S | `include` | Slice 10 bootstraps `@playwright/test` + `website/package-lock.json` (`H1` Option B); Slice 20 adds fonts, axe & MPA tests. |
| `P1-06` | `D12` | `Slice 9 record` | 5 | `1 / 5` | XS | `include` | Retain all 7 root `overrides` (`vite@6.4.5`, `ajv@6.15.0`, security floors) as-is. |
| `P1-07` | `D02` | `Slice 10` | 5 | `1 / 2` | XS | `include` | Add `"engines": { "node": ">=24.19.0" }` to `packages/tree-sitter-coral/package.json`. |
| `P1-08` | `D02` | `Slice 10` | 5 | `1 / 5` | XS | `include` | Run live `npm run audit:dependencies` in Slice 10 after manifest edits (`ENG-05`). |
| `P2-01` | `D01` | `Slice 10` | 5 | `1 / 4` | XS | `include` | Fix 2 `MD013` wrap errors in `website/README.md` lines `3` and `5`. |
| `P2-02` | `D01` | `Slice 10` | 5 | `1 / 5` | S | `include` | Fix in place `377` lint + `42` broken links in `early-market-strategy/{01,02,04}` (`H2`). |
| `P2-03` | `D01` | `Slice 10` | 5 | `1 / 4` | XS | `include` | Fix `06-handoff-website-0.2.18-and-wave1.md` `MD013` (`3`), `.worktrees/`, `0.2.18` note. |
| `P2-04` | `D01` | `Slice 10` | 5 | `1 / 5` | S | `include` | Remediate `03-website-mockup-evaluation-guide.md` (`87` lint, `63` links) via `H2` choice. |
| `P2-05` | `D05` | `Slice 10` | 5 | `1 / 3` | XS | `include` | Fix `dev/README.md:3` stale `0.2.12` pointer to delegate to `PLAN.md` + `0.2.18/plan.md`. |
| `P2-06` | `D01` | `Slice 10` | 5 | `1 / 2` | XS | `include` | Remove dead `release-0.2.4-closure.md` + clean `mcp-server` override in `.markdownlint-cli2.jsonc`. |
| `P2-07` | `D01` | `Slice 10` | 5 | `1 / 2` | XS | `include` | Delete 2 `.ts.bak` backups + update `anemone-v2-design-language.md:4-6`; keep tokens JSON. |
| `P2-08` | `D01` | `Slice 10` | 5 | `1 / 2` | XS | `include` | Mark `node-26-upgrade.md` and `proposed-*.md` design headers historical/superseded. |
| `P2-09` | `D12` | `Slice 9 record` | 5 | `1 / 1` | XS | `include` | Keep already-labeled historical design records (`pwa-lifecycle.md`, etc.) unchanged. |
| `P2-10` | `D12` | `Slice 9 record` | 5 | `1 / 3` | XS | `include` | Keep `anemone-v2/mockups/` (corpus-bound) and completed R&D evidence/log artifacts. |
| `P2-11` | `D05` | `Slice 10` | 5 | `1 / 4` | XS | `include` | Reconcile `CLAUDE.md:14`, `README.md:14`, `dev/ROADMAP.md` (with `P3-01`, `P6-04`, `P6-07`). |
| `P2-12` | `D12` | `Slice 9 record` | 5 | `1 / 1` | XS | `include` | Keep active release-governance templates under `dev/templates/` unchanged. |
| `P2-13` | `D12` | `Slice 9 record` | 5 | `1 / 1` | XS | `include` | Keep `crosswalk.md`, `language-specification-1.2.0.md` redirect, and `docs/` unchanged. |
| `P2-14` | `D12` | `Slice 9 record` | 5 | `1 / 1` | XS | `include` | Keep gitignored `website/dist/` local Vite output directory (not repo cruft). |
| `P3-01` | `D05` | `Slice 10` | 5 | `1 / 4` | XS | `include` | Update `CLAUDE.md:14` (`0.2.22` payload) + `ENG-06` two-stage branches (bump in Slice 60). |
| `P3-02` | `D05` | `Slice 10` | 5 | `1 / 3` | XS | `include` | Update `dev/requirements.md` + `REQ-A1` (`0.2.8, 0.2.9, 0.2.14, 0.2.17` editions, 13 notations). |
| `P3-03` | `D05` | `Slice 10` | 5 | `1 / 3` | S | `include` | Update `supported-diagram-types.md` + `UN-05` (`infrastructure`, Crow's Foot `erd`, `uml-state`). |
| `P3-04` | `D05` | `Slice 10` | 5 | `1 / 3` | S | `include` | Rename/update `UN-10` + `REQ-E2` to `renderText` across 13 notations; drop `0.2.8` rules. |
| `P3-05` | `D05` | `Slice 10` | 5 | `1 / 3` | S | `include` | Update `UN-06`/`UN-09`, `REQ-D3`/`F3`, `migration-conversion.md` for Mermaid transpiler & CLI. |
| `P3-06` | `D06` | `Slice 10` | 5 | `2 / 4` | M | `include` | Update `dev/ARCHITECTURE.md` (`0.2.9 -> 0.2.17` baseline, `Plain-text`, pkg boundaries). |
| `P3-07` | `D07` | `Slice 20` | 5 | `1 / 4` | S | `include` | Create Tier 1 `DRAFT-UN-13` (`VAC-13.1`, `VAC-13.2`) for website discovery & mobile view. |
| `P3-08` | `D07` | `Slice 20` | 5 | `1 / 4` | S | `include` | Create Tier 2 `DRAFT-REQ-H2` (`H2.1`–`H2.4`) for 5-route MPA, WOFF2, a11y, channel truth. |
| `P3-09` | `D07` | `Slice 20` | 5 | `1 / 4` | XS | `include` | Update `ENG-01`/`03`/`05` + `budgets-and-ceilings.md` for standalone `website/` & OFL 1.1. |
| `P3-10` | `D07` | `Slice 20` | 5 | `1 / 3` | S | `include` | Add `DRAFT-ARCH-04` (`## Standalone website surface`) to `dev/ARCHITECTURE.md`. |
| `P3-11` | `D08` | `Slice 30` | 5 | `1 / 3` | S | `include` | Update Tier 1 `UN-01`/`UN-04`/`UN-12` for Step 1 chrome, collapsible source & `<= 100%` fit. |
| `P3-12` | `D08` | `Slice 30` | 4 | `2 / 4` | S | `include` | Create `DRAFT-REQ-WS1` (`WS1.1`–`WS1.4`) for `44px` header, `30px` strip, `26%` pane, fit. |
| `P3-13` | `D08` | `Slice 30` | 5 | `1 / 3` | S | `include` | Update `dev/ARCHITECTURE.md` (`DRAFT-ARCH-05`) for Step 1 editor assembly & framing. |
| `P3-14` | `D09` | `Slice 40` | 5 | `1 / 3` | S | `include` | Update `UN-01`/`UN-06`/`UN-07`/`UN-12` for direct deep links, recovery safety & Mermaid paste. |
| `P3-15` | `D09` | `Slice 40` | 4 | `2 / 4` | S | `include` | Create `DRAFT-REQ-A4` (`A4.1`–`A4.3`) allowlist startup, recovery arbitration & `DeepLinkCue`. |
| `P3-16` | `D09` | `Slice 40` | 5 | `1 / 3` | XS | `include` | Update `REQ-D1`/`D3` + `migration-conversion.md` for 15-entry catalog & `?entry=mermaid-paste`. |
| `P3-17` | `D09` | `Slice 40` | 5 | `1 / 3` | S | `include` | Update `dev/ARCHITECTURE.md` (`DRAFT-ARCH-06`) for deep links & 15-entry/13-notation catalog. |
| `P3-18` | `D10` | `Slice 50` | 5 | `1 / 3` | XS | `include` | Update `UN-05` (`VAC-05.3`) for curated `My Icons` starter packs & clean-profile portability. |
| `P3-19` | `D10` | `Slice 50` | 4 | `2 / 4` | S | `include` | Update `REQ-D2`/`F1` + `budgets-and-ceilings.md` for starter packs, `0.2.14`/`0.2.17` & lazy load. |
| `P3-20` | `D10` | `Slice 50` | 5 | `1 / 4` | XS | `include` | Update `ENG-02`/`ENG-05` for pinned offline icon snapshots, permissive licenses & trademarks. |
| `P3-21` | `D10` | `Slice 50` | 5 | `1 / 3` | S | `include` | Update `dev/ARCHITECTURE.md` (`DRAFT-ARCH-07`) for `My Icons` pack isolation & edition fix. |
| `P3-22` | `D11` | `Slice 60` | 5 | `1 / 4` | XS | `include` | Update `UN-08` + `REQ-H1` (`VerAC-H1.2`) for `0.2.18` cross-surface E2E & truth parity. |
| `P3-23` | `D11` | `Slice 60` | 5 | `2 / 5` | S | `include` | Update `ENG-01`–`03`/`06` for atomic `0.2.18` bump, `@types/node` guard & two-stage HITL. |
| `P3-24` | `D11` | `Slice 60` | 5 | `1 / 3` | S | `include` | Update `dev/ARCHITECTURE.md` (`DRAFT-ARCH-08`) + `CLAUDE.md` `0.2.18` release closure. |
| `P4-01` | `D06` | `Slice 10` | 5 | `1 / 3` | S | `include` | Reconcile `dev/ARCHITECTURE.md` `0.2.9 -> 0.2.17` (13 notations, Mermaid transpiler, CLI, AI). |
| `P4-02` | `D06` | `Slice 10` | 5 | `1 / 3` | S | `include` | Rename `Character` section to `Plain-text and ASCII output`; replace `0.2.8` with `textRenderer`. |
| `P4-03` | `D06` | `Slice 10` | 5 | `1 / 2` | XS | `include` | Wrap `dev/ARCHITECTURE.md` `<= 80` chars and retire its `MD013` override in `.markdownlint-cli2.jsonc`. |
| `P4-04` | `D07` | `Slice 20` | 5 | `1 / 4` | S | `include` | Document `## Standalone website surface` in `ARCHITECTURE.md`; lock `VITE_CORAL_EDITOR_ORIGIN`. |
| `P4-05` | `D08` | `Slice 30` | 5 | `1 / 3` | S | `include` | Update `ARCHITECTURE.md` **Editor assembly** for Step 1 chrome, 9-key prefs & viewport fit. |
| `P4-06` | `D09` | `Slice 40` | 5 | `1 / 3` | S | `include` | Update `ARCHITECTURE.md` catalog/startup: drop `WelcomeDialog`-always rule; add `deepLink.ts`. |
| `P4-07` | `D10` | `Slice 50` | 5 | `1 / 3` | S | `include` | Update `ARCHITECTURE.md` boundaries for lazy `starterPacks/`, quota errors & `sourceOwnedEdits028`. |
| `P4-08` | `D11` | `Slice 60` | 5 | `1 / 4` | S | `include` | Update `ARCHITECTURE.md` release baseline to `0.2.18` (`dev/` -> `release/` SHA promotion). |
| `P4-09` | `D02` | `Slice 10` | 5 | `1 / 3` | XS | `include` | Align `viz` `libavoided-js` `0.1.3`, `THIRD_PARTY_NOTICES.md`, `tree-sitter-coral` `engines.node`. |
| `P4-10` | `D05` | `Slice 10` | 5 | `2 / 4` | M | `include` | Composite Slice 10 infra/cruft/docs sync (`Actions v7.1`, `.ts.bak`, `lint:md`, `CLAUDE.md:14`). |
| `P4-11` | `D07` | `Slice 20` | 5 | `2 / 5` | M | `include` | Pin `website/` tooling/fonts, commit lockfile, 5-route MPA, WOFF2/OFL, upgraded smoke tests. |
| `P4-12` | `D07` | `Slice 20` | 5 | `2 / 4` | M | `include` | Move SVGs to `website/src/assets/diagrams/`, centralize `links.js` (`VITE_CORAL_EDITOR_ORIGIN`), fix `/`. |
| `P4-13` | `D08` | `Slice 30` | 5 | `2 / 4` | S | `include` | Update `workspacePreferences.ts` defaults (`26%`, collapsed bottom) + 8-to-9-key migration. |
| `P4-14` | `D08` | `Slice 30` | 4 | `3 / 4` | M | `include` | Update `AppView`, `useEditorController`, `AppHeader` (`44px`), `BottomPanel` (`30px`) & collapse guards. |
| `P4-15` | `D08` | `Slice 30` | 4 | `3 / 4` | M | `include` | Wire `fitViewOnLoad` + `documentKey`, add `<CanvasViewportController />` (`maxZoom: 1.0`), `Style` pad. |
| `P4-16` | `D09` | `Slice 40` | 4 | `3 / 4` | M | `include` | Extract `deepLink.ts` + `DeepLinkCue.tsx`; gate `recoverySettled` startup without bloating controller. |
| `P4-17` | `D09` | `Slice 40` | 5 | `2 / 4` | M | `include` | Expand `catalog.json` to 15 entries / 13 notations, pre-pin `order-service.coral`, update scripts. |
| `P4-18` | `D10` | `Slice 50` | 5 | `1 / 5` | XS | `include` | Guard `pinSourceOwnedEdition029` in `sourceOwnedEdits028.ts` for `0.2.14` & `0.2.17` docs. |
| `P4-19` | `D10` | `Slice 50` | 4 | `3 / 4` | M | `include` | Upgrade `convert-cloud-icons.mjs` (SVGO + admission) + build 3 offline permissive starter packs. |
| `P4-20` | `D10` | `Slice 50` | 4 | `3 / 5` | L | `include` | Add lazy `starterPacks/` import (`<= 816 KiB` safe), typed `16 MiB` quota errors & pack notices. |
| `P4-21` | `D11` | `Slice 60` | 5 | `3 / 5` | M | `include` | Atomic `0.2.18` version alignment, lockfile/tarball verification & apply `H1` `website/` gate. |
| `P5-01` | `D01` | `Slice 10` | 5 | `1 / 5` | S | `include` | Clear repo-wide `lint:md` debt and confirm Chromium Playwright runner as Slice 20/30 gate. |
| `P5-02` | `D04` | `Slice 10` | 4 | `2 / 3` | S | `include` | Reconcile `S20..S60` IDs and add `scripts/requirements-traceability.test.mjs` (`REQ`/`VerAC` check). |
| `P5-03` | `D07` | `Slice 20` | 5 | `2 / 5` | M | `include` | Upgrade `website/tests/home.spec.mjs`: 5 routes, `301` routing, 0 CDN, `390x844`, WCAG 2.1 AA. |
| `P5-04` | `D07` | `Slice 20` | 5 | `1 / 4` | S | `include` | Verify zero `packages/`/`dev/` imports in `website/`, banned phrasing checks & isolated fork `npm ci`. |
| `P5-05` | `D08` | `Slice 30` | 5 | `2 / 4` | M | `include` | Add unit/component tests for 9-key prefs, drag-collapse guard, `parseErrors` badge & `FIT_VIEW_OPTIONS`. |
| `P5-06` | `D08` | `Slice 30` | 5 | `2 / 4` | M | `include` | Add `e2e/slice30-layout-overhaul.spec.ts` (`800x600`..`1440x900`), `12`-Tab & `2x` text scale. |
| `P5-07` | `D09` | `Slice 40` | 5 | `2 / 4` | M | `include` | Unit-test `deepLink.ts`, `DeepLinkCue`, `recoverySettled` startup, `order-service.coral` & catalog. |
| `P5-08` | `D09` | `Slice 40` | 5 | `2 / 4` | M | `include` | Add `e2e/slice40-deep-links.spec.ts` (`?example=`, `?entry=mermaid-paste`), keep canary green. |
| `P5-09` | `D10` | `Slice 50` | 5 | `3 / 5` | M | `include` | Test icon build pipeline, `sourceOwnedEdits028` `0.2.14`/`0.2.17`, `16 MiB` quota & `MyIcons029.tsx`. |
| `P5-10` | `D10` | `Slice 50` | 5 | `2 / 5` | M | `include` | Add clean-profile E2E (`my-icons-starter-packs029.spec.ts`) & `starterPackIsolation.test.ts`. |
| `P5-11` | `D11` | `Slice 60` | 5 | `2 / 5` | S | `include` | Run Slice 60 `verify:website` pre-candidate, packed `0.2.18` diagram parity & gzip delta check. |
| `P5-12` | `D11` | `Slice 60` | 4 | `2 / 4` | S | `include` | Record Tier 1 `VAC` human validation evidence + `test:performance` run (or explicit waiver). |
| `P6-01` | `D05` | `Slice 10` | 5 | `1 / 4` | XS | `include` | Remove stale `0.2.17` payload-management carryover from `CLAUDE.md:14` (now `0.2.22`). |
| `P6-02` | `D05` | `Slice 10` | 5 | `1 / 3` | XS | `include` | Update `dev/README.md:3` active release pointer from `0.2.12` to `0.2.18`. |
| `P6-03` | `D05` | `Slice 10` | 4 | `2 / 4` | M | `include` | Reconcile `capability-matrix.json` & `capabilities.md` (split `10` baseline / `40` +3 / `50` icons). |
| `P6-04` | `D05` | `Slice 10` | 5 | `1 / 3` | XS | `include` | Update `README.md:14-15,83-84,106-107` (13 notations, ASCII export, `coral` CLI, editions). |
| `P6-05` | `D05` | `Slice 10` | 5 | `1 / 3` | S | `include` | Sync `packages/{language,browser,tree-sitter-coral}/README.md` + `docs/embed/` to `0.2.17`. |
| `P6-06` | `D05` | `Slice 10` | 4 | `2 / 4` | S | `include` | Remove retired external-framework label in `dev/DOMAIN.md` & `specs/`; review `architecture.ts` tags. |
| `P6-07` | `D05` | `Slice 10` | 5 | `1 / 3` | S | `include` | Fix `.worktrees/` in `06-handoff` + reconcile stale `dev/ROADMAP.md` (`354-438`, `536-560`). |
| `P6-08` | `D07` | `Slice 20` | 5 | `1 / 4` | S | `include` | Replace CDN fonts, wire 4 sub-route links in `website/index.html` & align `website/README.md`. |
| `P6-09` | `D08` | `Slice 30` | 5 | `1 / 3` | S | `include` | Update `docs/use/reference/{interface-regions,keyboard-shortcuts,preferences}.md` for Step 1. |
| `P6-10` | `D09` | `Slice 40` | 5 | `1 / 3` | S | `include` | Update example/conversion `docs/use/`, `website/index.html` CTAs & `dev/docs-feature-map.json`. |
| `P6-11` | `D10` | `Slice 50` | 5 | `1 / 3` | S | `include` | Update `docs/use/{how-to/import-icons,reference/capabilities,reference/notations}.md` for packs. |
| `P6-12` | `D11` | `Slice 60` | 5 | `2 / 4` | M | `include` | Coordinated `0.2.17 -> 0.2.18` doc/template bump (incl. `bug_report.yml`, `release-and-recover.md`). |
| `P7-01` | `D01` | `Slice 10` | 5 | `1 / 5` | S | `include` | Fix all `469` `lint:md` errors and `105` broken relative links (`website/README.md`, strategy docs). |
| `P7-02` | `D04` | `Slice 10` | 5 | `1 / 4` | XS | `include` | Add offline lockfile exact-pin assertion (`@types/node`, etc.) in `release-version.test.mjs`. |
| `P7-03` | `D04` | `Slice 10` | 5 | `1 / 4` | XS | `include` | Keep `standaloneSchema.test.ts` mandatory; add `--with-consumers` pre-promotion flag in `ci-local`. |
| `P7-04` | `D03` | `Slice 10` | 5 | `1 / 4` | S | `include` | Harden `eslint.config.mjs`, `website/.gitignore`, `online-delivery.mjs`, `verify:website` + 16th `website` CI job (`H1` Option B). |
| `P7-05` | `D04` | `Slice 10` | 5 | `2 / 4` | S | `include` | Use `0.2.17+` predicates in release scripts; expand `release-version.test.mjs` across 17+ refs. |
| `P7-06` | `D11` | `Slice 60` | 5 | `3 / 5` | M | `include` | Execute `dev/0.2.18` -> `release/0.2.18` promotion, packed sandbox test, preflight & `closure.md`. |

---

## 3. Key HITL Judgment Calls (`H1`–`H5`)

Five fork-in-the-road decisions (`H1`–`H5`) and one batch confirmation (`B1`)
were resolved by the owner on `2026-12-02` before authoring
[slice-10/plan.md](../slice-10/plan.md):

### `H1` — `website/` CI Policy (`P0-01`, `P7-04`, `P5-11`, `P4-21`)

- **Context:** `website/` is outside root `"workspaces"` for `0.2.20` fork
  split. Before Slice 10, `.github/workflows/ci.yml` had zero `website/` build
  or smoke steps, and adding a CI job requires lockstep edits to
  [dev/release-policy.json](../../../release-policy.json) (`requiredChecks`),
  [scripts/ci-final-candidate.mjs](../../../../scripts/ci-final-candidate.mjs)
  (`CLOSED_JOBS` & `scripts/ci-workflow.test.mjs`),
  [scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs), and
  candidate proof tests.
- **Option A (Evaluated):** Keep `ci.yml`'s closed 15-job proof graph untouched
  and enforce `npm run verify:website` locally / pre-candidate.
- **Option B (Owner Locked `2026-12-02`):** Expand `.github/workflows/ci.yml`,
  `CLOSED_JOBS` (`scripts/ci-final-candidate.mjs` &
  `scripts/ci-workflow.test.mjs`), `dev/release-policy.json`, and
  `scripts/workflow-policy.mjs` to add a **16th CI job (`website`)** running
  build + Playwright smoke. Pull minimal `website/package.json`
  `@playwright/test` declaration + `website/package-lock.json` generation into
  Slice 10 so the 16th job passes immediately on `dev/0.2.18` (while Slice 20
  adds the 4 sub-routes, Fontsource WOFF2, `@axe-core/playwright`, and MPA
  smoke tests), alongside `eslint.config.mjs`, `website/.gitignore`,
  `online-delivery.mjs` (`forbiddenRoots`), and root `npm run verify:website`.

### `H2` — Legacy Strategy & Cruft Cleanup (`P2-02`–`P2-04`, `P2-07`, `P6-07`)

- **Context:** `npm run lint:md` (`469` errors) and `check-markdown-links.mjs`
  (`105` errors) fail on `dev/designs/early-market-strategy/{01,02,03,04,06}`
  and `website/README.md`, while `03-website-mockup-evaluation-guide.md` holds
  `61` dead `./mockups/...` links to an uncommitted branch and two `0.2.14`
  `.ts.bak` backups remain linked by `anemone-v2-design-language.md:4-6`.
- **Option A (Owner Locked `2026-12-02`):** Fix `01`, `02`, `04`, `06` (incl.
  `.worktrees/` -> `/mnt/data/worktrees/`) and `website/README.md` in place;
  **deprecate `03` in place** (convert 61 dead mockup links to backticked
  historical references, fix 2 `../../` links, normalize lint, add status
  note); delete both `.ts.bak` backups while updating
  `anemone-v2-design-language.md:4-6`; remove dead `.markdownlint-cli2.jsonc`
  overrides (`release-0.2.4-closure.md`, `packages/mcp-server/README.md`, and
  `dev/ARCHITECTURE.md` once wrapped); and keep `P2-10` evidence logs.
- **Option B (Evaluated):** Move `03-website-mockup-evaluation-guide.md` (and
  optionally `P2-10` R&D logs) into `dev/archive/` rather than fixing in place.

### `H3` — Dependabot npm Rollups vs Targeted Hygiene (`P1-03`, `P1-04` vs `P1-01`, `P1-02`, `P1-07`, `P1-08`)

- **Context:** Two superseded-chain npm rollups (`2d26b96c3c` 12 dev updates
  incl. Playwright `1.65.0`, `rolldown@1.3.0`, `markdownlint-cli2@0.24.0`;
  `3e0acad195` 6 prod updates incl. `elkjs@0.12.1`,
  `react-resizable-panels@4.24.1`) sit alongside targeted hygiene (`viz`
  `libavoided-js` `0.1.2 -> 0.1.3`, `setup-node`/`setup-python` `v7.1.0`,
  `tree-sitter-coral` `engines.node`).
- **Option A (Evaluated):** Apply only targeted hygiene in Slice 10 and defer
  `P1-03` + `P1-04` to `0.2.20` unless `audit:dependencies` flags an advisory.
- **Option B (Owner Locked `2026-12-02`):** Include BOTH targeted hygiene
  (`P1-01`, `P1-02`, `P1-07`, `P1-08`) AND the **18-package Dependabot npm
  dev/prod rollups (`P1-03`, `P1-04`, incl. `react-resizable-panels`
  `4.13.1->4.24.1` and `elkjs@0.12.1`)** in Slice 10 now, strictly preserving
  intentional pins (`@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`, TS `6.0.3`,
  `@types/node` `24.13.5`, React `18.3/19`, root `overrides`) and verifying
  `packages/browser` stays `<= 816 KiB` gzip + `packages/diagram-editor` &
  `packages/render` tests pass.

### `H4` — Slice 10 Baseline Docs & Requirements/Architecture Sync (`P3-01`–`P3-06`, `P4-01`–`P4-03`, `P6-01`–`P6-07`)

- **Context:** Authoritative product docs (`dev/requirements*`,
  `dev/ARCHITECTURE.md`, `README.md`, `dev/README.md`, `dev/ROADMAP.md`,
  `docs/embed/`) still reflect `0.2.9`–`0.2.12` state rather than shipped
  `0.2.17` (`13` notations, `renderText`, Top-5 Mermaid transpiler, `coral`
  CLI, `0.2.22` payload carryover, two-stage `dev/` -> `release/` branch flow).
- **Option A (Owner Locked `2026-12-02`):** Execute the full `0.2.17` baseline
  sync in Slice 10 (`D05` + `D06`: `CLAUDE.md:14` carryover -> `0.2.22`,
  `ENG-06` two-stage wording, `dev/README.md`, `README.md`, `dev/ARCHITECTURE.md`
  `0.2.9->0.2.17` + `Plain-text and ASCII output` + `<= 80` wrap,
  `dev/requirements*` + `supported-diagram-types.md` + `migration-conversion.md`,
  `capability-matrix.json` baseline, `dev/DOMAIN.md`, `dev/ROADMAP.md` stale
  tense, SDK `README.md` / `docs/embed/` sync).
- **Option B (Evaluated):** Limit Slice 10 strictly to CI/lint blockers and
  defer the broader `0.2.17` documentation sync.

### `H5` — Browser, Compute & Branch Risk Acceptance (`P0-02`–`P0-05`)

- **Context:** Only Chromium is configured in Playwright and present locally;
  no controlled perf CI runner exists; local `dev/0.2.18` is `6` commits ahead
  of `origin/dev/0.2.18` so remote CI has not run on `0.2.18`.
- **Option A (Owner Locked `2026-12-02`):** Accept Chromium-only coverage for
  `0.2.18` (Firefox/Safari `#8a` stays in `0.2.20`) and the existing 3-OS CI
  matrix; run `npm run test:performance` locally under `workers: 1` quiet-host
  discipline in Slice 60 (recording host specs or explicit `NOT MEASURED`);
  push `dev/0.2.18` to `origin` immediately after Slice 10 green baseline.
- **Option B (Evaluated):** Require Firefox/WebKit or additional OS/perf
  runners before Slice 20/60.

### Cross-Slice Batch Confirmation (`B1` — Slices 20–60 & Retentions)

Confirmed and locked by owner (`2026-12-02`):

- **Canonical env var:** Standardize on `VITE_CORAL_EDITOR_ORIGIN` (already
  aligned in [Slice 20](../slice-20/plan.md) and
  [Slice 40](../slice-40/plan.md)) per `D07`/`D09`.
- **Slice 8 placeholder:** Keep [Slice 8](slice-08-placeholder.md) unallocated.
- **Retention locks (`D12`):** Zero-edit preservation of `7` root
  `overrides`, historical designs, `anemone-v2/mockups/`, `dev/templates/`,
  `P2-10` R&D logs, and `docs/`/`crosswalk.md`.
- **Slices 20–60 packages (`D07`–`D11`):** Batch-approve scope allocations for
  Slices 20–60 (subject to each slice's **Max-tier** critical plan review).

---

## 4. HITL Decision Log (Locked `2026-12-02`)

| Decision ID | Topic | Related Packages | Recommended Default | Owner Decision | Notes / Overrides |
| :---: | --- | :---: | --- | :---: | --- |
| `H1` | `website/` CI policy (`verify:website` vs 16th CI job) | `D03`, `D07`, `D11` | Option A (`verify:website` pre-candidate; keep 15-job `ci.yml`) | **Option B** | Add 16th `website` CI job (`ci.yml`, `CLOSED_JOBS`, `release-policy.json`, `workflow-policy.mjs`); pull minimal `website/package.json` `@playwright/test` + lockfile into Slice 10; Slice 20 adds sub-routes, WOFF2, axe & MPA smoke. |
| `H2` | Legacy strategy & cruft cleanup (`03` in-place vs `dev/archive/`) | `D01`, `D05`, `D12` | Option A (deprecate `03` in place; delete `.ts.bak`; keep `P2-10`) | **Option A** | Fix `01,02,04,06` + `website/README.md` in place; deprecate `03` in place; delete `.ts.bak` + update `anemone-v2-design-language.md:4-6`; remove dead `.markdownlint-cli2.jsonc` overrides; keep `P2-10`. |
| `H3` | Dependabot npm rollups vs targeted Slice 10 hygiene | `D02`, `D13` | Option A (targeted hygiene + live `audit`; postpone `P1-03`/`P1-04`) | **Option B** | Execute targeted hygiene + 18-pkg dev/prod npm rollups (`P1-03`/`P1-04`, incl. `react-resizable-panels@4.24.1` & `elkjs@0.12.1`) in Slice 10; preserve `@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`, TS `6.0.3`, `@types/node@24.13.5`, React 18.3/19, root `overrides`; verify `<= 816 KiB` & `diagram-editor`/`render` tests. |
| `H4` | Slice 10 baseline docs, requirements & `ARCHITECTURE.md` sync | `D05`, `D06` | Option A (full `0.2.17` baseline reconciliation in Slice 10) | **Option A** | Full `0.2.17` baseline sync in Slice 10 (`CLAUDE.md:14`, `ENG-06`, `dev/README.md`, `README.md`, `dev/ARCHITECTURE.md` + `<= 80` wrap, `dev/requirements*`, `capability-matrix.json`, `dev/DOMAIN.md`, `dev/ROADMAP.md`, SDK READMEs / `docs/embed/`). |
| `H5` | Chromium-only, `workers: 1` perf, 3-OS CI & push `dev/0.2.18` | `D03`, `D11`, `D14` | Option A (accept Chromium/3-OS; local perf; push after Slice 10) | **Option A** | Chromium-only `0.2.18` (`#8a` in `0.2.20`), local `workers: 1` `test:performance` in Slice 60, push `dev/0.2.18` to `origin` after Slice 10 green baseline. |
| `B1` | Batch approval: `D07`–`D12`, `VITE_CORAL_EDITOR_ORIGIN`, Slice 8 idle | `D07`–`D12` | Approve batch defaults (`Slice 8` inactive; `0.2.20` non-goals intact) | **Approved** | Standardize `VITE_CORAL_EDITOR_ORIGIN`, keep `Slice 8` unallocated, lock `D12` retentions, batch-approve Slices 20–60 allocations. |
