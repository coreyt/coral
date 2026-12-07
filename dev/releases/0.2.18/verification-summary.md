# Coral 0.2.18 — Verification Summary

Status: **Published & Closed (Coral 0.2.18)** — verified locally and across all
`16` hosted CI jobs / `20` required cells, published to npm, promoted to GitHub
Pages, and sealed at immutable tag `v0.2.18`.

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

## 2. Hosted Final-Candidate Evidence & Published Closure

- **Product Commit SHA:** `f14edd1f40a8267353264662cc739710c76dfb75`
- **Immutable Tag:** `v0.2.18`
- **Final-Candidate CI (`16` jobs / `20` cells + `final-candidate`):**
  [Run 47729809861](https://github.com/coreyt/coral/actions/runs/47729809861)
- **npm Publication (`6` packages + SLSA provenance + registry verify):**
  [Run 47740111419](https://github.com/coreyt/coral/actions/runs/47740111419)
- **GitHub Pages Promotion (`https://coreyt.github.io/coral/`):**
  [Run 47741136916](https://github.com/coreyt/coral/actions/runs/47741136916)
- **GitHub Release (`immutable: true`):**
  [Run 47741486380](https://github.com/coreyt/coral/actions/runs/47741486380) /
  [v0.2.18](https://github.com/coreyt/coral/releases/tag/v0.2.18)
- **Candidate Manifest SHA-256:**
  `e1f0e45549514643f46c758e93fcf875b49371ea98c3b9bbf54f552b25a1013c`
- **Release Preflight SHA-256:**
  `6a62e62024ee6e28255f0d201f7ee8bcc1da846aaa89e412206f9938b640ec8e`
- **Closure Record:** [closure.md](./closure.md)
