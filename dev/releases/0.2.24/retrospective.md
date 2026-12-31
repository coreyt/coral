# Coral 0.2.24 Release Retrospective

Recorded on 2026-12-30 after closing immutable release `v0.2.24`
([closure record](closure.md), product commit `66818d79`, tag SHA `8706dcf9`).

## 1. By the numbers

- **Scope shipped:** All 4 planned `0.2.24` workstreams (Slices 10–70 plus dual
  cross-model `FIN-1`–`FIN-2` hardening), keeping total notations frozen at
  `13`, published npm packages at `6`, `@coral-viz/language`'s DAG strictly
  `@graph-ir/core`-only, and frozen saved-source editions (`0.2.8`–`0.2.21`)
  bit-identical.
- **Diff size:** `198` files changed (`+41,057` / `-23,685` lines) across `9`
  atomic commits from `be96ebd8` to `66818d79`.
- **Verification:** `9,824` passing unit tests across `471` test files in 6
  workspaces, `345/345` Chromium E2E, `10/10` cross-browser smoke, `0`
  gitleaks findings, `0` high/critical audit advisories in root workspace and
  `website/`, and `21/21` green hosted CI jobs on the first attempt
  (`52793849892`).
- **Hosted CI attempts to green:** **`1`** (`21/21` green on the first
  `final_candidate=true` run, down from `3` in both `0.2.22` and `0.2.23`).
- **Published surfaces:** All 4 live and verified on the first workflow
  dispatch (6 npm packages via OIDC, production GitHub Pages, official MCP
  Registry `io.github.coreyt/coral@0.2.24` via GitHub OIDC, and immutable
  `v0.2.24` GitHub Release).

## 2. What went well

- **1-shot `21/21` green hosted CI achieved:** Enforcing the local **Pre-Push
  CI Parity Gate** (`ci:source`, `ci:contracts`, `ci:windows-risk`,
  `test:coral-corpus`, `test:online-delivery:integration`,
  `test:release-version`, `test:release-closure`, `smoke:consumer`) plus
  explicit Windows/macOS path-safety checks eliminated the multi-cycle CI
  churn seen in `0.2.22` and `0.2.23`.
- **`@coral-viz/browser` `./iife` headroom reclaimed (`-3.06 KiB`):**
  Build-time stubbing of `didYouMean.js` in `packages/browser/build.mjs`
  (guarded by an export-set parity check and runtime ESM/IIFE negative tests)
  plus strict `0 B` isolation of `@coral-viz/language/plan` brought `./iife`
  from `850.76 KiB` down to `847.70 KiB` (`7.30 KiB` below the `855 KiB` cap)
  even while shipping a new saved-source edition.
- **High-leverage Slice 70 (`almost-escape-hunt`) & dual cross-model `FIN-1`
  catches:**
  - Slice 70 real-artifact stress and fuzz probes under `taskset -c 0,1`
    ([probe results](slice-70/probe-results.md)) caught `D1` (diamond-DAG
    exponential memory explosion and duplicate getter read in `applyPlan.ts`,
    reduced from `773.84 ms` / `+200.43 MiB` to `2.76 ms` / `+0.19 MiB`),
    `D2` (`packages/browser/scripts/build.mjs` Windows `\\?\` extended-length
    path `stripQuery` ordering), `D3` (`sourceNavigation.ts` `uml-class`
    operation header spans omitting parameters and closing `)` plus dead
    `reservedSeqIds`), and `D4` (`execute.ts` / `sourceOwnedEdits.ts`
    `UNNAMED` edge regex misclassifying explicit `edge-1` and unconditionally
    renumbering surviving edges).
  - Independent full-release review by **Gemini Carbon (Medium)** and **Gemini
    Neon (XHigh)** caught `6` additional defects before Gate 2—including a JS
    `Proxy` `get(_, 'toJSON')` bypass in `applyPlan.ts`, `uml-state` default
    `transition` and camelCase relation mapping across `268/268` notation ×
    edition cases, and stale `examples/repo-publishing/` `0.2.24`
    pins—converging to unanimous `FIN-2` `APPROVE`.
- **Clean HITL Source-Notation Gate & zero-conflict grammar:** Presenting the
  complete before/after source, canonical printer, diagnostics, and grammar
  impact package at Gate 1 yielded clear approval for `@coralVersion "0.2.24"`
  and the default-edition policy (`0.2.24` for new files/CLI/generators,
  `0.2.8` preserved for unpinned `@diagram` headers), with byte-identical
  `tree-sitter-coral` and `spec/tree-sitter-028` parity (`0` conflicts).
- **Four-for-four first-dispatch publication:** `publish.yml` (`52853078025`),
  `pages.yml` (`52854313504`), `mcp-registry.yml` (`52854340031`), and
  `release.yml` (`52854789440`) all succeeded on the first attempt.

## 3. What hurt and root causes

- **Downstream `@coral-viz/render` transitive `domutils` advisory persists for
  fresh consumers:** Adding the `"domutils": "4.1.2"` override cleared `high`
  advisories inside both the root workspace and `website/`, so candidate CI
  passed with `0` high/critical findings. However, `release.yml`'s
  non-blocking post-publication consumer install audit still reported `2` high
  advisories (`svgo -> css-select -> domutils`) because npm `"overrides"` in a
  workspace/app do not propagate to external consumers installing
  `@coral-viz/render`.
- **Untrusted JS object validation at MCP boundaries is structurally fragile:**
  `coral_apply_plan`'s object-form `plan` input required three hardening passes
  (Slice 30 Zod 4 `__proto__` stripping, Slice 70 `D1` diamond-DAG OOM DoS, and
  `FIN-1` `Proxy` `toJSON` trap bypass). Validating arbitrary live JS objects
  at an untrusted boundary is much harder to seal than parsing raw JSON strings
  directly.
- **Scattered version-pin and Spec-version drift:**
  `scripts/packed-language-reader.mjs` hardcoded `SPEC.md 1.4.0` (caught
  locally by `smoke:consumer` in Slice 60 and fixed by version-gating `1.5.0`
  for `>= 0.2.24`), and `examples/repo-publishing/` missed the `0.2.24` pin
  bump (caught in `FIN-1`). Both should be enforced by automated release tests
  rather than reviewer memory.
- **Gitignored build artifacts tripped local `check:gitleaks`:** Stale
  gitignored `build/` and `candidate-artifacts/` directories triggered a false
  positive during local secret scanning until cleaned before promotion.
- **Long single-session coordination overhead:** Running Slices 10–70 plus
  `FIN-1`/`FIN-2` and publication in one long session triggered context
  compaction and extra coordination overhead; rotating coordinator sessions
  every `2–3` slices (`release-slice-loop`) keeps context crisp.
- **Uncoached `V1`–`V4` usability cohort still pending:** Human engineers have
  not yet logged uncoached sessions in `dev/releases/0.2.22/usability/`;
  ergonomic testing will commence once `#6` canvas waypoint setting is ready in
  `0.2.26` ahead of `Show HN`.

## 4. Action items carried into 0.2.26

1. **Resolve upstream `svgo -> css-select -> domutils` dependency in
   `@coral-viz/render` (Slice 10):** Upgrade or replace `svgo` once an upstream
   release pulls `domutils >= 4.1.2` (or evaluate dropping `svgo` if unused on
   the hot path) so fresh downstream `npm install @coral-viz/render` installs
   report `0` high/critical advisories without consumer-side overrides.
2. **Add `examples/repo-publishing/` and Spec-version guards to
   `scripts/release-version.test.mjs`:** Turn the Slice 60 and `FIN-1` drift
   catches into permanent automated assertions.
3. **Keep untrusted MCP/plan inputs strictly JSON-validated:** Apply the
   diamond-DAG, `Proxy`, and prototype-pollution guards consistently to any new
   `#6` waypoint or `#9b` sequence plan operations.
4. **Preserve the local Pre-Push CI Parity Gate, `smoke:consumer`, and `2–3`
   slice session rotation:** Keep running the full parity gate (`ci:source`,
   `ci:contracts`, `ci:windows-risk`, `test:coral-corpus`,
   `test:online-delivery:integration`, `test:release-version`,
   `test:release-closure`, `smoke:consumer`) before pushing `release/0.2.26` to
   repeat `1-shot 21/21` hosted CI.
5. **Keep `@coral-viz/browser` `./iife` `<= 850 KiB` (`7.30 KiB` margin):**
   Continue tracking `./iife` gzip-9 size at every slice boundary touching
   `@coral-viz/language` or `@coral-viz/render`, keeping `#6` waypoint routing
   and `#9b` sequence editing logic out of the browser bundle.
6. **Clean gitignored `build/` / `candidate-artifacts/` before `check:gitleaks`
   (or scope `.gitleaks.toml`):** Prevent stale local build outputs from
   generating secret-scan noise during local qualification.
7. **Commence `3–5` uncoached ergonomic `V1`–`V4` sessions once `#6` canvas
   waypoint setting lands in `0.2.26`:** Update the usability kit with `#6`
   waypoints and the 8-step flagship acceptance journey, pause after `#6` for
   real engineer sessions (`0` workarounds target), and fold observed friction
   into `0.2.26` before `Show HN`.
