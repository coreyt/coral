# Coral 0.2.18 — Verification Summary

Status: **Pre-Publication Candidate Verified (Pending Hosted CI & HITL Gate)** —
recorded on `dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` prior to
`release/0.2.18` promotion and hosted `final_candidate=true` CI.

## 1. Local Release Gate Results

| Gate | Status | Counts & Key Metrics |
| --- | --- | --- |
| Toolchain, build & typecheck | **PASS** | Node `26.8.2`, npm `12.0.2`; all 6 workspaces built & typechecked |
| Browser IIFE & ESM size (`R-061 AC-4`) | **PASS** | `gzip -9`: IIFE `818.2 KiB`, ESM `818.2 KiB` (`<= 900 KiB` owner-approved exemption for `elkjs@0.12.1`) |
| Lint, Markdown, links & docs | **PASS** | `eslint`: `0` errors; `lint:md`: `0` issues; `check:docs`: `38/38`; `test:capability-truth`: `16/16` |
| Secrets & dependency security | **PASS** | `check:gitleaks`: `0` leaks (`45.68 MB`); `test:gitleaks`: `5/5`; `audit:dependencies`: `0` high / `0` critical |
| Release & workflow contracts | **PASS** | `test:release-version`: `6/6`; `test:workflow-policy`: `17/17`; `test:release-controls`: `32/32`; `test:release-closure`: `108/108` |
| Standalone `website/` & catalog parity | **PASS** | `sync-website-catalog.mjs --check`: `15` examples / `13` notations; `verify:website`: 5-route MPA, zero-CDN, WCAG 2.1 AA; temp-sandbox `0.2.18` tarball parity: `19/19` SVGs + `generated-text-fixtures.js` byte-identical |
| Workspace unit & coverage gates | **PASS** | `@coral-viz/language`: `44/44` (`1,716`); `@coral-viz/render`: `141/141` (`3,170`); `@coral-viz/browser`: `22/22` (`386`); `@coral-viz/viz`: `51/51` (`922`, `87.80%` Stmts); `@coral-viz/mcp-server`: `23/23` (`456`, `89.85%` Stmts); `@coral-viz/diagram-editor`: `144/144` (`2,400` / `1` skipped, `87.45%` Stmts, `80.85%` Branch) |
| Playwright E2E suite (`test:e2e`) | **PASS** | `300/300` passed (`0` failed, `0` skipped) |
| API compatibility & route robustness | **PASS** | `test:api-compat`: `62/62`; `test:route-robustness`: `205/205` (after fixing 180-degree hairpin reversal & `cutsInward` inset in `batchRouter0211.ts`) |
| Performance budgets (`test:performance`) | **PASS** | `language` `12/12`, `render` `13/13`, `viz` `1/1`, `editor` `1/1`, `e2e:performance` `5` passed (`3` skipped; waypoint drag `p95=27.90ms <= 45ms`) |
| Online delivery & integration | **PASS** | `build:online` (`66.5 MB` `build/site`), `verify:online`, `test:online-delivery:integration` (`1/1`; `1,011` API pages, `49,308` links, `15,427` fragments; `networkidle` settle on `/coral/docs/`) |
| Consumer smoke & minimum runtime | **PASS** | `smoke:consumer` (`linux-x64` blank-consumer runtime/type/artifact pass); `check:minimum-runtime` (Node `24.19.0`, npm `12.0.2`) |
| Frozen immutable preservation | **PASS** | `packages/render/src/symbols/architecture.ts` `0` B diff; `0.2.8`–`0.2.17` editions & `plantuml.c4.unsupported` intact; `website/package.json` held on `@coral-viz/render@^0.2.17` pre-publish |

## 2. Hosted Final-Candidate Evidence

*Pending exact-SHA `final_candidate=true` CI run on `refs/heads/release/0.2.18`
(`16` `CLOSED_JOBS`, `20` `REQUIRED_CELLS`). Final candidate SHA, workflow run
URLs, and published closure evidence will be recorded after HITL publication
authorization in Phase 6 alongside `closure.md`.*
