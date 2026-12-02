# Coral 0.2.18 Prework — Slice 2: Repo-Wide Cruft Audit

Status: **Analysis-only (No Repository Action Taken)** — `dev/0.2.18`
(`/mnt/data/worktrees/dev-0.2.18`).

## 1. Scope & Verification Baseline

This audit inspects program documentation (`README.md`, `PLAN.md`, `CLAUDE.md`,
`CHANGELOG.md`, `dev/README.md`, `dev/ROADMAP.md`, `.markdownlint-cli2.jsonc`),
`dev/` (`requirements/`, `designs/`, `releases/`, `templates/`), developer
notes, `website/`, and `docs/`. All findings are read-only proposals for Slice
9 HITL triage and Slice 10 execution.

Two repository-wide documentation gates were executed on `dev/0.2.18` to
capture exact pre-existing lint and link debt:

- `./node_modules/.bin/markdownlint-cli2` (`v0.23.3` / `markdownlint v0.41.1`,
  182 files linted): **469 errors across 6 files**.
- `node scripts/check-markdown-links.mjs`: **105 broken relative links across
  3 files**.
- `dev/templates/release-slice-planning-prompt.md` and
  `dev/templates/slice-execution-prompt.md`: **0 lint errors** and **0 broken
  links**.
- `docs/**`: **0 lint errors** and **0 broken links**.

## 2. Exact Pre-Existing Lint & Broken-Link Debt

### 2.1 `markdownlint-cli2` Failures (469 Errors in 6 Files)

| File | Total | Rule Breakdown |
| --- | :---: | --- |
| [01-market-research-chasm-report.md](../../../designs/early-market-strategy/01-market-research-chasm-report.md) | 115 | `MD013` (96), `MD033` (16), `MD009` (2), `MD056` (1) |
| [02-gtm-channels-and-website-messaging.md](../../../designs/early-market-strategy/02-gtm-channels-and-website-messaging.md) | 250 | `MD013` (191), `MD033` (31), `MD009` (24), `MD025` (2), `MD034` (2) |
| [03-website-mockup-evaluation-guide.md](../../../designs/early-market-strategy/03-website-mockup-evaluation-guide.md) | 87 | `MD013` (80), `MD033` (4), `MD009` (2), `MD040` (1) |
| [04-top-10-missing-features-early-market.md](../../../designs/early-market-strategy/04-top-10-missing-features-early-market.md) | 12 | `MD013` (10), `MD009` (2) |
| [06-handoff-website-0.2.18-and-wave1.md](../../../designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md) | 3 | `MD013` (3) |
| [website/README.md](../../../../website/README.md) | 2 | `MD013` (2: lines 3 and 5) |

### 2.2 `check-markdown-links.mjs` Failures (105 Broken Links in 3 Files)

| File | Total | Root Cause Breakdown |
| --- | :---: | --- |
| [01-market-research-chasm-report.md](../../../designs/early-market-strategy/01-market-research-chasm-report.md) | 22 | 22 links use `../../` instead of `../../../` from `dev/designs/early-market-strategy/` |
| [02-gtm-channels-and-website-messaging.md](../../../designs/early-market-strategy/02-gtm-channels-and-website-messaging.md) | 20 | 18 links use `../../` instead of `../../../`; 2 links point to missing `./scratch/coral-assets/order-service.coral` |
| [03-website-mockup-evaluation-guide.md](../../../designs/early-market-strategy/03-website-mockup-evaluation-guide.md) | 63 | 61 links point to missing `./mockups/...` HTML/PNG artifacts never committed to `dev/0.2.18`; 2 links use `../../` instead of `../../../` |

## 3. Immutable Historical Release Evidence (MUST Remain Untouched)

The following release records, candidate manifests, and frozen saved-source
editions are immutable governance artifacts and MUST NOT be deleted, moved, or
rewritten:

- **Published `0.2.17` closure & verification evidence:**
  [dev/releases/0.2.17/closure.md](../../0.2.17/closure.md),
  [dev/releases/0.2.17/verification-summary.md](../../0.2.17/verification-summary.md),
  [dev/releases/0.2.17/plan.md](../../0.2.17/plan.md), and
  [dev/releases/0.2.17/renderer-candidate.json](../../0.2.17/renderer-candidate.json)
  (bound to tag `v0.2.17` / `795b1d36585af39ac8c6303fc2ab45a80314e9ce`).
- **Prior public release records (`0.2.9`, `0.2.12`, `0.2.14`, `0.2.15`):**
  all files under `dev/releases/0.2.9/`, `dev/releases/0.2.12/`,
  `dev/releases/0.2.14/`, and `dev/releases/0.2.15/` (referenced by release
  audit scripts and historical closure records).
- **Frozen saved-source edition catalogs (`0.2.8`, `0.2.9`, `0.2.14`,
  `0.2.17`) and Language Specification `1.3.0`:**
  [packages/render/src/catalogFreeze028.ts](../../../../packages/render/src/catalogFreeze028.ts),
  `packages/render/src/catalogDigest028.ts`,
  `packages/render/src/catalogLookup029.ts`, frozen catalog modules in
  `packages/render/src/{glyphs,notations,shapes,symbols}/index.ts`,
  `packages/language/SPEC.md`, and `packages/language/spec/`.
- **Historical `CHANGELOG.md` entries** for published versions (`0.2.17` and
  earlier).

## 4. Classified Cruft & Debt Proposals

| Proposal ID | Area & Target Path(s) | Surfaced Finding | Proposed Disposition | Target Slice | Effort | Risk |
| --- | --- | --- | --- | --- | :---: | :---: |
| `P2-01` | `website/` — [website/README.md](../../../../website/README.md) | Two `MD013` line-length violations (lines 3 and 5) break repo-wide `lint:md`. | `fix-in-place` | Slice 10 | XS | Low |
| `P2-02` | `dev/designs/early-market-strategy/` — `01-market-research-chasm-report.md`, `02-gtm-channels-and-website-messaging.md`, `04-top-10-missing-features-early-market.md` | Active GTM strategy and feature-ranking docs carry 377 `markdownlint-cli2` errors (`MD013`, `MD033`, `MD009`, `MD025`, `MD034`, `MD056`) and 42 broken links (40 wrong `../../` depth; 2 dangling `./scratch/coral-assets/order-service.coral` links). | `fix-in-place` | Slice 10 | S | Low |
| `P2-03` | `dev/designs/early-market-strategy/` — [06-handoff-website-0.2.18-and-wave1.md](../../../designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md) | Session handoff doc embeds obsolete `.worktrees/` paths violating `/mnt/data/worktrees/` policy and fails `MD013` (3 errors per `P7-01`), but remains actively needed for Part 1 §3 sub-route specs (`:64-69`), Part 2 Wave 1 launch pack (`:77-85`), and existing links (`slice-20/plan.md:24`). Fix the 3 `MD013` errors per `P7-01` and update `.worktrees/` paths + `0.2.18` note per `P6-07` in place. | `fix-in-place` | Slice 10 | XS | Low |
| `P2-04` | `dev/designs/early-market-strategy/` — [03-website-mockup-evaluation-guide.md](../../../designs/early-market-strategy/03-website-mockup-evaluation-guide.md) | Historical mockup scorecard with 61 broken `./mockups/...` links to an uncommitted scratch branch, 2 wrong-depth `../../` links, and 87 `markdownlint-cli2` errors (`MD013`, `MD033`, `MD009`, `MD040`). Convert dead mockup links to backticked historical references, fix the 2 repo links, add a historical status note, and normalize lint (or move to private archive outside this repo in Slice 9 HITL). | `deprecate-in-place` | Slice 10 | S | Low |
| `P2-05` | Program docs — [dev/README.md](../../../README.md) | Line 3 still states `The active release is **0.2.12** ([launch plan](releases/0.2.12/plan.md))`. Update to delegate active release identity to `PLAN.md` and link `dev/releases/0.2.18/plan.md`. | `fix-in-place` | Slice 10 | XS | Low |
| `P2-06` | Lint config — [.markdownlint-cli2.jsonc](../../../../.markdownlint-cli2.jsonc) | Lines 134–140 retain a dead legacy override for `dev/designs/release-0.2.4-closure.md` (file no longer exists in the public repo), and `packages/mcp-server/README.md` (`.markdownlint-cli2.jsonc:104`) has `0` lint violations and should also be removed from `overrides`. Among the remaining legacy override files, note `dev/ARCHITECTURE.md` has `4` `MD013` errors (not `3`; cross-reference `P4-03` for Slice 10 retirement). Remove the dead `release-0.2.4-closure.md` block and clean `packages/mcp-server/README.md` override; keep `dev/archive/**` ignore for parity with `check-markdown-links.mjs`. | `fix-in-place` | Slice 10 | XS | Low |
| `P2-07` | Developer notes — `dev/designs/anemone-v2/backups/parrotfishCore.v1-0214.ts.bak` and `visualStyle028.v1-0214.ts.bak` | Checked-in `.ts.bak` backup copies of `0.2.14` TypeScript files superseded by git history; zero references in `packages/` or `scripts/`. Required companion edit: `dev/designs/anemone-v2/anemone-v2-design-language.md:4-6` links both `.ts.bak` files, so deleting them requires simultaneously converting lines 5–6 to plain text / git references so `check-markdown-links.mjs` stays green. `keep` `dev/designs/anemone-v2/backups/anemone-v2-tokens.json` if still used as a token reference. | `delete` | Slice 10 | XS | Low |
| `P2-08` | `dev/designs/` — [node-26-upgrade.md](../../../designs/node-26-upgrade.md), [proposed-coral-dsl-spatial-intent.md](../../../designs/proposed-coral-dsl-spatial-intent.md), [proposed-graphir-changes-for-coral.md](../../../designs/proposed-graphir-changes-for-coral.md) | Completed/superseded design notes carry stale status headers (`Not adopted` despite Node `26.8.2` being the active release toolchain; `proposal` / `candidate` despite Language `1.3.0` and `@graph-ir/core@0.2.4` shipping). Mark headers as historical/superseded in place. | `deprecate-in-place` | Slice 10 | XS | Low |
| `P2-09` | `dev/designs/` — already-marked historical designs (`pwa-lifecycle.md`, `static-delivery.md`, `runtime-parser.md`, `editor-state.md`, `completion-evidence-closure.md`, `generation-retry-transport.md`, `graphir-coral-projection.md`, `spatial-generation-integration.md`) | Already explicitly labeled `Status: historical ...` and retained as architectural decision records; zero active lint or link errors. | `keep` | None (Slice 9 record) | XS | None |
| `P2-10` | Developer notes — `dev/designs/anemone-v2/mockups/`, `dev/designs/character-renderer-evidence/gnome-xephyr-20261013/`, `dev/designs/mermaid-transpiler/04-adversarial-review-and-fix-log.md` | `anemone-v2/mockups/sources/*.coral` is actively referenced by [scripts/coral-corpus-registry.json](../../../../scripts/coral-corpus-registry.json) (`id: "anemone-v2-design-mockups"`) and MUST stay (`keep`). `character-renderer-evidence/` and `04-adversarial-review-and-fix-log.md` are completed `0.2.8`/`0.2.17` R&D artifacts with zero test breakage; retain unless HITL chooses external archival (`archive`). | `keep` (`archive` optional for evidence/log) | None (Slice 9 record) | XS | Low |
| `P2-11` | Program docs — [CLAUDE.md](../../../../CLAUDE.md), [README.md](../../../../README.md), [dev/ROADMAP.md](../../../ROADMAP.md) | Stale program-doc statements: `CLAUDE.md:14` still cites `payload management carried from 0.2.17` (now allocated to `0.2.22`); `README.md:14` states `ten built-in diagram notations` instead of thirteen; `dev/ROADMAP.md` retains a `Planned for 0.2.5` heading (`:91`) and `0.2.10–0.2.12`/`:536-560` stale tense for already-shipped work (cross-referenced with `P6-07`). Coordinate fixes with Slice 3 and Slice 6 in Slice 9 to avoid duplicate edits. | `fix-in-place` (coordinate with Slices 3 & 6) | Slice 10 | XS | Low |
| `P2-12` | `dev/templates/` — [release-slice-planning-prompt.md](../../../templates/release-slice-planning-prompt.md), [slice-execution-prompt.md](../../../templates/slice-execution-prompt.md) | Active release-governance templates; verified 0 `markdownlint-cli2` errors and 0 broken links. | `keep` | None (Slice 9 record) | XS | None |
| `P2-13` | `dev/requirements/` & `docs/` — [dev/requirements/crosswalk.md](../../../requirements/crosswalk.md), [docs/embed/reference/language-specification-1.2.0.md](../../../../docs/embed/reference/language-specification-1.2.0.md), [docs/.markdownlint-cli2.jsonc](../../../../docs/.markdownlint-cli2.jsonc), active `docs/{use,embed,contribute}/` | `docs/**` passes `markdownlint-cli2` and `check-markdown-links.mjs` cleanly. `language-specification-1.2.0.md` is an intentional historical redirect to `1.3.0.md`. `crosswalk.md` maps legacy `R-001`–`R-067` IDs still cited in historical design notes. | `keep` | None (Slice 9 record) | XS | None |
| `P2-14` | `website/` — `website/dist/` | Local Vite build output ignored by `website/.gitignore` (`!! website/dist/` in `git status --ignored`); not committed repository cruft. | `keep` (gitignored build output) | None (Slice 9 record) | XS | None |

## 5. Slice 9 / Slice 10 Handoff Notes

1. **Hard gate before Slice 20:** Resolving `P2-01` through `P2-04` in Slice 10
   is required to bring `./node_modules/.bin/markdownlint-cli2` (469 -> 0) and
   `node scripts/check-markdown-links.mjs` (105 -> 0) back to a green baseline.
2. **Low-risk hygiene:** `P2-05` (`dev/README.md`), `P2-06` (dead/clean
   overrides in `.markdownlint-cli2.jsonc`), and `P2-07` (`.ts.bak` deletion
   paired with `anemone-v2-design-language.md:4-6` link conversion) are
   XS-effort cleanups with zero runtime or test risk.
3. **Deduplication:** `P2-11` overlaps with Slice 3 (`CLAUDE.md:14`) and Slice
   6 (`README.md`, stale docs); assign a single owner per file during Slice 9
   synthesis.
