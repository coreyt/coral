# Coral 0.2.18 — Slice 60: Release Hardening, Integration & 0.2.18 Closure

Status: **Finalized Slice Plan (Max-Tier Review Passed; FIX-1 Applied)** —
authored on `dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` against `HEAD`
`bbb3d222` (post-Slice-52).

## 1. Context & Promotion Model

**Slice 60** closes **Coral `0.2.18`** by integrating all completed Part A/B
work from `dev/0.2.18` (prework Slices 0–10 plus feature Slices 20–50 and
post-feature polish Slice 52), executing the coordinated `0.2.18` candidate
version bump and policy update, promoting `dev/0.2.18` to `release/0.2.18`
(`refs/heads/release/0.2.18`), running the exact-SHA hosted final-candidate CI
matrix, and completing human-authorized publication and independent readback
closure.

Per [CLAUDE.md](../../../../CLAUDE.md),
[engineering-constraints.md](../../../requirements/engineering-constraints.md)
(`ENG-01`–`ENG-06`), and
[release-policy.json](../../../release-policy.json), Coral uses a strict
two-stage branch and SHA promotion contract:

1. **Pre-candidate integration (`dev/0.2.18`):** All feature slices
   (`20`–`50`), post-feature polish (`52`), and pre-bump cross-surface
   integration tests land on `dev/0.2.18` while package manifests keep `0.2.17`
   as the immutable published baseline.
2. **Coordinated candidate promotion (`dev/0.2.18` -> `release/0.2.18`):**
   Slice 60 applies the atomic `0.2.18` version bump, creates
   `dev/releases/0.2.18/renderer-candidate.json`, updates candidate policy and
   workflows, passes all local `ENG-01`/`ENG-03`/`ENG-05` gates, aligns
   `release/0.2.18` to the exact candidate commit SHA, and triggers
   `final_candidate=true` hosted CI on `refs/heads/release/0.2.18`.
3. **Human-authorized publication & closure (`main` + `v0.2.18`):** Only after
   explicit owner approval (HITL Gate) may an operator fast-forward `main` to
   the exact proved SHA and dispatch `.github/workflows/publish.yml`,
   `.github/workflows/pages.yml`, and `.github/workflows/release.yml`,
   followed by independent readback and post-tag `closure.md` commit on `main`.

---

## 2. Slice Prep (Required Methodology)

### 2.1 Goals of Slice 60

1. **Cross-surface integration assurance:** Prove that Slice 20 (`website/`
   sub-routes, self-hosted fonts, MPA build, deep-link CTAs), Slice 30 (editor
   Step 1 layout, `44px` header, default-collapsed bottom panel, `26%`
   collapsible source pane, `100%` capped initial `fitView`), Slice 40
   (deep-linked preloaded examples `#3`, recovery preservation, 1-click
   Mermaid-paste entry, lightweight status cue), Slice 50 (lazy-loaded curated
   `My Icons` starter packs `#7` with save/reopen round-trip), and Slice 52
   (catalog single-sourcing, dark-mode `My Icons` previews, Command Palette
   entry, `<DeepLinkCue />` Escape/re-center polish) work coherently end-to-end
   without regressing existing invariants or the `<= 900 KiB` (`921,600 B`)
   owner-approved browser IIFE gzip-9 ceiling exemption (`2026-12-03`,
   `elkjs@0.12.1`, measured `818.2 KiB`), while verifying zero growth in
   `@coral-viz/browser` from Slices 50/52/60.
2. **Atomic `0.2.18` candidate identity:** Bump all six public packages, the
   private `@coral-viz/diagram-editor` package, root `package.json`,
   `package-lock.json`, runtime/CLI/MCP/browser/editor version constants,
   catalog `runtimeVersion`, `website/` colophon, and release/CI configurations
   atomically while leaving immutable saved-source editions (`0.2.8`, `0.2.9`,
   `0.2.14`, `0.2.17`) completely untouched.
3. **Zero-drift toolchain & consumer parity:** Verify the exact `0.2.18`
   candidate artifacts built on Node `26.8.2` / npm `12.0.2` install and run
   cleanly across Node `26.8.2` and Node `24.19.0`, React `18`/`19`, and Linux
   / macOS / Windows native runners.
4. **Immutable exact-SHA closure:** Pass all local and hosted exact-SHA CI gates,
   secure explicit HITL publication authorization, verify independent registry /
   Pages / immutable GitHub release readbacks, and record durable
   `verification-summary.md`, `closure.md`, and `status/slice-60.md` artifacts.

### 2.2 Proposed Local User Needs, Requirements & Acceptance Criteria

Because authoritative [requirements.md](../../../requirements.md) and
[ARCHITECTURE.md](../../../ARCHITECTURE.md) edits belong to Slice 9/10 HITL
governance, Slice 60 proposes temporary IDs (`S60-*`) for reconciliation in
Phase 0:

| ID | Persona / Layer | Proposed Statement |
| --- | --- | --- |
| `S60-UN-1` | P1, P2, P3 (Tier 1) | Adopters clicking from `website/` into the editor, using CLI/MCP/browser APIs, or saving documents with starter icons experience truthful `0.2.18` behavior with zero broken links, silent overwrites, or unverified claims. |
| `S60-UN-2` | P1, P2, P3 (Tier 1) | Maintainers and consumers receive cryptographically verifiable `0.2.18` npm tarballs, Pages assets, and an immutable `v0.2.18` GitHub release bound to one exact, clean, audited commit SHA. |
| `S60-REQ-1` | System (Tier 2) | Every cross-surface seam introduced in Slices 20–52 (website deep-links -> `deepLink.ts` / editor controller, recovery protection, Mermaid-paste entry, Slice 52 `<DeepLinkCue />` Escape/re-center/My-Icons command palette, `My Icons` pack save/reopen, docs & `capability-matrix.json` truth) is covered by deterministic automated checks alongside existing suites. |
| `S60-REQ-2` | System / `ENG-01` | All 8 workspace/root manifests, `package-lock.json`, `dev/releases/0.2.18/renderer-candidate.json`, `scripts/renderer-candidate-config.mjs`, `dev/release-policy.json`, `.github/workflows/{ci,publish}.yml`, runtime version exports, `catalog.json` (`runtimeVersion`), and `website/` colophon move atomically to `0.2.18` without mutating saved-source editions `0.2.8`–`0.2.17`. |
| `S60-REQ-3` | System / `ENG-03` | Browser IIFE bundle stays `<= 900 KiB` (`921,600 B`) under the owner-approved exemption (`2026-12-03`, `elkjs@0.12.1`, measured `818.2 KiB` gzip-9) with zero growth in `@coral-viz/browser` from Slices 50/52/60, ESM stays `<=` IIFE, all local `ENG-01`/`ENG-03`/`ENG-05` suites pass, and `website/` passes standalone Vite MPA build + Playwright smoke. |
| `S60-REQ-4` | Release / `ENG-02`, `ENG-06` | `release/0.2.18` passes exact-SHA `final_candidate=true` CI (`16` closed jobs, `20` required cells, `final-candidate-proof.json` schema `3`), passes controlled-hardware `test:performance` (or honestly marks `NOT MEASURED`), and obtains explicit HITL approval before `main` promotion, npm publish, Pages deploy, and GitHub release creation. |

Proposed Acceptance Criteria (`S60-AC-*`):

- **`S60-AC-1` (Cross-surface E2E parity):** Navigating a Slice 20/40 example
  deep-link loads the exact pre-pinned diagram with `<= 100%` initial zoom and
  collapsed `BottomPanel` when clean, protects unsaved recovery data when dirty,
  and imports + round-trips each Slice 50 `My Icons` starter pack across save,
  reopen, and SVG export with zero bytes added to `@coral-viz/browser`.
- **`S60-AC-2` (Atomic version & immutable edition isolation):**
  `npm run test:release-version`, `npm run test:release-closure`,
  `npm run check:workflow-policy`, and `npm run check:language-spec` pass at
  `0.2.18`, while `HEADER_MANIFEST_028['0.2.17']` (`uml-state@1.1.0`), `0.2.8`,
  `0.2.9`, and `0.2.14` digests remain byte-identical.
- **`S60-AC-3` (Complete local & standalone gates):** Every command in the
  Section 3.3 `ENG-01`/`ENG-03`/`ENG-05` gate matrix passes on Node `26.8.2` /
  npm `12.0.2`, `npm run smoke:consumer` + `check:minimum-runtime` pass on Node
  `24.19.0`, and `website/` passes standalone `npm run build` + `test:smoke`
  plus `0` broken links across all routes.
- **`S60-AC-4` (Exact-SHA hosted CI & readback closure):** `Coral CI`
  (`final_candidate=true`) passes on `refs/heads/release/0.2.18` for the exact
  product SHA; after explicit HITL approval, `publish.yml`, `pages.yml`, and
  `release.yml` succeed and independent readback matches `candidate-manifest.json`,
  `integrity.json`, and immutable `v0.2.18`, recorded in `closure.md` and
  `status/slice-60.md`.

### 2.3 Architecture Read & Fit Check

Inspecting the current repository baseline against [plan.md](../plan.md) and
[ARCHITECTURE.md](../../../ARCHITECTURE.md) establishes five load-bearing
architectural constraints for Slice 60:

1. **Exact-SHA release policy & closed CI graph
   ([release-policy.json](../../../release-policy.json),
   [workflow-policy.mjs](../../../../scripts/workflow-policy.mjs),
   [ci-final-candidate.mjs](../../../../scripts/ci-final-candidate.mjs)):**
   - `CLOSED_JOBS` (`2` always-run jobs + `14` full-matrix jobs incl. `website`
     added in Slice 10, totaling `20` `REQUIRED_CELLS`) must all pass at one
     exact `headSha` on `refs/heads/release/0.2.18` when triggered by
     `workflow_dispatch` with `final_candidate: true`.
   - `candidate-packages` builds once and packs the 6 tarballs using
     `npm pack --ignore-scripts`; `candidate-site` hydrates `dist/` and builds
     `build/site/` via [online-delivery.mjs](../../../../scripts/online-delivery.mjs).
     Downstream jobs verify digests via
     [candidate-artifacts.mjs](../../../../scripts/candidate-artifacts.mjs) and
     never rebuild or upload extra artifacts.
   - `ci-path-tier.mjs` classifies `PLAN.md`, `CLAUDE.md`, `dev/releases/*/plan.md`,
     and `dev/releases/0.2.18/**/(plan|design).md` as full-matrix authorities,
     while `dev/releases/**/status/*.md` and `closure.md` are reduced-tier only
     on non-final push/PR events.
2. **Candidate configuration & publication readiness binding
   ([renderer-candidate-config.mjs](../../../../scripts/renderer-candidate-config.mjs),
   [release-guard.mjs](../../../../scripts/release-guard.mjs)):**
   - `renderer-candidate-config.mjs` statically reads one candidate JSON file
     (currently `dev/releases/0.2.17/renderer-candidate.json`) and enforces
     exact equality on `version`, `candidateRef`, `integrationRef`,
     `mergeTarget` (`refs/heads/release/<version>`), `packages`,
     `dependenciesManifest: "package-lock.json"`, and `identityState`.
   - Crucially, `publish.yml` checks out `ref: ${{ inputs.commit }}` (the exact
     proved CI SHA) and executes `node scripts/release-guard.mjs --publish`,
     which calls `validatePublicationReadiness()` requiring
     `RENDERER_CANDIDATE.publicationAuthorized === true` **inside that exact
     commit**.
3. **Immutable saved-source editions vs package runtime version:**
   - Editions `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17` (`uml-state@1.1.0`)
     are immutable language/catalog artifacts. `0.2.18` introduces no syntax or
     catalog edition bump; `stateTargetEdition` defaults remain `'0.2.17'`, and
     `HEADER_MANIFEST_028` gains no `'0.2.18'` key. Only package/runtime
     version `0.2.18` and `catalog.json` `runtimeVersion` move.
4. **Online-delivery `build/site/` vs standalone `website/`:**
   - `scripts/online-delivery.mjs` builds `build/site/` (`diagram-editor/dist`
     at `/coral/`, VitePress `docs/` at `/coral/docs/`, and
     `scripts/example-catalog.mjs` at `/coral/examples/`), emitting
     `version.json` and `integrity.json` bound to `package.json` `version` +
     `HEAD` SHA.
   - `website/` is intentionally outside root `"workspaces"` and outside
     `build/site/` so it can fork cleanly via `git subtree split`. Slice 60
     updates the `website/` version colophon to `0.2.18` and verifies `website/`
     standalone build + Playwright smoke independently without leaking
     `website/` into `build/site/` or `dev/release-policy.json`.
5. **Node `26.8.2` / npm `12.0.2` build vs Node `24.19.0` consumer runtime
   ([node-26-upgrade.md](../../../designs/node-26-upgrade.md),
   [check-toolchain.mjs](../../../../scripts/check-toolchain.mjs)):**
   - All release builds require Node `26.8.2` + npm `12.0.2` (strictly
     enforcing `allowScripts` fail-closed behavior).
   - Published tarballs keep `engines.node >= 24.19.0` and `@types/node` pinned
     at `24.13.5` across packages, verified by `consumers (24.19.0)` and
     `check:minimum-runtime`.

### 2.4 Initial Design Draft

Slice 60 breaks into four coordinated technical components:

1. **Cross-surface integration harness (on `dev/0.2.18` before bump):**
   - Verify end-to-end integration seams bridging Slices 20–52 (building on
     existing suites rather than duplicating them):
     - `website/` Playwright smoke verifies rendered deep-link URLs
       (`?example=<id>&catalog=1.0.0`, Mermaid-paste entry) match the contract
       parsed by `packages/diagram-editor/src/deepLink.ts` and
       `useEditorController.ts`, fixes `website/embed/mcp/index.html:282`
       (`12-example` -> `15-example`), and confirms zero Google Fonts CDN or
       broken route links exist across `/`, `/embed/mcp/`,
       `/learn/spatial-intent/`, `/compare/`, and `/examples/`.
     - Editor Playwright integration verifies clean deep-link arrival shows
       Step 1 chrome (`44px` header, collapsed `BottomPanel` with diagnostics
       badge, `26%` collapsible source pane, `fitView` `maxZoom: 1.0`),
       Slice 52 `<DeepLinkCue />` Escape/re-center and `My Icons` Command
       Palette behavior, and non-destructive recovery preservation when
       `coral-diagram-recovery` is present.
     - `My Icons` integration verifies 1-click starter-pack import, node
       placement, `.coral.json` save/reopen, SVG export, and zero growth in
       `packages/browser/dist/coral-browser.iife.js` (`<= 900 KiB` /
       `921,600 B` owner-approved exemption, `2026-12-03`, `elkjs@0.12.1`,
       measured `818.2 KiB` gzip-9; zero growth from Slices 50/52/60).
     - Documentation & capability truth tests (`check:docs`,
       `test:capability-truth`, `test:library-docs`) reflect every `0.2.18` user
       change truthfully without pre-release gate wording (`DRO100-3`).
2. **Atomic `0.2.18` bump & candidate configuration:**
   - Create `dev/releases/0.2.18/renderer-candidate.json` (mirroring
     [0.2.17/renderer-candidate.json](../../0.2.17/renderer-candidate.json)
     with `version: "0.2.18"`, `candidateRef`/`integrationRef`/`mergeTarget`:
     `"refs/heads/release/0.2.18"`).
   - Update `scripts/renderer-candidate-config.mjs`, `dev/release-policy.json`,
     `.github/workflows/ci.yml` (`run-name` + 21 `RELEASE_VERSION` entries),
     `.github/workflows/publish.yml` (6 tarball filenames), overwrite-target
     tests (`release-version.test.mjs`, `renderer-candidate-config.test.mjs`,
     `release-closure.test.mjs`, `workflow-policy.test.mjs`,
     `ci-workflow.test.mjs`), and append-only targets (`pages-restore.mjs`,
     `packed-package.test.mjs`), while preserving `0.2.17+` floor predicates in
     `consumer-smoke.mjs`, `installed-renderer-runtime.mjs`, and
     `candidate-artifacts.mjs`.
   - Bump runtime/display strings (`packages/mcp-server/src/server.ts`,
     `packages/browser/src/version.ts`, `packages/render/src/cliMain.ts`,
     `packages/diagram-editor/src/guidanceContent.ts`,
     `packages/diagram-editor/src/useEditorController.ts` welcome key,
     `packages/diagram-editor/src/exampleCatalog.mjs`,
     `packages/diagram-editor/src/example-sources/catalog.json`,
     `packages/browser/test/bundle.test.ts`, `scripts/example-catalog.test.mjs`,
     package READMEs, `docs/embed/*`, `docs/use/reference/capabilities.md`,
     `.github/ISSUE_TEMPLATE/bug_report.yml`, `website/` colophon, `PLAN.md`,
     `CLAUDE.md`, `CHANGELOG.md ## 0.2.18`, `dev/ROADMAP.md`,
     `dev/ARCHITECTURE.md`).
3. **Promotion & exact-SHA verification:**
   - Run all local `ENG-01`/`ENG-03`/`ENG-05` checks plus `website/` build +
     smoke, record `dev/releases/0.2.18/verification-summary.md`, align
     `release/0.2.18`, push to `origin/release/0.2.18`, run
     `npm run check:github-auth-preflight`, and dispatch `Coral CI`
     (`final_candidate=true`) on `refs/heads/release/0.2.18`.
4. **HITL gate, immutable publication & closure:**
   - Present exact SHA, proof run ID, manifest SHA-256, `verification-summary.md`,
     audit status, and controlled performance record for explicit owner
     authorization.
   - Fast-forward `main`, run `publish.yml` -> `pages.yml` -> `release.yml`,
     perform independent readback, and commit `dev/releases/0.2.18/closure.md`,
     finalized `verification-summary.md`, and `dev/releases/0.2.18/status/slice-60.md`.

### 2.5 Challenging Aspects & Web-Research Findings

Five non-obvious risks affect Slice 60. Targeted `search_web` queries during
Slice Prep confirmed ecosystem root causes and mitigations:

1. **Workspace lockfile drift across Node `24.19.0` / `26.8.2` (`0.2.17` `f77f94a0`):**
   - *Observed repo evidence:* In `0.2.17`, commit `f77f94a0` had to repair
     `package-lock.json` after nested workspace `@types/node@24.13.5` entries
     drifted, breaking hosted clean `npm ci` builds.
   - *Web research (`npm workspaces package-lock.json drift`, Node 24/26
     `peerDependencies`/`optionalDependencies`):* npm Arborist can alter or drop
     nested workspace/peer/optional tree entries across Node/npm versions or
     partial `npm install` invocations, causing `npm ci` to fail with missing
     lockfile entries or tree mismatches.
   - *Mitigation:* Always regenerate or update `package-lock.json` under exact
     Node `26.8.2` + npm `12.0.2` (`npm run check:toolchain`), explicitly diff
     `package-lock.json` to verify it retains hoisted
     `node_modules/@types/node@24.13.4`, all 5 nested TS workspace
     `packages/<ws>/node_modules/@types/node@24.13.5` blocks,
     `@graph-ir/core@0.2.4`, and `libavoided-js@0.1.3` (confirmed by
     `npm run test:release-version`), and validate clean `npm ci` (zero
     `git diff`) plus `consumers (24.19.0)` against packed tarballs.
2. **Exact-SHA npm OIDC provenance & reproducible tarball verification:**
   - *Observed repo evidence:* `publish.yml` enforces token isolation (`verify`
     job without `id-token`, `publish` job with `id-token: write` and
     `npm ci --ignore-scripts`, `registry` job polling up to 15 min via
     `release-registry.mjs verify`).
   - *Web research (`npm publish provenance attestation GitHub Actions OIDC`,
     tarball `sha512` SLSA verification):* npm Trusted Publishing binds the SLSA
     Provenance v1 DSSE envelope (logged to Sigstore Rekor) directly to the
     repository, workflow path (`.github/workflows/publish.yml`), branch
     (`refs/heads/main`), commit SHA, and the exact tarball `sha512`
     `dist.integrity` hash. Any local repack invalidates the retained manifest
     `sha512` and fails `publish.yml`.
   - *Mitigation:* Freeze tarballs once in `candidate-packages`, pass
     `candidate-manifest.json` unchanged into `publish.yml`, and verify both
     SLSA attestation + `npm audit signatures` + registry install readback.
3. **GitHub Actions `workflow_dispatch` SHA gating & `publicationAuthorized`:**
   - *Observed repo evidence:* `publish.yml` checks out
     `ref: ${{ inputs.commit }}` (exact SHA) and runs
     `node scripts/release-guard.mjs --publish`, which asserts
     `RENDERER_CANDIDATE.publicationAuthorized === true` at that exact
     SHA. Meanwhile, `scripts/renderer-candidate-config.test.mjs` asserts
     `publicationAuthorized === true` during `ci:source` (`npm run verify`).
   - *Web research (`GitHub Actions workflow_dispatch exact commit SHA`,
     immutable release tag & artifact attestation):* Pinning
     `workflow_dispatch` inputs to an immutable commit SHA (rather than a
     mutable branch ref) paired with GitHub Immutable Releases prevents TOCTOU
     tag or release-asset tampering between CI and publication.
   - *Mitigation:* Because `inputs.commit` cannot change after `final_candidate=true`
     CI without invalidating `final-candidate-proof.json`, `0.2.18` follows the
     exact `0.2.17` pattern (`21e03ccf` -> `795b1d36` -> `f9e918ee`):
     - Keep `package.json` at `0.2.17` until pre-candidate integration passes on
       `dev/0.2.18`.
     - Obtain **Kickoff HITL authorization** to seal the `0.2.18` candidate
       commit (`publicationAuthorized: true` with explicit `ownerBlockers`,
       `CHANGELOG.md ## 0.2.18`, clean `release/0.2.18`) BEFORE running
       `final_candidate=true` CI.
     - Enforce **Publication HITL authorization** (Phase 5) before
       fast-forwarding `main` and manually dispatching `publish.yml`, `pages.yml`,
       and `release.yml`.
     - Land `dev/releases/0.2.18/closure.md` and run-ID links in a **post-tag
       closure commit** on `main` (and sync back to `dev/0.2.18` / next release
       branch) just like `0.2.17`'s `f9e918ee` after `795b1d36`, so the tagged
       product SHA never shifts.
4. **Standalone `website/` pre-publish dependency gap (`@coral-viz/render`):**
   - `website/package.json` currently pins `"@coral-viz/render": "^0.2.17"` for
     diagram generation (`npm run generate:diagrams`) and fork portability. Before
     `0.2.18` publishes to npmjs.org, bumping `website/package.json` to `0.2.18`
     would cause standalone `cd website && npm ci` to fail with `ETARGET`.
   - *Mitigation:* During Slice 60 pre-publish verification, update `website/`
     version colophon and sub-route text to `Coral 0.2.18`, run standalone
     `website/` `npm ci && npm run build && npm run test:smoke` cleanly against
     its committed `website/package-lock.json`, and separately test
     `website/scripts/generate-diagrams.mjs` against the packed `0.2.18`
     `@coral-viz/render` + `@coral-viz/language` candidate tarballs in a
     temporary directory so `website/` assets match the `0.2.18` CLI without
     breaking `website/package-lock.json` pre-publish. Record whether
     `website/package.json` bumps to `^0.2.18` in a post-publish follow-up
     commit after `publish.yml` succeeds.
5. **Accidental overwrite of immutable `'0.2.17'` edition strings:**
   - Over 30 occurrences of `'0.2.17'` across `packages/language`,
     `packages/render`, and `packages/diagram-editor` name saved-source
     edition `0.2.17` (`uml-state@1.1.0`, `stateTargetEdition`,
     `edition0217StateVisual.test.ts`, `textRenderer` `@deprecated` JSDoc).
   - *Mitigation:* Never perform blind search-and-replace of `0.2.17` -> `0.2.18`.
     Update only the explicitly enumerated release-identity, consumer-smoke,
     workflow, catalog `runtimeVersion`, and docs/colophon files, and verify
     `catalogDigest028.test.ts` + `edition0217State.test.ts` +
     `edition0217StateVisual.test.ts` remain green and unaltered.

### 2.6 Architectural-Fit Check & Revised Design Draft

Re-evaluating the initial design against the five challenges above confirms a
clean fit with zero architectural violations:

- **Two-checkpoint HITL governance:** Separating **Candidate Kickoff
  Authorization** (authorizing `publicationAuthorized: true` + `release/0.2.18`
  exact-SHA build) from **Publication & Closure Authorization** (authorizing
  `main` fast-forward + `publish.yml`/`pages.yml`/`release.yml` dispatch after
  reviewing exact CI proof & controlled-hardware benchmarks) preserves
  `release-guard.mjs --publish` invariants without premature registry mutation.
- **Exact-SHA immutability across post-tag closure:** Keeping `closure.md` and
  run-URL updates in a post-tag `main` commit (matching `f9e918ee` after
  `v0.2.17` `795b1d36`) preserves byte-for-byte identity between
  `release/0.2.18`, `v0.2.18`, `candidate-manifest.json`, `pages.yml`, and the
  verified `final-candidate-proof.json`.
- **Standalone `website/` isolation:** Keeping `website/` decoupled from
  `online-delivery.mjs` (`build/site/`) and verifying `generate-diagrams.mjs`
  against packed `0.2.18` candidate tarballs in a temp copy guarantees true
  fork portability before and after npm publication.

### 2.7 Prerequisite Work Surfaced for the Next Reviewer

Before executing Slice 60, the Phase 0 reviewer/implementer must verify these
prerequisites are satisfied:

1. **Prework Slice 7 & Slice 10 resolved:** Confirm all Slice 10 approved
   prework fixes (including any CI/CD friction items surfaced in Slice 7 for
   `website/` linting, `eslint.config.mjs`, `ci-local.mjs`, or lockfile pins)
   are merged and green on `dev/0.2.18`.
2. **Feature Slices 20–50 & Slice 52 complete and green:** Confirm durable
   status records exist and pass for `dev/releases/0.2.18/status/slice-20.md`,
   `slice-30.md`, `slice-40.md`, `slice-50.md`, and `slice-52.md`, including
   `website/package-lock.json` + `@playwright/test` (`1.65.0`) bootstrapped in
   Slice 10 and Fontsource/MPA/a11y completed in Slice 20.
3. **Controlled reference hardware access (`ENG-03`):** Confirm access to the
   attributable exclusive reference machine for `npm run test:performance`
   (zero retries, serial, matching `CORAL_PERFORMANCE_PROFILE`). If unavailable,
   document the exact blocker honestly (`NOT MEASURED`) and obtain owner sign-off
   before treating benchmarks as waived or deferred.
4. **GitHub & npm operational readiness:** Confirm operator `gh auth status`,
   repository Immutable Releases setting enabled on `coreyt/coral`, branch
   ruleset on `main` requiring only `final-candidate` (no blocking PR-only rules
   that forbid direct fast-forward per `github-auth-preflight.mjs`), and npmjs.org
   Trusted Publisher configured for `.github/workflows/publish.yml` on all 6
   packages.
5. **Read-only audit of `0.2.17+` floor predicates (`consumer-smoke.mjs`,
   `installed-renderer-runtime.mjs`, `candidate-artifacts.mjs`):** Verify that
   `versionAtLeast(..., '0.2.17')` and `minArtifactVersion: '0.2.17'` cover
   `0.2.18` cleanly without overwriting the `'0.2.17'` floor or breaking
   `scripts/release-version.test.mjs:176,189,232-236`.

---

## 3. Full Actionable Slice Plan

Execute this slice using [slice-execution-prompt.md](../../../templates/slice-execution-prompt.md)
and native subagents only (`Max-tier`, `Pro-tier`, `Standard-tier`, `Light-tier`).

### Phase 0: Pre-Implementation Reconciliation & Review Gate

1. **Reconcile against live `dev/0.2.18` state:**
   - Audit completed status records (`status/slice-10.md` through
     `status/slice-50.md`, plus `status/slice-52.md`) and
     `git diff f9e918ee..HEAD --stat` on `dev/0.2.18`.
   - Reconcile temporary IDs (`S60-UN-*`, `S60-REQ-*`, `S60-AC-*`), file
     inventories (especially any files added in Slices 20–52 that reference
     `0.2.17` or `0.2.18` versions), and prerequisite status.
2. **Plan & Design Review Gate (**Max-tier** subagent):**
   - Dispatch a **Max-tier** subagent to critically review the reconciled
     `dev/releases/0.2.18/slice-60/plan.md` for gaps in version atomicity,
     workflow policy invariants, cross-surface test coverage, and HITL gating.
   - Apply all valid findings in at most **one `FIX-1` cycle**, re-verify
     `markdownlint-cli2` + `check-markdown-links.mjs`, obtain **Max-tier** pass,
     and commit the finalized Slice 60 plan on `dev/0.2.18`.

### Phase 1: Cross-Surface Integration & Drift Reconciliation (Pre-Bump, `dev/0.2.18`)

1. **RED — Cross-surface drift & seam verification (narrowed to gaps):**
   - Build on existing Slice 20–52 suites without duplicating them
     (`website/tests/home.spec.mjs`, `node scripts/sync-website-catalog.mjs
     --check`, `scripts/example-catalog.test.mjs`, `e2e/slice30*.spec.ts`,
     `e2e/slice40*.spec.ts`, and `my-icons-starter-packs029` tests).
   - Fix `website/embed/mcp/index.html:282` (`12-example` -> `15-example`) and
     audit for any remaining `docs/` truth drift (`check:docs`,
     `test:capability-truth`, `test:library-docs`).
   - Verify cross-surface seam integrity:
     - Deep-link URLs emitted by `website/` match the exact query schema parsed
       by `packages/diagram-editor/src/deepLink.ts` and
       `useEditorController.ts`.
     - Slice 52 `<DeepLinkCue />` `Escape` dismissal, one-shot `CanvasPane`
       re-center, and `My Icons` Command Palette (`Ctrl+K`) entry work cleanly
       end-to-end.
     - Browser payload invariance confirms `@coral-viz/browser` IIFE gzip-9
       remains `<= 900 KiB` (`921,600 B`, owner-approved `2026-12-03` exemption
       for `elkjs@0.12.1`, measured `818.2 KiB`) and ESM `<=` IIFE with zero
       growth in `@coral-viz/browser` from Slices 50/52/60.
2. **GREEN — Fix any discovered integration or docs/truth defects:**
   - Reconcile `docs/use/`, `docs/embed/`, `docs/contribute/`, and
     `scripts/fixtures/capability-matrix.json` if any Slice 20–52 behavior
     created truth drift.
   - Fix any cross-surface defects using strict TDD (failing test first).
3. **Code Review Gate (**Pro-tier** subagent):**
   - Review all Phase 1 integration tests, docs updates, and defect fixes for
     boundary cleanliness, zero duplication, and absence of pre-release wording
     on public surfaces (`DRO100-3`).

### Phase 2: Coordinated `0.2.18` Version Bump & Candidate Configuration

Obtain **Candidate Kickoff Authorization** from the owner before sealing the
`0.2.18` candidate commit, then execute atomically on `dev/0.2.18`:

1. **Bump atomic package manifests & lockfile (under Node `26.8.2`, npm `12.0.2`):**
   - Verify `npm run check:toolchain`.
   - Bump `version` and internal `@coral-viz/*` exact dependency pins to `0.2.18`
     in:
     - `package.json`
     - `packages/language/package.json`
     - `packages/render/package.json`
     - `packages/browser/package.json`
     - `packages/viz/package.json`
     - `packages/diagram-editor/package.json`
     - `packages/mcp-server/package.json`
     - `packages/tree-sitter-coral/package.json`
   - Update `package-lock.json` cleanly via npm `12.0.2` on Node `26.8.2`
     (`npm install --package-lock-only` or controlled workspace update), then
     inspect `git diff package-lock.json` to confirm:
     - Every workspace entry and internal `@coral-viz/*` pin reflects `0.2.18`.
     - `package-lock.json` retains hoisted `node_modules/@types/node@24.13.4`,
       all 5 nested TS workspace
       `packages/<ws>/node_modules/@types/node@24.13.5` blocks,
       `@graph-ir/core@0.2.4`, and `libavoided-js@0.1.3` (confirmed by
       `npm run test:release-version`).
     - `npm ci` runs cleanly on a fresh install with zero `git diff` on
       `package-lock.json`.
2. **Update runtime, catalog, and test version anchors:**
   - `packages/mcp-server/src/server.ts` (`version: '0.2.18'`)
   - `packages/browser/src/version.ts` (`version = '0.2.18'`)
   - `packages/render/src/cliMain.ts` (`CLI_VERSION = '0.2.18'`)
   - `packages/diagram-editor/src/guidanceContent.ts`
     (`EXPECTED_RELEASE_VERSION = '0.2.18'`)
   - `packages/diagram-editor/src/useEditorController.ts`
     (`WELCOME_SEEN_KEY = 'coral-welcome-seen:0.2.18'`)
   - `packages/diagram-editor/src/exampleCatalog.mjs`,
     `packages/diagram-editor/src/example-sources/catalog.json:5`
     (`runtimeVersion: "0.2.18"`), and `scripts/example-catalog.test.mjs`;
     immediately run `npm run build -w @coral-viz/render && node
     scripts/sync-website-catalog.mjs` so `website/` synced catalog artifacts
     reflect `0.2.18`
   - `packages/browser/test/bundle.test.ts` (`devDependencies` check `'0.2.18'`)
   - `scripts/library-docs.test.mjs:107,132,226-228` (parameterize with
     `RENDERER_CANDIDATE.version`) and `website/tests/home.spec.mjs:310,485`
   - **Invariant check:** Verify saved-source editions `'0.2.8'`, `'0.2.9'`,
     `'0.2.14'`, and `'0.2.17'` (`HEADER_MANIFEST_028`, `uml-state@1.1.0`,
     `stateTargetEdition`, `umlState0217.ts`) remain completely unchanged.
3. **Create `0.2.18` candidate config & update release/CI scripts:**
   - Create `dev/releases/0.2.18/renderer-candidate.json` (`version: "0.2.18"`,
     `candidateRef`/`integrationRef`/`mergeTarget`: `"refs/heads/release/0.2.18"`,
     `dependenciesManifest: "package-lock.json"`,
     `identityState: "public dependencies adopted"`,
     `publicationAuthorized: true` with explicit `ownerBlockers` mirroring
     [0.2.17/renderer-candidate.json](../../0.2.17/renderer-candidate.json)).
   - Update `dev/release-policy.json` (`ci.candidateRef`:
     `"refs/heads/release/0.2.18"`), `.github/workflows/ci.yml` (`Coral 0.2.18
     — Release validation` and all `RELEASE_VERSION: 0.2.18` env lines), and
     `.github/workflows/publish.yml` (6 `*-0.2.18.tgz` paths).
   - **Overwrite targets (bump `0.2.17` -> `0.2.18`):**
     - `scripts/renderer-candidate-config.mjs` (load
       `../dev/releases/0.2.18/renderer-candidate.json` and assert `'0.2.18'`)
     - `scripts/renderer-candidate-config.test.mjs`
     - `scripts/release-version.test.mjs:8,9,64`
     - `scripts/release-closure.test.mjs:523-525`
     - `scripts/workflow-policy.test.mjs:207-210`
     - `scripts/ci-workflow.test.mjs:166,188-190`
   - **Append-only targets (add `'0.2.18'`, preserve historical entries):**
     - `scripts/pages-restore.mjs:11`
     - `scripts/packed-package.test.mjs:49`
   - **Floor-preserved files (read-only audit; do NOT overwrite `0.2.17`
     floor):**
     - `scripts/consumer-smoke.mjs`, `scripts/installed-renderer-runtime.mjs`,
       and `scripts/candidate-artifacts.mjs` (confirm `versionAtLeast(...,
       '0.2.17')` / `minArtifactVersion: '0.2.17'` covers `0.2.18` cleanly
       without breaking `scripts/release-version.test.mjs:176,189,232-236`).
4. **Update public docs, `website/` colophon, and release prose:**
   - Root `README.md:108` and package READMEs (`packages/{language,render,
     browser,viz,mcp-server,tree-sitter-coral}/README.md`)
   - `docs/embed/*` (`index.md`, `how-to/render-a-diagram.md`,
     `how-to/render-in-a-browser.md`, `how-to/embed-the-react-editor.md`,
     `reference/language-api.md`, `reference/mcp-server.md`,
     `reference/tree-sitter.md`)
   - `docs/use/reference/capabilities.md`, `docs/use/reference/notations.md`,
     `docs/use/reference/conversion-support.md`, and
     `docs/use/reference/browser-support.md`, reconciling against
     `scripts/library-docs.test.mjs` and `scripts/capability-truth.test.mjs`
   - `docs/contribute/how-to/release-and-recover.md` and
     `docs/contribute/reference/performance-budgets.md` (including line `61` for
     the `<= 900 KiB` / `921,600 B` browser IIFE exemption)
   - `.github/ISSUE_TEMPLATE/bug_report.yml` (`placeholder: "e.g. 0.2.18"`)
   - `website/` colophon (`Coral 0.2.18` across `website/index.html` and Slice 20
     sub-routes; leave `website/package.json` on publishable `^0.2.17` until
     `0.2.18` hits npmjs.org, while verifying `generate-diagrams.mjs` in a temp
     sandbox against packed `0.2.18` tarballs)
   - `CHANGELOG.md` (draft & review final `## 0.2.18` release notes required by
     `scripts/release-notes.mjs` at tag time), `PLAN.md`, `CLAUDE.md` (including
     lines `15-16` for the `0.2.18` published baseline and `<= 900 KiB` browser
     IIFE exemption), `dev/ROADMAP.md`, and `dev/ARCHITECTURE.md`
5. **Code Review Gate (**Pro-tier** subagent):**
   - Review the entire Phase 2 diff (`git diff`) to verify atomic `0.2.18`
     consistency, intact `package-lock.json`, zero corruption of `0.2.17`
     saved-source editions, and exact workflow-policy compliance.

### Phase 3: Full Local Gate Execution & Blast-Radius Check (**Standard-tier**)

Delegate full verification to a **Standard-tier** verification subagent on the
clean `0.2.18` candidate tree (running each command post-final-edit and recording
actual verbatim counts/metrics):

1. **Toolchain, Policy, Lint & Docs Gates:**
   - `npm run check:toolchain` (must confirm Node `26.8.2`, npm `12.0.2`)
   - `npm run check:workflow-policy`
   - `npm run test:workflow-policy`
   - `npm run test:release-controls`
   - `npm run check:language-spec`
   - `npm run check:graphir-adoption`
   - `npm run check:browser-canary`
   - `node scripts/sync-website-catalog.mjs --check`
   - `npm run lint` (0 errors)
   - `npm run lint:md` (0 issues)
   - `npm run test:markdownlint`
   - `npm run check:docs` (including `check-markdown-links.mjs`)
   - `npm run test:capability-truth`
   - `npm run test:library-docs`
2. **Security & Audit Gates (`ENG-05`):**
   - `npm run audit:dependencies` (`highOrCritical: 0`, zero unresolved blockers)
   - `npm run audit:fragments` (record `knip` output transparently)
   - `npm run test:gitleaks` (with pinned `gitleaks` `8.30.1` binary in `PATH` or
     `GITLEAKS_BIN` so synthetic positive detection runs without skipping)
   - `npm run check:gitleaks`
3. **Build, Compatibility, Coverage & Bundle Ceiling (`ENG-01`, `ENG-03`):**
   - `npm run build` (`build:public` + `@coral-viz/diagram-editor`)
   - `npm run test:run -w @coral-viz/browser` (assert IIFE gzip-9 `<= 900 KiB` /
     `921,600 B` owner-approved `2026-12-03` exemption for `elkjs@0.12.1`,
     measured `818.2 KiB` baseline, ESM `<=` IIFE, and zero growth in
     `@coral-viz/browser` from Slices 50/52/60; record exact measured bytes)
   - `npm run api-compat` (`test:api-compat` + `test:graphir-adoption` +
     `typecheck`)
   - `npm run test:coverage:gate` (`@coral-viz/viz`, `@coral-viz/mcp-server`,
     `@coral-viz/diagram-editor` `>= 80%` stmts/lines/funcs, `>= 75%` branches)
   - `npm run test:release-version`
   - `npm run test:release-closure`
   - `npm run verify` (`scripts/ci-local.mjs`: source checks, `build:public`,
     contracts, all 6 workspace unit/coverage suites, native `tree-sitter-coral`
     parity + packed consumer, `verify-packed-language.mjs`)
4. **Browser E2E, Route Robustness & Online Delivery (`ENG-02`, `ENG-03`):**
   - `npm run test:e2e` (Chromium, 4 workers, 0 retries)
   - `npm run test:route-robustness` (25 seeds, `lowfi,hifi`)
   - `npm run build:online` (clean-checkout requirement!) followed by
     `npm run verify:online` and `npm run test:online-delivery:integration`
5. **Packed Consumer & Minimum-Runtime Matrix (`ENG-01`, `ENG-04`):**
   - On Node `26.8.2` / npm `12.0.2`: `npm run smoke:consumer` (all applicable
     cases including `installed-renderer`), `npm run smoke:api-compat-consumers`,
     and `npm run smoke:native`.
   - On Node `24.19.0` / npm `12.0.2`: `npm run check:minimum-runtime` and
     `npm run smoke:consumer` (`language,render,library-docs-render,viz,viz-graphir-migration,mcp-server,tree-sitter-coral,browser`
     plus `viz-react-18` and `viz-react-19`).
6. **Controlled-Hardware Performance Suite (`ENG-03`):**
   - On exclusive controlled reference hardware only:
     `npm run test:performance` (`test:performance:language`,
     `test:performance:render`, `test:performance:viz`,
     `test:performance:editor`, `test:e2e:performance`, 1 worker, 0 retries;
     drag `<= 45 ms`, zoom `<= 55 ms`, waypoint `<= 45 ms` p95).
   - If controlled reference hardware is unavailable in the session, mark
     `NOT MEASURED` explicitly and record as a Phase 5 HITL blocker.
7. **Standalone `website/` Build, Diagram Parity & Smoke:**
   - `npm run verify:website` (and standalone `cd website && npm ci && npm run
     build && npm run test:smoke`)
   - Verify `website/scripts/generate-diagrams.mjs` in an isolated temp sandbox:
     copy `website/` to `$TMPDIR`, run `npm ci`, install the packed candidate
     tarballs with `npm install --no-save <render-0.2.18.tgz>
     <language-0.2.18.tgz>`, run `npm run generate:diagrams`, and diff the
     generated SVGs and `generated-text-fixtures.js` against checked-in
     `website/` assets.
8. **Blast-Radius Check & Local Verification Summary (Exact-SHA Ordering):**
   - Confirm zero uncommitted generated artifacts (`build/`, `candidate-artifacts/`,
     `coverage/`, `website/dist/`) pollute git status.
   - Commit the pre-promotion `dev/releases/0.2.18/verification-summary.md` on
     `dev/0.2.18` *before* the final clean-tree Phase 3 pass (or re-run
     clean-tree `npm run verify`, `npm run build:online`, `npm run
     verify:online`, and `npm run verify:website` on the candidate `<SHA>` so
     no post-verification edit mutates `<SHA>`). Append the final `<SHA>` and
     hosted run URLs in Phase 6 alongside `closure.md`.

### Phase 4: `release/0.2.18` Promotion & Exact-SHA Hosted CI Dispatch

1. **Promote/align `release/0.2.18`:**
   - Ensure `dev/0.2.18` has a clean working tree (`git status --short` empty)
     at the exact verified product commit `<SHA>`.
   - Fast-forward or create `release/0.2.18` at `<SHA>` and push
     `origin/dev/0.2.18` and `origin/release/0.2.18`.
2. **Read-only GitHub Operational Preflight:**
   - Run `npm run check:github-auth-preflight` (verifies `gh auth status`,
     `main` ruleset expecting `final-candidate`, no blocking PR-only rules, and
     no pre-existing `v0.2.18` tag blocker).
3. **Dispatch Exact-SHA Hosted Final-Candidate CI:**
   - Trigger `.github/workflows/ci.yml` via `workflow_dispatch` on
     `refs/heads/release/0.2.18` with `final_candidate=true`.
   - Wait for completion and verify all `16` `CLOSED_JOBS` (`20`
     `REQUIRED_CELLS` across Linux, macOS, Windows, Node `26.8.2` & `24.19.0`,
     React `18` & `19`, plus `website`) and `final-candidate` succeed with
     `head_sha == <SHA>`.
   - Inspect downloaded `final-candidate-proof.json` (`schemaVersion: 3`,
     `version: "0.2.18"`, `headSha: "<SHA>"`, `performanceMeasured: false`) and
     `candidate-manifest.json` SHA-256.
4. **Readiness Review Gate (**Pro-tier** subagent):**
   - Independently audit that `final-candidate-proof.json`,
     `candidate-manifest.json`, `dev/releases/0.2.18/renderer-candidate.json`,
     `dev/releases/0.2.18/verification-summary.md`, and `website/` smoke
     evidence all bind the exact same `<SHA>`.

### Phase 5: Explicit HITL Publication Authorization Gate

**STOP — Do NOT fast-forward `main`, tag, publish to npm, or deploy Pages
without explicit human owner authorization.** Present this authorization
package to the owner:

- Exact product commit SHA (`<SHA>`) on `release/0.2.18`
- Hosted `Coral CI` (`final_candidate=true`) run ID & URL (`20/20` cells green)
- `candidate-manifest.json` SHA-256 digest & 6 package tarball `sha512` SRIs
- Browser `@coral-viz/browser` IIFE gzip-9 bytes vs `<= 900 KiB` (`921,600 B`)
  owner-approved exemption (`2026-12-03`, `elkjs@0.12.1`, measured `818.2 KiB`
  gzip-9; confirming zero growth from Slices 50/52/60)
- `npm run audit:dependencies` result (`highOrCritical: 0`)
- Controlled-hardware `npm run test:performance` numbers (or explicit
  `NOT MEASURED` waiver if applicable)
- Standalone `website/` MPA build & Playwright smoke summary
- Confirmation of repository Immutable Releases setting enabled on `coreyt/coral`

Upon explicit HITL authorization:

1. **Fast-forward `main` to `<SHA>`:**
   - Push `main` -> `<SHA>` (`git push origin <SHA>:refs/heads/main`), keeping
     `main` pinned at `<SHA>` through all release workflows.
2. **Dispatch `publish.yml` (on `refs/heads/main`):**
   - Inputs: `version=0.2.18`, `commit=<SHA>`, `candidate_run_id=<CI_RUN_ID>`.
   - Verify `verify` -> `publish` (OIDC, `--access public`, exact 6 tarballs) ->
     `registry` (`release-registry.mjs verify`, 15-min propagation window,
     SLSA provenance + `npm audit signatures` + clean install check) all pass.
3. **Dispatch `pages.yml` (on `refs/heads/main`):**
   - Inputs: `version=0.2.18`, `commit=<SHA>`, `candidate_run_id=<CI_RUN_ID>`,
     `deploy=true`.
   - Verify `build` (restores frozen `site.tar`, checks `version.json` and
     `integrity.json` digests) -> `registry` -> `deploy` (`github-pages`) pass.
4. **Dispatch `release.yml` (on `refs/heads/main`):**
   - Inputs: `version=0.2.18`, `commit=<SHA>`, `candidate_run_id=<CI_RUN_ID>`,
     `pages_run_id=<PAGES_RUN_ID>`.
   - Verify `release-guard.mjs`, `release-final-candidate.mjs`,
     `candidate-artifacts.mjs verify`, `release-registry.mjs verify`,
     `github-release-guard.mjs`, annotated tag `v0.2.18` -> `<SHA>`,
     `CHANGELOG.md ## 0.2.18` release notes, `release-evidence.json`, and
     `immutable == true`.

### Phase 6: Independent Readback, Closure Records & Cleanup

1. **Independent Readback Verification:**
   - Read back all 6 packages from `https://registry.npmjs.org` (`0.2.18`) and
     confirm `dist.integrity` + SLSA attestation match `candidate-manifest.json`.
   - Fetch `https://coreyt.github.io/coral/version.json` and `integrity.json`
     and confirm `version: "0.2.18"`, `commit: "<SHA>"`, and SHA-256 digests
     match `final-candidate-proof.json`.
   - Verify `https://github.com/coreyt/coral/releases/tag/v0.2.18` is non-draft,
     `immutable: true`, and points to `<SHA>` with matching
     `release-evidence.json`.
2. **Author Closure Artifacts (Post-Tag Commit on `main`, synced to `dev/0.2.18`):**
   - Write `dev/releases/0.2.18/closure.md` (modeled on
     [0.2.17/closure.md](../../0.2.17/closure.md)) recording the immutable tag,
     `<SHA>`, published surfaces, local & hosted gate results, CI/publish/Pages/
     release run URLs, `candidateManifestSha256`, `preflightSha256`, exact
     browser IIFE gzip-9 bytes, and any `0.2.20` carryover notes (e.g., updating
     `website/package.json` `@coral-viz/render` pin to `^0.2.18` if deferred
     post-publish).
   - Append the `## Published closure` section (final `<SHA>`, hosted run URLs,
     and link to `closure.md`) to `dev/releases/0.2.18/verification-summary.md`.
   - Write the durable slice report `dev/releases/0.2.18/status/slice-60.md`
     covering all Phase 0–6 executions, subagent reviews, HITL approvals, and
     verified commands.
3. **Final Lint & Worktree Cleanup:**
   - Run `./node_modules/.bin/markdownlint-cli2` and
     `node scripts/check-markdown-links.mjs` with zero issues.
   - Clean up any temporary branches/worktrees created during execution and leave
     `/mnt/data/worktrees/dev-0.2.18` clean (or synced cleanly with `main` per
     owner direction).

### Exit Criteria Checklist

- [ ] Phase 0 plan & design reconciliation passed **Max-tier** review (`<= 1`
  `FIX-1` cycle) and committed on `dev/0.2.18`.
- [ ] Cross-surface integration tests (Slices 20–52, `website/`, `My Icons`,
  deep-links, and capability truth) green and **Pro-tier** reviewed.
- [ ] Atomic `0.2.18` version bump, `dev/releases/0.2.18/renderer-candidate.json`,
  `package-lock.json` (hoisted `@types/node@24.13.4`, 5 nested TS workspace
  `@types/node@24.13.5` blocks, `@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`
  intact), workflows, and docs complete while `0.2.8`–`0.2.17` editions remain
  immutable.
- [ ] Full local `ENG-01`/`ENG-03`/`ENG-05` gate suite, Node `24.19.0` minimum
  runtime consumer smoke, `<= 900 KiB` (`921,600 B`) browser IIFE exemption
  (`2026-12-03`, `elkjs@0.12.1`, measured `818.2 KiB` gzip-9; zero growth from
  Slices 50/52/60), and `website/` standalone build + smoke executed by
  **Standard-tier** subagent and green.
- [ ] `release/0.2.18` aligned to exact SHA and hosted `Coral CI`
  (`final_candidate=true`) passed all `16` closed jobs / `20` `REQUIRED_CELLS`.
- [ ] Explicit HITL publication authorization recorded; `main` fast-forwarded;
  `publish.yml`, `pages.yml`, and `release.yml` succeeded; independent
  readback verified.
- [ ] `dev/releases/0.2.18/verification-summary.md`,
  `dev/releases/0.2.18/closure.md`, and `dev/releases/0.2.18/status/slice-60.md`
  written and verified clean under `markdownlint-cli2` and
  `check-markdown-links.mjs`.
