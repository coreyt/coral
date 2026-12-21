# Coral 0.2.22 — Slice 70 Real-Artifact Adversarial Probe Results

Status: **Executed Locally on `dev/0.2.22` (`0.2.22` Candidate Build)** against
freshly built `dist/` artifacts in `/mnt/data/worktrees/dev-0.2.22` on Linux
`x86_64` (`Node v26.8.2`, `npm 12.0.2`), with `publicationAuthorized: false`
held locked in [renderer-candidate.json](../renderer-candidate.json).

## 1. Defects Found & Fixed via TDD (RED -> GREEN)

| ID | Target & Root Cause | Regression Test & Fix | Status |
| --- | --- | --- | --- |
| `D1` | `packages/render/src/markdown/vitepress.ts:303` — fast-path `!code.includes('coral') && !code.includes('CORAL')` silently skipped mixed-case fences such as ```` ```Coral ```` when the body contained no lowercase `coral` | Added RED test in `packages/render/test/markdownPlugins.test.ts`; replaced fast-path with `!/coral/i.test(code)`; verified `@vue/compiler-sfc` `0` errors/tips | **DEFECT FOUND & FIXED** |
| `D2` | `packages/render/src/diff/svgDiff.ts:508-516, 818-849` — overlay sanitizer omitted HTML/event elements (`iframe`, `object`, `embed`, `applet`, `audio`, `video`, `canvas`, `link`, `meta`, `base`, `form`, `input`, `button`, `textarea`, `select`, `handler`, `listener`) and dangerous URL/base attrs (`xml:base`/`base`, `src`, `action`, `formaction`, `poster`, `background`) | Added RED test in `packages/render/test/svgDiff.test.ts`; expanded `BLOCKED_OVERLAY_ELEMENTS` and added `BLOCKED_OVERLAY_ATTRS` stripped regardless of namespace prefix | **DEFECT FOUND & FIXED** |
| `D3` | `packages/render/src/markdown/vitepress.ts:178-199` — discovered live by Probe `P4`: `formatVitePressSfcFigureHtml` omitted `scopeSvgDomIds(...)`, causing duplicate DOM `id="..."` values across light/dark decoded SVGs on multi-diagram pages (`6` unique vs `14` total in 2-diagram RED test) | Added RED multi-diagram base64 DOM ID uniqueness check in `packages/render/test/markdownPlugins.test.ts`; wired `scopeSvgDomIds(..., \`${figureId}-light\`)` and `-dark`; rebuilt `@coral-viz/render` and re-ran Probe `P4` (`20/20` unique IDs) | **DEFECT FOUND & FIXED** |

## 2. Executed Real-Artifact Probes (`P1`–`P4`)

All probes ran against built `0.2.22` `dist/` outputs using disposable
`/tmp/coral-0222-hunt-*` directories, which were removed after completion.

### Probe P1 — Action, CLI, Filenames, Diffs & Fork-PR Safety: **PASS**

- **Artifacts:** `packages/render/dist/cli.js` (`--version` = `0.2.22`),
  `packages/render/dist/diff/index.js`, `action/runner.mjs`.
- **Adversarial filenames & determinism:** Published spaces, Unicode
  (`café — 概览.coral`), single quotes/backticks, and `--flaglike.coral` twice
  with byte-identical SHA-256
  `a83af444542fc63c4fbf2ea917dd531fbd2dc4e9c06cc1841add00f483dd0e5b`.
- **Git `baseRef` & symlink safety:** `extractBaseRefSvgs` extracted `5`
  regular SVG blobs, skipped committed `120000` symlink (`0` symlinks written),
  and rejected `--all`, `-n`, newline, and empty refs.
- **Shifted `viewBox` anchor diff:** Added upstream `edge` node; consensus
  `frameShift = { dx: 130, dy: -0.0001, alignedAnchors: 3, totalCommonAnchors:
  3 }`, `added: ["edge"]`, `movedCount: 0`, overlay emitted (`82,494` bytes).
- **Fault counters (`--check --prune-check`):** Exact exit `1` with
  `stale-count=1`, `missing-count=1`, `invalid-count=1`, `orphaned-count=2`.
- **Overlay sanitizer & sequence diff:** Rejected `DOCTYPE`
  (`SvgDiffParseError`); stripped `<iframe`, `<foreignObject`, `@import`,
  `xml:base`, `data:image/svg+xml`; real CLI-rendered `uml-sequence` diff
  detected `addedNodes: ["c"]`, `addedEdges: ["m2"]`.
- **PR comment & CLI boundaries:** Fork-PR `403` degraded cleanly on both GET
  and POST (`commentStatus: "skipped-permission"`, exit `0`, non-empty
  `GITHUB_STEP_SUMMARY`); cross-origin `Link: rel="next"` sent `Authorization`
  once on origin and `0` requests off-origin; `validateCoralVersion` rejected
  all `7` hostile specs; `--check` write-boundary exited `2`; manifest
  `../escape.svg` traversal blocked; `0` leftover `coral-action-*` temp dirs.

### Probe P2 — 2-Core Constrained (`taskset -c 0,1`) Browser Payloads, Chunks & Viewer XSS: **PASS**

- **Artifacts:** `packages/browser/dist/{coral-browser.js,chunks/*,
  coral-browser.iife.js,coral-browser.modern.iife.js,coral-viewer.js}` and
  `packages/browser/build/bundle-attribution.json` (version `0.2.22`).
- **Exact gzip-9 payload measurements:**
  - `./iife`: `866,000` B (`845.70 KiB <= 855 KiB`), `2` WOFF2 faces, `0`
    external/CDN URLs, `0` runtime fetches.
  - `./iife-modern`: `776,159` B (`757.97 KiB <= 816 KiB`); isolated `vm`
    rendered `anemone` cleanly and failed closed (`CoralRenderError`:
    `coral.browser.option.invalid` on `lowfi`, `coral.browser.render.failed` on
    `renderText`).
  - Transitive eager ESM graph: `255,778` B (`249.78 KiB <= 280 KiB`).
  - `./viewer`: `6,013` B (`5.87 KiB <= 15 KiB`).
- **Concurrency (`taskset -c 0,1`):** `4` batches x `6` parallel renders (`24`
  total mixing `lowfi`, `anemone`, `uml-sequence`, `renderText`, dark) finished
  in `139 ms` with `0` normalized SHA-256 drift and `0` duplicate DOM IDs.
- **Lazy chunk isolation (`module.registerHooks`):** `anemone` skipped `caveat`
  and `textRenderer`; `uml-sequence` skipped `engine`, `layout`, `caveat`, and
  `textRenderer`; `lowfi` loaded `caveat` and skipped `textRenderer`.
- **`./viewer` XSS & ShadowRoot isolation (`jsdom`):** Rejected `5/5` hostile
  SVGs (`<script>`, `<foreignObject>`, `onload=`, `javascript:` href, external
  `@font-face` URL) with `CoralRenderError` and `0` mounted hostile nodes;
  verified nested open ShadowRoots on dual-theme mount; `scanCoralViewers`
  reported `status: "error"` and `<coral-viewer>` dispatched
  `coral-viewer-error` without mounting hostile markup.

### Probe P3 — Live MCP Stdio JSON-RPC & `@coralVersion` Diagnostics: **PASS**

- **Artifacts:** Spawned `node packages/mcp-server/dist/index.js` over stdio
  and `packages/render/dist/cli.js`.
- **Protocol & version:** `initialize` reported `version: "0.2.22"`;
  `tools/list` returned all `7` tools; clean stderr startup banner only.
- **Optional-`profile` GraphIR `4.0.0`:** Zero uncaught `TypeError`s.
  Profileless spatial returned structured `coral.successor.display.unsupported`
  on `coral_layout`, `coral.validate.successor-catalog.unavailable` (`0` schema
  issues) on `coral_validate`, and succeeded on `coral_explain`. Profileless
  `interaction` returned `mcp.layout.sequence.unsupported` on `coral_layout`,
  structured validation/render errors, and succeeded on `coral_explain`.
- **`coral_generate`:** Omitted `edition` emitted `@coralVersion "0.2.21"` with
  `externalSystem` mapping and valid `infrastructure` `sync`/`async` relations
  (re-validated and laid out cleanly); explicit `edition: "0.2.8"` omitted
  `@coralVersion` and validated cleanly.
- **`@coralVersion` diagnostics parity (`8/8` cases):** Matched exact codes and
  case-insensitive `add @coralVersion "0.2.21"` (unpinned) vs
  `change @coralVersion to "0.2.21"` (under-pinned) hints across both live CLI
  `coral validate` (text stderr) and MCP `coral_validate`, while keeping
  unknown diagram type errors free of `@coralVersion` hints.

### Probe P4 — 2-Core Constrained (`taskset -c 0,1`) Markdown Plugins & `@vue/compiler-sfc`: **PASS (after `D3` fix)**

- **Artifacts:** Built `packages/render/dist/markdown/{remark,vitepress,astro}.js`
  and `@vue/compiler-sfc`.
- **VitePress multi-diagram SFC (`taskset -c 0,1`):** `4` mixed-notation
  diagrams (`architecture`, `flowchart`, `uml-sequence`, `infrastructure`)
  including mixed-case ```` ```Coral ```` fence (with no lowercase `coral` in
  body) and `{{ user.name }}`/`{{ v1 }}`/`{{ key }}` labels compiled cleanly
  through `@vue/compiler-sfc` (`0` errors, `0` tips, `0` leaked interpolations)
  in `597 ms`. Decoded all `8` base64 SVGs (`4` light + `4` dark): `20/20`
  globally unique DOM IDs, `104` verbatim `data-coral-part-id` attributes, `0`
  dangling `#id` refs.
- **Remark & Astro:** `8` SVGs each, `20/20` globally unique DOM IDs, `0`
  dangling `#id` refs.
- **Security & confinement:** `onError: "callout"` on `<script>`/`<img
  onerror>`/`{{ injected }}` emitted `0` `<script` tags, `0` inline handlers,
  `0` external URLs, and `0` SFC errors; both `../secret.coral` traversal and
  outside-root symlink failed closed with `0` secret bytes leaked.

## 3. Candidate Release & Policy Gates

- `npm run test:release-version`: **PASS** (`6/6`)
- `npm run test:release-closure`: **PASS** (all closure + packed-package +
  candidate-config suites)
- `npm run test:release-controls`: **PASS**
- `npm run check:workflow-policy` & `npm run test:workflow-policy`: **PASS**
- `npm run check:docs`: **PASS** (`38/38` + links + `3/3` dogfooded diagrams)
- `npm run test:capability-truth`: **PASS** (`16/16`)
- `npm run lint:md`: **PASS** (`0` issues)
- `node --test scripts/example-catalog.test.mjs`: **PASS** (`4/4`)

## 4. UNAVAILABLE / NOT RUN Targets

| Target | Reason |
| --- | --- |
| Windows x64 (`win32`) | Linux-only local host; verified by hosted `final_candidate=true` CI |
| macOS arm64 (`darwin`) | Linux-only local host; verified by hosted `final_candidate=true` CI |
| Hosted GitHub Actions `21`-cell `final_candidate=true` matrix | Runs remotely on `release/0.2.22` after local verification |
| `action.yml` npm-install mode (without `CORAL_LOCAL_CLI`) | Requires published `@coral-viz/render@0.2.22` on npm |
| Minimum-runtime `Node v24.19.0` (`smoke:api-compat-consumers`) | Local host runs `Node v26.8.2`; verified in hosted CI matrix |
| Physical mobile hardware (`test:e2e:on-device`) | No physical mobile test device attached to local Linux host |
