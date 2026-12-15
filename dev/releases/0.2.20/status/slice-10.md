# Coral 0.2.20 — Slice 10 Status Record

Status: **Complete (Green Baseline & Plan Frozen)** — executed on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20`, branched from `main`
(`91603f867bb5b4143d2cab0b103eeaedf2493164`) above published immutable `v0.2.18`
(`f14edd1f40a8267353264662cc739710c76dfb75`).

## 1. Completed Scope

- **Worktree & Dependencies:** Created `/mnt/data/worktrees/dev-0.2.20` on
  `dev/0.2.20`; ran `npm ci` in both root workspace (`679` packages audited) and
  `website/` (`63` packages audited).
- **Release Plan & Roadmap Alignment:**
  - Authored [plan.md](../plan.md) capturing all four locked owner decisions
    (Streamlined Prework, FS Access `.coral` write-back + `.coral` Blob download
    fallback, unpinned `@ (x, y)` stencil drop default + `Shift`-drop `pinned`,
    combined Slice 50 Craft quick wins + mandatory `0.2.21` revisit note).
  - Updated [dev/ROADMAP.md](../../../ROADMAP.md) with explicit `0.2.21` Core
    Diagram Craft revisit notes under both `Standing Per-Release Pillar` and
    `Planned for 0.2.20`.
- **Max-Tier Adversarial Review (`3276122b-e385-4de0-80cc-2855cae5c26d`):**
  - Initial review returned `REQUEST_CHANGES` (`4` `P1`, `3` `P2`, `3` `Nit`),
    surfacing `scripts/canvas-creation-contract.test.mjs`, `FileControls` &
    `AppHeader` DOM-index coupling, `website/tests/home.spec.mjs` header ban,
    `learn/spatial-intent/index.html` benchmark copy, `.coral-app-shell`
    `800px` floor + `workflow-policy.mjs`, `spatial.ts` / `serialize.ts` /
    `SequenceDiagram.tsx` / `bundle.test.ts` constraints, and Slice 70
    `website/package.json` `^0.2.18` pre-publish lock.
  - Applied all remediations in `FIX-1` across [plan.md](../plan.md) and
    [dev/ROADMAP.md](../../../ROADMAP.md); re-review returned **`APPROVE`** with
    `0` open findings.

## 2. Verification Evidence

| Check | Command | Result |
| --- | --- | --- |
| Toolchain | `npm --prefix /mnt/data/worktrees/dev-0.2.20 run check:toolchain` | **PASS** (`Node 26.8.2`, `npm 12.0.2`) |
| Workspace build | `npm --prefix /mnt/data/worktrees/dev-0.2.20 run build` | **PASS** (all 6 workspaces + `diagram-editor`) |
| Dependency audit | `npm --prefix /mnt/data/worktrees/dev-0.2.20 run audit:dependencies` | **PASS** (`0` high/critical, `14` moderate) |
| Markdown & links | `markdownlint-cli2` + `node scripts/check-markdown-links.mjs` | **PASS** (`0` issues after final `FIX-1` + status edits) |
| Docs & contracts | `npm run check:docs`, `test:capability-truth`, `canvas-creation-contract.test.mjs`, `release-version.test.mjs`, `requirements-traceability.test.mjs`, `example-catalog.test.mjs`, `ci-workflow.test.mjs` | **PASS** (`56` pages / `38` doc tests; `52/52` contract tests) |
| Website baseline | `npm --prefix /mnt/data/worktrees/dev-0.2.20 run verify:website` | **PASS** (Vite `8.3.6`, 5-route MPA, zero-CDN, a11y + smoke) |
| Browser bundle | `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` | **PASS** (`22/22`; `gzip -9` IIFE & ESM `818.2 KiB <= 900 KiB`) |
| Cross-browser cache | Playwright `1.65.0` `~/.cache/ms-playwright/` check | **PASS** (Chromium `1254`, Firefox `1572`, WebKit `2388` present) |

## 3. Next Step

Proceed sequentially to **Slice 20** (Primary `.coral` Save, CLI `.coral.json`
Diagnostics & Honest Loss Accounting): author `dev/releases/0.2.20/slice-20/plan.md`
and submit for Max-tier adversarial review before TDD implementation.
