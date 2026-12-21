# Coral 0.2.22 — Slice 70 Plan: Pre-Tag Almost-Escape Hunt

Status: **Draft — Ready for Independent Plan Review** on branch `dev/0.2.22`
in `/mnt/data/worktrees/dev-0.2.22` (atop published `v0.2.21` / `5c22a725`),
following `almost-escape-hunt` methodology.

## 1. Mined Defect History (`v0.2.18`–`v0.2.21`) & `0.2.22` Risk Map

Inspecting tail pre-tag fixes and early post-release catches across the last
three releases (`v0.2.18` `f14edd1f`, `v0.2.20` `3403aeba`, `v0.2.21`
`5c22a725`, plus [0.2.21 closure](../../0.2.21/closure.md)) alongside the full
`0.2.22` candidate diff (`50` modified tracked files plus new `action/`,
`packages/render/src/diff/`, `packages/render/src/markdown/`,
`packages/browser/src/viewer.ts`, and `examples/`) surfaces five recurring
defect-injection classes:

| Mined SHAs & Evidence | Recurring Defect Class | `0.2.22` Attack Surface |
| --- | --- | --- |
| `f14edd1f` (`v0.2.18`), `0533d60d` (`v0.2.18`), `3403aeba` (`v0.2.20`) | **Consumer/CI isolation, packaging & security boundaries**: clean-room CI scripts pulling unavailable imports, adversarial input/XSS/origin leaks, dependency pin skew | Root `action.yml`, `action/runner.mjs` (`extractBaseRefSvgs`, `parseNextLinkUrl`, sticky PR comment pagination, `--ignore-scripts`), built `packages/render/dist/cli.js` (`publish`), `packages/browser/dist/coral-viewer.js`, `scripts/installed-browser-smoke.mjs` |
| `b7f257b7` (`v0.2.18`), `df2b0507` (`v0.2.18`), `9e8d7f11` (`v0.2.20`) | **2-core constrained concurrency, timing & geometry cliffs**: races and layout defects masked on 24-thread hosts but exposed under constrained CPU or adversarial shapes | Lazy ESM chunk loading in `packages/browser/dist/coral-browser.js` (`caveat`, `layout`, `engine`, `textRenderer`), `./iife` / `./iife-modern` / `./viewer` ceilings, Markdown plugin multi-diagram builds under `taskset -c 0,1` |
| `85f787fb` (`v0.2.21`), `6afbf1cf` (`v0.2.21`), `5c22a725` (`v0.2.21`) | **MCP/parser contract & edition-boundary regressions**: GraphIR `4.0.0` optional fields, `coral_generate` relation mapping bugs, grammar/edition diagnostic drift | Built `packages/mcp-server/dist/index.js` (`server.js`, `tools/layout.ts`, `tools/generate.ts`), `packages/language/src/parser/{candidate028,document028,header028}.ts`, `packages/diagram-editor/src/llm/*` |
| `c636d60b` (`v0.2.21`), `12a2a31e` (`v0.2.21`) | **Cross-surface SVG/DOM parity & serialization drift**: SVG `<defs>`/ID collisions, padding or `viewBox` framing shifts breaking downstream diff or host CSS/Vue compilers | `packages/render/src/diff/` pure-XML (`saxes`) anchor-aligned diff, `packages/render/src/markdown/{core,remark,vitepress,astro}.ts`, `packages/browser/src/viewer.ts` ShadowRoot isolation |
| `5c22a725` (`v0.2.21` tail catch after `bd28da51` CI run `50813401305`) | **Coverage floor, E2E selector & catalog-digest late catches**: `@coral-viz/mcp-server` coverage drop, stale `[data-coral-scene-edge-labels]` E2E selectors, silent catalog/docs drift | `test:coverage:gate` (`viz`, `mcp-server`, `diagram-editor`), Chromium + Firefox/WebKit E2E, frozen `0.2.8`–`0.2.21` SHA-256 catalog digests, `verify:website`, `build:online`/`verify:online`, `check:gitleaks`, `api-compat` |

## 2. Adversarial & Stress Probe Matrix (Built Artifacts Only)

All custom probe scripts and disposable git repositories MUST live strictly
under `/tmp/coral-0222-hunt-*` and be removed before candidate commit. No
probe may mutate live user directories, repo fixtures, or tracked worktree
files. Every probe runs against real built `dist/` outputs and enforces
non-vacuous oracles (never `rc == 0` alone).

### P1 — Consumer/Action Boundary, Filenames, Diffs & Fork-PR Safety

- **Target artifacts:** Built `packages/render/dist/cli.js` and
  `action/runner.mjs` executed against disposable `/tmp/coral-0222-hunt-p1-*`
  git repositories.
- **Adversarial scenarios:**
  1. Paths containing spaces, Unicode (`café — 概览.coral`), backticks, single
     quotes, and leading `--` option-like prefixes (`--flaglike.coral`).
  2. Renamed and deleted `.coral` sources under `--check --prune-check` to
     verify orphan detection, plus malformed `.coral`, missing SVG, and stale
     SVG tampering.
  3. Committed `baseRef` with symlink blob (`120000`) next to regular SVG
     blobs (`100644`) and hostile `baseRef` values (`--all`, `-n`, newline).
  4. Shifted `viewBox` PR diff: add a new node above pinned nodes so the SVG
     `viewBox` shifts, then run `action/runner.mjs` with `CORAL_BASE_REF` and
     `CORAL_DIFF_OUT_DIR`.
  5. Sticky PR comment hardening: fork-PR HTTP `403` degradation, non-PR issue
     skip, spoofed non-bot marker skip, and cross-origin or malformed
     `Link: rel="next"` header during pagination.
- **Non-vacuous oracles:**
  - Exact exit codes: `0` on clean publish/check and fork-PR `403`; `1` on
    stale, missing, invalid, and orphaned checks.
  - Exact `GITHUB_OUTPUT` counters (`stale-count`, `missing-count`,
    `invalid-count`, `orphaned-count`, `changed-count`) matching injected
    faults.
  - Byte-identical SHA-256 across repeated `coral publish` runs on identical
    inputs.
  - Anchor-aligned diff reports `diff.nodes.added` includes the new node,
    `diff.nodes.moved.length === 0` for unchanged pinned nodes, and emits a
    well-formed `<svg` overlay in `diff-out-dir`.
  - `extractBaseRefSvgs` skips `120000` symlinks (`0` symlink files written)
    and rejects leading-dash/control-char refs.
  - Cross-origin `Link: rel="next"` stops pagination after page `1` with `0`
    requests to off-origin hosts (confirming `Authorization: Bearer` never
    leaks cross-origin); fork-PR `403` yields `commentStatus ===
    'skipped-permission'` with non-empty `GITHUB_STEP_SUMMARY`.
  - Zero leftover temp directories after `runCoralAction` returns or throws.

### P2 — 2-Core Constrained Concurrency & Browser Payload/Chunk Parity

- **Target artifacts:** Built `packages/browser/dist/coral-browser.js` plus
  emitted `dist/chunks/*`, `dist/coral-browser.iife.js` (`./iife`),
  `dist/coral-browser.modern.iife.js` (`./iife-modern`),
  `dist/coral-viewer.js` (`./viewer`), and `packages/browser/build/`.
- **Adversarial scenarios (under `taskset -c 0,1`):**
  1. Launch parallel concurrent ESM renders mixing `lowfi`, `anemone`,
     `uml-sequence`, and `renderText` in the same process under 2-core
     preemption (`Promise.all` across repeated batches) to detect lazy-loader
     races or shared mutable state corruption.
  2. Run isolated `node --input-type=module` subprocesses with
     `module.registerHooks` verifying exact lazy chunk isolation per call path.
  3. Execute `./iife` and `./iife-modern` in isolated `vm` contexts and test
     `./viewer` (`mountCoralViewer`, `scanCoralViewers`, and `<coral-viewer>`
     custom element) in `jsdom` against hostile SVG payloads (`<script>`,
     `<foreignObject>`, `onload=`, `javascript:` href, external `@font-face`
     URL) alongside valid light/dark SVG pairs.
  4. Verify exact gzip-9 sizes of every emitted `packages/browser/dist/`
     artifact and run `npm run smoke:consumer`.
- **Non-vacuous oracles:**
  - Exact gzip-9 ceilings enforced: `./iife <= 855 KiB`, `./iife-modern <=
    816 KiB`, transitive eager ESM graph `<= 280 KiB`, and `./viewer <= 15
    KiB`, with exactly `2` embedded WOFF2 faces in `./iife` and `0` runtime
    network URLs.
  - Lazy chunk isolation: `anemone` render never loads `caveat` chunk;
    `uml-sequence` never loads ELK/spatial `layout` or `engine` chunks; SVG
    renders never load `textRenderer` chunk.
  - Every concurrent render produces normalized SVG SHA-256 identical to its
    sequential baseline (`0` cross-render drift or duplicate DOM IDs).
  - `mountCoralViewer` throws `CoralRenderError` (fail-closed) on every hostile
    payload with `0` `<script` or `<foreignObject` nodes mounted, while
    `scanCoralViewers` and `<coral-viewer>` report errors cleanly without
    mounting hostile nodes and mount accessible nested-ShadowRoot dual-theme
    SVGs for valid inputs.

### P3 — MCP Live Stdio JSON-RPC, Optional-`profile` GraphIR `4.0.0` & `@coralVersion`

- **Target artifacts:** Built `packages/mcp-server/dist/index.js` (`coral-mcp`
  stdio entry backed by `dist/server.js`) and built
  `packages/render/dist/cli.js`.
- **Adversarial scenarios:**
  1. Spawn `node packages/mcp-server/dist/index.js` over live stdio JSON-RPC:
     complete `initialize`, `notifications/initialized`, and `tools/list`,
     then invoke `coral_layout`, `coral_render`, `coral_generate`, and
     `coral_validate`.
  2. Send valid profileless spatial GraphIR `4.0.0` (no `profile` key) to
     `coral_layout` and `coral_render`.
  3. Send valid profileless `interaction` GraphIR `4.0.0` (no `profile` key,
     has `interaction`) to `coral_layout` and `coral_render`.
  4. Call `coral_generate` with omitted `edition` (default `"0.2.21"`),
     explicit `edition: "0.2.8"`, and `infrastructure` relations
     (`sync`/`async`).
  5. Feed unpinned (`@diagram infrastructure`, `@diagram erd`, `@symbol`,
     `[technology: "Go"]`, `[provider: "aws"]`) and under-pinned
     (`@coralVersion "0.2.8"` / `"0.2.9"`) `.coral` sources plus genuinely
     unknown types/fields to both CLI `coral validate` (text stderr) and MCP
     `coral_validate`.
- **Non-vacuous oracles:**
  - `tools/list` returns all `7` registered Coral tools with zero protocol
    errors or stderr crashes.
  - Profileless spatial GraphIR `4.0.0`: `coral_layout` returns finite numeric
    node positions and `width > 0 && height > 0` (`isError !== true`);
    `coral_render` emits valid `<svg` containing every node label.
  - Profileless `interaction` GraphIR `4.0.0`: `coral_layout` returns
    structured `isError: true` containing exact code
    `mcp.layout.sequence.unsupported` (no `TypeError` on `profile.id`);
    `coral_render` returns valid sequence `<svg`.
  - `coral_generate` with omitted `edition` includes `@coralVersion "0.2.21"`
    and parses with `0` diagnostics; explicit `edition: "0.2.8"` omits
    `@coralVersion` and parses cleanly under frozen `0.2.8` semantics.
  - Unpinned vs under-pinned diagnostics across CLI (text stderr) and MCP match
    exact codes (`header.diagram.unsupported`, `header.diagram.disabled`,
    `coral.symbol.local.edition`, `coral.syntax.node.field.unknown`,
    `coral.syntax.bracket.unknown-field`), match case-insensitively on
    `"add @coralVersion \"0.2.21\""` only when unpinned and `"change
    @coralVersion to \"0.2.21\""` only when pinned, and leave genuinely unknown
    diagram/field messages unaltered.

### P4 — Markdown Plugins & Vue SFC Compilation Under 2-Core Constraint

- **Target artifacts:** Built `packages/render/dist/markdown/remark.js`,
  `vitepress.js`, and `astro.js` plus workspace `@vue/compiler-sfc`.
- **Adversarial scenarios (under `taskset -c 0,1`):**
  1. Render multi-diagram Markdown pages (`>= 4` mixed-notation diagrams per
     page, including mixed-case ```` ```Coral ```` fences) through
     `remarkCoral`, `coralVitePressVitePlugin`, and `coralAstroIntegration`
     with light/dark output.
  2. Include Vue mustache syntax inside diagram labels (`{{ user.name }}`,
     `{{ v1 }}`, `{{ key }}`) and compile VitePress SFC output through
     `@vue/compiler-sfc` `parse` and `compileTemplate`, decoding emitted base64
     SVG data URIs for XML inspection.
  3. Attempt external `.coral` inclusion via parent traversal (`../secret.coral`)
     and symlinks pointing outside the configured root directory.
  4. Render malformed `.coral` containing `<script>alert(1)</script>` and
     `<img src=x onerror=alert(1)>`.
- **Non-vacuous oracles:**
  - `@vue/compiler-sfc` compiles rendered multi-diagram SFC templates with `0`
    errors, `0` tips, and `0` unescaped Vue interpolation expressions on
    `{{ ... }}` labels.
  - Across all light/dark SVG pairs on a multi-diagram page (including decoded
    base64 SVG XML from `coralVitePressVitePlugin`), every `id="..."` attribute
    is globally unique (`new Set(ids).size === ids.length`), every
    `data-coral-part-id` attribute matches its original source ID verbatim, and
    `0` dangling `#id` references exist.
  - Symlink and `..` traversal attempts fail closed (`CoralMarkdownRenderError`
    or rejected error) with `0` bytes read outside the configured root.
  - Malformed input emits escaped diagnostics with `0` `<script` tags, `0`
    inline `on*=` handlers, and `0` non-`www.w3.org` `http(s)://` URLs.

### P5 — Coverage Floors, E2E Selectors, Frozen Digests & Delivery Gates

Mined directly from the `v0.2.21` tail catch (`5c22a725`, CI run
`50813401305`), run the full regression and delivery gate suite locally:

- **Coverage floors:** `npm run test:coverage:gate` (`@coral-viz/viz`,
  `@coral-viz/mcp-server`, `@coral-viz/diagram-editor -- --maxWorkers=2`).
- **E2E suites:** `npm run test:e2e` (Chromium) and
  `npm run test:e2e:cross-browser` (Firefox + WebKit), verifying deferred
  `[data-coral-scene-edge-labels]` selectors and zero browser regressions.
- **Frozen editions & language truth:** Catalog digest tests across frozen
  `0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`, and `0.2.21`,
  `npm run check:language-spec`, and `npm run test:coral-corpus`.
- **Docs, website, online bundle, security & API compatibility:**
  `npm run lint:md`, `npm run check:docs`, `npm run test:capability-truth`,
  `npm run verify:website`, `npm run build:online && npm run verify:online`,
  `npm run check:gitleaks`, and `npm run api-compat`.
- **Non-vacuous oracles:**
  - `0` coverage floor misses across statements, branches, functions, and
    lines in every gated workspace.
  - `0` E2E test failures across Chromium, Firefox, and WebKit.
  - Exact SHA-256 equality on all frozen `0.2.8`–`0.2.21` catalog digests.
  - `0` gitleaks findings, `0` stale dogfood SVGs, `0` broken Markdown links,
    `0` `api-compat` breaks, and clean online + website verification manifests.

## 3. Target Environment Matrix

| Environment / Target | Status & Scope |
| --- | --- |
| Local Linux (`x86_64`, `Node v26.8.2`, `npm 12.0.2`, 24 logical CPUs) | **PLANNED (local)** (Probes `P1`–`P5`, full build, coverage, docs, website, online delivery, gitleaks, API compat) |
| 2-core constrained Linux (`taskset -c 0,1`) | **PLANNED (local)** (Probes `P2` concurrent ESM/chunk stress and `P4` multi-diagram Markdown/Vue SFC stress) |
| Headless Chromium, Firefox & WebKit (`Playwright`) | **PLANNED (local)** (Probe `P5` `test:e2e` and `test:e2e:cross-browser`) |
| Windows x64 (`win32`) | **UNAVAILABLE / NOT RUN** (Linux-only local host; verified by hosted `final_candidate=true` CI) |
| macOS arm64 (`darwin`) | **UNAVAILABLE / NOT RUN** (Linux-only local host; verified by hosted `final_candidate=true` CI) |
| Hosted GitHub Actions `21`-cell `final_candidate=true` matrix | **UNAVAILABLE / NOT RUN** (Executes remotely on `release/0.2.22` after local verification) |
| `action.yml` npm-install mode (without `CORAL_LOCAL_CLI`) | **UNAVAILABLE / NOT RUN** (Requires published `@coral-viz/render@0.2.22` on npm; local probes exercise built `CORAL_LOCAL_CLI` + `runner.mjs` directly) |
| Minimum-runtime `Node v24.19.0` (`smoke:api-compat-consumers`) | **UNAVAILABLE / NOT RUN** (Local host runs `Node v26.8.2`; verified in hosted CI matrix) |
| Physical mobile hardware (`test:e2e:on-device`) | **UNAVAILABLE / NOT RUN** (No physical mobile test device attached to local Linux host) |

## 4. Evidence Separation, Remediation & Cleanup Gate

- Record every probe outcome strictly under **PASS** (exact command, fixture,
  measured counts/bytes/latency), **FAIL / DEFECT FOUND** (minimal reproducer,
  root cause, blast radius), or **UNAVAILABLE / NOT RUN** (never conflate
  unavailable targets with PASS).
- Any verified defect requires TDD RED -> GREEN (failing regression test
  first, minimal fix, full impacted suite re-run) plus independent adversarial
  code review (`APPROVE`) before advancing to HITL Gate 2.
- Before handoff, terminate any stray background processes and delete all
  `/tmp/coral-0222-hunt-*` directories; commit only concise status receipts
  and regression tests.
