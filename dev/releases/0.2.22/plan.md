# Coral 0.2.22 Release Plan — Publishing, Payload Budgets & Mutation Design

Status: **Active Pre-Candidate Development (HITL Gate 1 Approved 2026-12-21)** —
pre-candidate development runs on branch `dev/0.2.22` in
`/mnt/data/worktrees/dev-0.2.22`, cut from `origin/main` (`00b9f91b`) atop the
published immutable **Coral `0.2.21`** baseline (`v0.2.21` / `5c22a725`).
Candidate hardening promotes `release/0.2.22` (`refs/heads/release/0.2.22`) for
exact-SHA `final_candidate=true` hosted CI per [CLAUDE.md](../../../CLAUDE.md),
[engineering-constraints.md](../../requirements/engineering-constraints.md),
and [release-policy.json](../../release-policy.json).

## 1. Release Scope, Ceremony Profile & Locked Guardrails

- **Ceremony Profile:** **Standard–Full Hybrid** (`release-slice-loop`,
  `almost-escape-hunt`, `release-publish-gate`). Every implementation slice runs
  scoped ACs + blast-radius check, TDD RED/GREEN, and independent adversarial
  review, followed by a pre-tag almost-escape defect hunt and single
  release-publish-gate authorization stop.
- **Included Scope (6 items across Slices 10–70):**
  1. Official Render GitHub Action (root `action.yml`), Markdown/docs plugins
     (`@coral-viz/render/{remark,vitepress,astro}`), pure-XML (`saxes`)
     anchor-aligned PR visual diffs (`@coral-viz/render/diff`), documented
     public example repository layout, and internal dogfooding on Coral's own
     `dev/` and `docs/` diagrams (`#5`, `REQ-F5`, `UN-14`, `T6`).
  2. Browser payload budgeting (`@coral-viz/browser`): per-bucket attribution
     (`build/bundle-attribution.json`), `"sideEffects": false` on `language`
     and `"sideEffects": ["./dist/parrotfish.js", "./dist/cli.js"]` on
     `render`, root ESM lazy chunk code-splitting (`elk`, `Caveat`,
     `textRenderer`, `libavoided-js`), additive `@coral-viz/browser/viewer`
     (`<= 15 KiB` gz9), additive slim `@coral-viz/browser/iife-modern`
     (`<= 816 KiB` gz9), and tightened full `./iife` ceiling (`900 KiB` retired
     to `<= 855 KiB` gz9, `<= 2` WOFF2 faces, `0` runtime fetches).
  3. Shared mutation-kernel design (`0.2.24` + `0.2.26` prework): concrete
     promotion design (`dev/designs/shared-mutation-kernel.md`),
     `@coral-viz/language/plan` and `@coral-viz/render/plan-runtime` API
     contracts inverting all 5 upward seams, and executable joint human+agent
     acceptance fixtures.
  4. MCP GraphIR `4.0.0` optional-`profile` hardening (`layout.ts:198,258`,
     render display seams, and regression tests for valid profileless `4.0.0`).
  5. `@coralVersion` `"0.2.21"` new-file templates across editor, MCP, LLM
     defaults, and starters plus single-line fix diagnostics for unpinned or
     under-pinned `.coral` files using post-`0.2.8` notations or features.
  6. Initial uncoached human usability cohort kit (`V1`, `V2`, `V4`) and Tier 1
     recording sheets matching
     [user-needs.md](../../requirements/user-needs.md).
- **Hard Guardrails:**
  - Total notation count remains frozen at `13` (no new diagram types).
  - `100%` backward compatibility and immutable SHA-256 catalog digests for
    frozen saved-source editions (`0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`,
    `0.2.21`).
  - Strictly additive public `@coral-viz/*` APIs (`npm run api-compat` green)
    and exact `6`-package published inventory (zero new npm packages).
  - All edited Markdown wrapped to `<= 80` columns (`lint:md`), passing
    `check:docs` and `test:capability-truth`.
  - Refer to architecture diagrams simply as architecture or architecture
    diagrams.
  - Zero `main`, tag `v0.2.22`, npm, Pages, GitHub Release, or MCP Registry
    mutations until explicit owner release-publish-gate authorization.

## 2. Locked Owner HITL Gate 1 Decisions (2026-12-21)

1. **Action & Docs Plugins Packaging:** Additive subpath exports on
   `@coral-viz/render` (`/remark`, `/vitepress`, `/astro`, `/diff`) plus root
   `action.yml` (`uses: coreyt/coral@v0.2.22`), requiring zero npm OIDC
   bootstrap or 6-package inventory churn.
2. **Browser Payload Strategy:** Measured baseline `844.42 KiB` gz9 (`elkjs`
   `436.63 KiB`, `Caveat` `73.76 KiB`, `Inter` `47.30 KiB`, `textRenderer`
   `11.59 KiB`, `libavoided-js` `4.03 KiB`, Coral runtime `271.11 KiB`). Split
   root ESM (`.`) into lazy chunks, ship `@coral-viz/browser/viewer`
   (`<= 15 KiB` gz9) and slim `./iife-modern` (`<= 816 KiB` gz9), and tighten
   full zero-fetch `./iife` from `900 KiB` to `<= 855 KiB` gz9 (`2` WOFF2
   faces).
3. **Anchor-Aligned PR Visual Diffs:** Pure XML (`saxes`) anchor-aligned diff
   engine emitting a structural/geometric report plus an aligned overlay SVG
   (zero Chromium/Playwright required in consumer CI).
4. **HITL Gate 1 Templates & Diagnostics:** Approved default `@coralVersion
   "0.2.21"` templates for editor Blank, MCP `coral_generate` (omitted
   edition), and editor LLM defaults, plus single-line fix diagnostics for
   unpinned or under-pinned files using post-`0.2.8` notations or features while
   preserving frozen `0.2.8` parsing and catalog digests.

## 3. Mod-10 Slice Sequence

| Slice | Scope | Primary Exit Gate |
| --- | --- | --- |
| **10** | Release plan, shared mutation-kernel design & executable joint human+agent fixtures | Design reviewed (`APPROVE`), fixture tests green, `lint:md` clean |
| **20** | MCP optional-`profile` GraphIR `4.0.0` hardening + `@coralVersion` templates & unpinned fix diagnostics | TDD tests green, `catalogDigest028` & `check:language-spec` green, adversarial diff `APPROVE` |
| **30** | Browser payload attribution, lazy ESM code-splitting, `./viewer`, `./iife-modern` & `./iife <= 855 KiB` | `bundle.test.ts`, `build-output.test.ts`, `api-compat`, consumer smoke green, adversarial diff `APPROVE` |
| **40** | Pure-XML anchor-aligned diff engine (`@coral-viz/render/diff`) & CLI reproducible publishing primitives | Unit + golden shift-invariance tests green, `0 B` browser bundle impact, adversarial diff `APPROVE` |
| **50** | Root `action.yml`, `@coral-viz/render/{remark,vitepress,astro}`, example repo layout & internal dogfooding | Action integration tests (spaces, renames, deletes, fork PR), plugin 800 px light/dark tests, `check:docs` green |
| **60** | Initial uncoached usability cohort kit (`V1`, `V2`, `V4`) & public docs / capability-truth sync | Tier 1 recording sheets verified, `lint:md`, `check:docs`, `test:capability-truth`, `docs:build` green |
| **70** | Pre-tag `almost-escape-hunt` & full verification gate | Mined defect probes + 2-core stress green, full build/unit+coverage/E2E/website/online/gitleaks green, stop for HITL Gate 2 |
