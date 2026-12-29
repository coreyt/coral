# Coral 0.2.24 — Slice 70 Plan: Pre-Tag Almost-Escape Hunt

Status: **Revised After Independent Adversarial Plan Review** on branch
`dev/0.2.24` in `/mnt/data/worktrees/dev-0.2.24` (`HEAD` `6d423aae`, atop
`origin/main` `ffc4279a` / published `v0.2.23` `d75ef026`), following the
`almost-escape-hunt` protocol.

## 1. Candidate Diff & Touched Subsystems (`origin/main..HEAD`)

Six atomic commits (`be96ebd8`, `c8978fa3`, `bad84ea4`, `40b77392`, `0d6c26f8`,
`6d423aae`) modify `193` files (`+39,625` / `-23,672` lines, including
generated `packages/tree-sitter-coral/src/parser.c`).

| Subsystem | Scope | Key Boundaries & Caps |
| --- | --- | --- |
| `packages/language` (`45` files, `+6,043/-232`) | `src/sha256.ts`, `src/plan/*`, `0.2.24` parser/printer/header/transpiler, Spec `1.5.0` | `@graph-ir/core`-only DAG; `PLAN_LIMITS` (`64 KiB` response, `4 KiB` string, `16` depth, `32` ops, `200` nodes, `400` relations); frozen `0.2.8`–`0.2.21` digests |
| `packages/render` (`14` files, `+1,555/-104`) | `src/planRuntime.ts`, `successorSourceProjection028.ts`, `successorSourceWriter028.ts`, `catalogDigest028.ts`, CLI `0.2.24` | `createInstalledPlanRuntime`, `buildNotationCapability` (`13` notations), `verifyExportGraph`, `previewGeometry` (dynamic ELK import) |
| `packages/mcp-server` (`14` files, `+2,104/-63`) | `src/tools/planSnapshot.ts`, `src/tools/applyPlan.ts`, `src/server.ts`, `generate.ts`, `convert.ts` | `7 -> 9` stdio tools; `MAX_PLAN_OBJECT_NODES = 4,096`; strict pre-Zod object walk; pure source-in/out (zero FS writes in plan tools); `0.2.24` default edition |
| `packages/browser` (`5` files, `+194/-21`) | `scripts/build.mjs` `didYouMean.js` stub, forbidden-module guard, `bundle.test.ts` | `./iife <= 855 KiB` (headroom target `<= 850 KiB`), `./iife-modern <= 816 KiB`, eager ESM `<= 280 KiB`, `./viewer <= 15 KiB`, `0 B` `plan`/`didYouMean` |
| `packages/tree-sitter-coral` (`9` files, `+25,411/-19,672`) | `grammar.js`, `queries/highlights.scm`, regenerated `src/parser.c`, corpus & parity tests | Parity with `spec/tree-sitter-028/` and `0.2.24` shorthand, inferred IDs, UML members, and unguarded `} else {` |
| `packages/viz` (`9` files, `+484/-10`) | `TextEditor.tsx`, `SequenceDiagram.tsx`, `CompatibilityEdge.tsx`, nav primitives | `#9a` explicit reveal / selection hooks with zero typing-time noise |
| `packages/diagram-editor` (`38` files, `+3,076/-3,349`) | `src/sourceNavigation.ts`, `NavigationContextMenu.tsx`, `llm/plan/` rewire to shared kernel | Bidirectional `#9a` jump spans; Vite aliases to `@coral-viz/language/plan` & `@coral-viz/render/plan-runtime` |
| `scripts`, `action`, `.github`, `docs`, `e2e`, `website`, `dev`, `examples`, root (`59` files) | `0.2.24` version pin, `consumer-smoke.mjs`, `verify-packed-language.mjs`, `online-delivery` `26/23`, E2E `#9a`, `website` `domutils@4.1.2` override | `6` published packages, `13` notations, `26` API inventory entries / `23` modules, `0` high/critical audit advisories |

## 2. Mined Historical Defect Classes (`v0.2.21`–`v0.2.23`)

Derived from tail-end pre-tag fixes, hosted-CI catch commits, and the
[0.2.22](../../0.2.22/retrospective.md) and
[0.2.23](../../0.2.23/retrospective.md) retrospectives (every SHA verified in
`git log`):

| Mined SHAs & Release | Recurring Defect Class | `0.2.24` Attack Surface |
| --- | --- | --- |
| `f068abd3` (`v0.2.22`), `4d288ad5` (`v0.2.22`), `3c404898` (`v0.2.23` `D1`–`D4`) | **Cross-platform path, drive-letter, ADS & API-inventory blind spots**: unnormalized `globSync()`/`path.relative()` backslashes, `C:\...` hitting URL-scheme regexes, NTFS ADS (`:`), trailing `.`/space, reserved names (`CON`–`LPT9`), macOS `tmpdir()` symlink mismatch, POSIX-only symlink tests, `online-delivery` count drift | `packages/browser/scripts/build.mjs`, `packages/language/test/grammar028TreeSitter.test.ts`, `packages/mcp-server/test/plan-tools.test.ts`, `scripts/online-delivery.integration.test.mjs`, `scripts/consumer-smoke.mjs`, sibling `serve/pathSafety.ts` and `mcp-server/src/tools/render.ts` |
| `d75ef026` (`v0.2.23`) | **Node HTTP error teardown TCP `RST` on Windows Winsock**: immediate `sock.destroy()` on `413` `> 2 MiB` aborted headers before Windows clients drained the response | `packages/render/src/serve/server.ts:132-141` and all `createServer(` sites across `packages/`, `scripts/`, and `action/` |
| `45c5a369` (`v0.2.23`), `fb555d25` (`v0.2.22`) | **Unregistered embedded Coral corpus & loss-code drift**: test snippets omitted from `scripts/coral-corpus-registry.json` or loss-category lists passing `verify` yet failing `ci:contracts` | New `0.2.24` snippets in `packages/*/test/*.test.ts(x)`, `source-0224-edition.coral`, `packages/tree-sitter-coral/test/corpus/coral-028.txt` |
| `61ce4e17` (`v0.2.23`), `9b03c535` (`v0.2.23`), `5c22a725` (`v0.2.21`) | **Cross-surface contract, default & version-pin drift**: `action/` version drift, default style/edition mismatch, MCP relation mapping bugs, and stale revision / auth guards | `coral_plan_snapshot` / `coral_apply_plan` (`9` tools), `coral_generate` `0.2.24` default vs `0.2.8` explicit, `server.ts`/`server.json`/`action/` `0.2.24` pins |
| `12a2a31e` (`v0.2.21`), `6afbf1cf` (`v0.2.21`), `85f787fb` (`v0.2.21`), `c636d60b` (`v0.2.21`) | **Layout/geometry, empty container, parser/writer parity & canvas edge cases**: padding loss in final scene, empty braced containers failing first child edit, parser vs projection ID drift, and DOM/editor range bugs | `@coral-viz/language/plan` + `@coral-viz/render/plan-runtime` (`previewGeometry`, `keepCanvas`), `0.2.24` shorthand/collision-avoiding IDs, `#9a` `sourceNavigation.ts` |
| `680c48ec` (`v0.2.22`) | **Transpiler / importer fallback & diagnostic regressions**: lost unparsed-line diagnostics or fallback diagram drift on unsupported syntax | Mermaid-to-`0.2.24` transpilers (`class`, `er`, `flowchart`, `sequence`, `state`) and elided derived IDs |

## 3. Static Cross-Platform & Winsock Audit (`origin/main..HEAD`)

All `156` modified/added files under `packages/`, `scripts/`, and `action/`
were scanned for `globSync`, `path.relative`, `path.resolve`/`join`/`basename`,
URL-scheme / `new URL(` checks, `symlink`/`mkdtemp`/`tmpdir`/`realpath`,
`createServer` / `sock.destroy`, and Windows reserved-name / ADS / trailing
dot-space handling. Sibling `0.2.23` hotspots (unchanged in `origin/main..HEAD`)
were re-verified.

| Audited File(s) | Checks Verified | Finding |
| --- | --- | --- |
| `packages/browser/scripts/build.mjs` | `normPath` / `posix` normalize `\`, strip `?`/`#` and `//?/`, lowercase on `win32`; line `476` normalizes `relative(repoRoot, id)`; `assertNoForbiddenBundledModules` uses `posix(id)` | Clean |
| `packages/browser/test/bundle.test.ts` | Lines `138`, `595`, `609`: all `globSync()` results call `.replaceAll('\\', '/')`; line `581` `handle.destroy()` is viewer DOM handle (not socket) | Clean |
| `packages/diagram-editor/test/starterPackIsolation.test.ts` (sibling) | Lines `25`, `50`, `59`: `globSync()` results normalized with `\` -> `/` | Clean |
| `packages/language/test/grammar028TreeSitter.test.ts` | Line `149` `globSync('**/*.coral', ...)` passed to `join(root, path)`; line `37` `mkdtempSync` without `realpathSync` (no containment check) | **`S1`** (Low/cosmetic): `mismatches` error array omits `.replaceAll('\\', '/')` |
| `packages/mcp-server/test/plan-tools.test.ts` | Line `988` uses `realpathSync(mkdtempSync(join(tmpdir(), ...)))`; `git merge-file` via `execFileSync` (no shell); line `27` `fileURLToPath(new URL(...))` | Clean |
| `packages/mcp-server/src/tools/render.ts` (sibling) | `isInsideDir` / `validateOutputPath`: normalizes `\`, checks `/^[A-Za-z]:/`, rejects `:`, trailing `.`/space, `WINDOWS_RESERVED_NAME_RE`, traversal, symlinks | Clean |
| `packages/render/src/serve/pathSafety.ts` (sibling) | `normalizeRelativeCoralPath` & `isContainedInRoot`: `\`, drive-letter, `:`, trailing `.`/space, `WINDOWS_RESERVED_NAME_RE`, `realpath`, short-write loop | Clean |
| `packages/render/src/serve/server.ts` (sibling) | Sole `sock.destroy()` site in repo (line `137`): wrapped in `sock.end()` + `500 ms` unref'd `destroy()` fallback + `clearTimeout(timer)` on `'close'` | **`S5`** (Info): verified graceful teardown; `0` raw resets |
| `packages/render/src/markdown/core.ts` (sibling) | Line `976` `pathMod.relative`: checks `../`, `..\`, and `pathMod.isAbsolute(rel)`; drive-letter check precedes URL-scheme branch | Clean |
| `action/runner.mjs` | Line `233` `relative`: checks `../`, `..\`, and `isAbsolute`; `new URL()` strictly for HTTP `apiBase` & pagination `Link` header | Clean |
| `scripts/consumer-smoke.mjs` | Line `88` normalizes `file:` URI; line `485-486` checks `startsWith('..')` and `isAbsolute(inside)` | **`S3`** (Info): over-strict only on hypothetical `..name.js` |
| `scripts/online-delivery.integration.test.mjs` & `online-delivery.test.mjs` | `createServer` torn down via `server.close(...)`; no `sock.destroy()` | Clean |
| `scripts/example-catalog.test.mjs`, `scripts/verify-packed-language.mjs`, `scripts/verify-packed-tree-sitter.mjs` | `mkdtemp`/`mkdtempSync` without `realpathSync`; no `realpath`-vs-raw containment checks | **`S4`** (Info): benign today |
| `packages/mcp-server/src/tools/applyPlan.ts` | Pure in-memory tool; pre-Zod object walk | **`S6`** (P1 latent): diamond-DAG shared-ref string explosion bypasses `MAX_PLAN_OBJECT_NODES`; double-read on `args.plan` getter |
| `packages/diagram-editor/src/sourceNavigation.ts` | Pure offset/AST navigation | **`S2`** (Low): dead `reservedSeqIds` at line `341`; **`S7`** (P1 latent): operation spans omit parameters & closing `)` when `returnType`/modifiers absent |
| `packages/language/src/plan/execute.ts` & `sourceOwnedEdits.ts` | Pure mutation kernel; zero FS/HTTP/DOM | **`S8`** (P1 latent): `UNNAMED = /^edge-\d+$/` misclassifies explicit `edge-1 = a -> b` in `0.2.24` |
| `packages/diagram-editor/src/llm/plan/stage.ts`, `packages/tree-sitter-coral/test/source-028-parity.test.mjs`, `scripts/release-closure.test.mjs`, `scripts/renderer-candidate-config.mjs` | Static `import.meta.url` relative specifiers or browser `Worker` module URLs | Clean |

## 4. Adversarial & Stress Probe Plan (Built Artifacts Only)

All probes execute against real built `dist/` artifacts inside disposable
`/tmp/coral-0.2.24-hunt-*` directories (cleaned up by explicit PID/path before
handoff). Zero live user directories or tracked fixtures may be mutated. Every
probe enforces explicit **non-vacuous oracles** (never exit code `0` alone).

### P1 — `language/plan` & `render/plan-runtime` (`taskset -c 0,1`)

- **Artifacts:** `packages/language/dist/plan/index.js`,
  `packages/render/dist/planRuntime.js`.
- **Scenarios:**
  1. Snapshot -> valid plan -> apply -> re-parse -> re-snapshot across all `13`
     notations (both LF and CRLF `\r\n`, pinned nodes, trailing comments,
     editions `0.2.8`–`0.2.24`).
  2. Hostile `decodePlanResponse` fuzzing: invalid UTF-8 / lone surrogates,
     duplicate JSON keys, `__proto__` / `constructor` / `toJSON`, `17`-level
     nesting (`> 16`), multi-byte UTF-8 boundary (`65,536` chars > `65,536`
     bytes and `4,096`-byte emoji string), `33` ops (`> 32`), `201`-node and
     `401`-relation graphs.
  3. Pure `@coral-viz/language/plan` isolation & hash parity: scan built JS
     for zero render/ELK/React/DOM/Node imports; cross-check `sha256Hex028`
     against `node:crypto` SHA-256 on empty, ASCII, multi-byte UTF-8, emoji,
     and `> 64 KiB` strings; verify `HEADER_MANIFEST_028['0.2.24']` catalog
     digest parity against `0.2.21` verbatim.
  4. `previewGeometry` + `executePlanWithGeometry` using real operations:
     `layout.relative`, `layout.arrange` (`row`/`column`), `layout.boundary`
     (`diagram`/`group`), and `keepCanvas`, plus `uml-sequence` refusal
     (`coral.plan.spatial.measure`).
  5. Explicit vs unnamed `0.2.24` edge deletion (`edge-1 = a -> b` alongside
     unnamed `b -> c`, probing `S8`).
  6. `50`-iteration repeated snapshot/apply loop checking state isolation,
     determinism, latency, and RSS.
- **Non-vacuous oracles:** exact `PlanDecodeError.category` on every hostile
  input; exact `node:crypto` SHA-256 parity (`100%`); exact
  `HEADER_MANIFEST_028['0.2.24']` == `'0.2.21'` catalog digest equality; finite
  rects with `<= 0.5 px` geometry tolerance; `coral.plan.spatial.measure` on
  `uml-sequence`; `0` lone `\n` in CRLF round-trips; `0` dropped pins/comments;
  `0` forbidden imports in `dist/plan/`; identical output SHA-256 across
  repeats; `< 500 ms` non-spatial / `< 3,000 ms` ELK spatial; peak RSS delta
  `< 150 MiB`.

### P2 — Stdio `coral_plan_snapshot` & `coral_apply_plan` (`taskset -c 0,1`)

- **Artifacts:** `node packages/mcp-server/dist/index.js` over stdio JSON-RPC
  and direct `packages/mcp-server/dist/tools/applyPlan.js` for JS-only hostile
  object-form values (`S6`).
- **Scenarios:**
  1. `initialize` (`0.2.24`), `notifications/initialized`, `tools/list`.
  2. Partial snapshots (`selection` + `limits: { nodes: 2, relations: 2 }`),
     cross-view token replay, stub-ref write attempt, over-limit bounds
     (`nodes: 201`, `relations: 401` -> `isError: true`).
  3. Hostile object-form `plan` probe against `handleApplyPlan`: `__proto__`,
     `toJSON`, getters (including getter on `args.plan`), cycles, `NaN`,
     `Infinity`, `undefined`, `BigInt`, symbol keys, sparse arrays, `[]`,
     `Date`, `Proxy`, and **diamond-DAG string explosion** (`depth 12` with
     `100 KiB` shared leaf).
  4. Slice 30 x Slice 40 shorthand matrix under `coral_apply_plan`: `service`,
     `service as "API"` (`entity.label.set` + `unset`), `[symbol: ...]`,
     `@ (10, 20) pinned`, `group { }` + `node.add`, `uml-class` `class { }` /
     `class as "User"` + `entity.label.set` + anonymous/omitted-visibility
     members, and explicit `edge-1 = a -> b` vs unnamed edge deletion.
  5. Stale `expectedRevision`, `no_change`/`clarify` non-execution, raw
     duplicate keys, raw `__proto__`, `70 KiB` JSON, `measureLayout: true` on
     `uml-sequence`, `git merge-file` LF/CRLF disjoint (`0`) and conflict (`1`)
     checks (marking `UNAVAILABLE` if sandbox returns `EPERM`), `10`-request
     burst, and `coral_generate` default (`0.2.24`) vs explicit `0.2.8`.
- **Non-vacuous oracles:** exact `9` sorted tool names; `ok: false` + exact
  `refusal.code` + `source === undefined` on every refusal; `isError: true`
  only for MCP-schema errors; diamond-DAG returns `coral.plan.decode.resources`
  in `< 5 ms` with bounded RSS; zero FS mutation by plan tools (directory
  snapshot unchanged); `git merge-file` exit `0` (`0` lone `\n` in CRLF) / `1`
  on conflict; clean EOF shutdown `< 3,000 ms`; peak RSS `< 200 MiB`.

### P3 — `0.2.24` Fuzz, Tree-Sitter & Transpilers (`taskset -c 0,1`)

- **Artifacts:** built `packages/language/dist/index.js`,
  `packages/render/dist/index.js`, and native `packages/tree-sitter-coral`.
- **Scenarios:**
  1. Non-leakage matrix: every `0.2.24`-only construct (node shorthand,
     anonymous word-visibility UML members, compact omitted-visibility UML
     members, unguarded `} else {` in `uml-sequence` `alt`, inferred-ID
     collision avoidance) under unpinned, `0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`,
     and `0.2.21` headers.
  2. Explicit-vs-inferred ID collision stress across `edge-1`/`edge-2`/
     `activation-1`/`fragment-1`/`note-1`/`region-1`/`group-1` and participants.
  3. Round-trip `parse(print(parse(src)))` + Tree-Sitter parity across valid
     `0.2.24` shorthand, nested containers, CRLF, Unicode labels, `//` line
     comments, and `200`-node docs; hostile malformed inputs (unclosed
     `{`/`[`/`"`/`//`, `2,000`-deep nesting, `20 KiB` line, stray/duplicate
     `else`, NBSP `\u00a0`, zero-width/control chars).
  4. Mermaid transpiler (`flowchart`, `sequence` `alt`/`else`, `class`, `er`,
     `state`) -> `0.2.24` Coral -> re-parse -> Tree-Sitter parity.
  5. `npm run test:coral-corpus`.
- **Non-vacuous oracles:** `6/6` pre-`0.2.24` editions reject each construct
  with exact diagnostic codes (`0` leakage); `0` duplicate IDs across parser,
  `projectInstalledSourceToSuccessor028`, and writer; semantic equality on
  `projectInstalledSourceToSuccessor028` across round-trips;
  `tree.rootNode.hasError === false` on all valid inputs; `0` throws and
  `< 100 ms` per hostile input under `taskset -c 0,1`; `test:coral-corpus`
  exit `0`.

### P4 — `#9a` `sourceNavigation` Stress & Fuzz (`taskset -c 0,1`)

- **Target:** `packages/diagram-editor/src/sourceNavigation.ts` against real
  built `@coral-viz/language` and `@coral-viz/render` parsers.
- **Scenarios:**
  1. Large deeply nested containers (`50`-level nesting and `200`-node docs in
     both LF and CRLF `\r\n`).
  2. `0.2.24` shorthand plus colliding `edge-1`/`note-1`/`fragment-1`/
     `activation-1`/`region-1`/`group-1` IDs (probing `S2`).
  3. `uml-sequence` `alt`/`else`/`and` (guarded and unguarded `0.2.24`
     `} else {`), nested `activation`/`region`, comments/strings containing
     `else`/`and`, and wildcard `* -> a` / `a -> *` messages.
  4. `uml-class` anonymous word-visibility, compact omitted-visibility, tight
     spacing, and operation signatures with parameters and no return type
     (probing `S7`), plus `erd` columns, `state-behavior`, `port`, and `route`.
  5. Malformed/in-progress typing (unclosed braces, dangling arrows, mid-quote
     EOF, empty string, out-of-bounds offsets, `\r` vs `\n` offsets) plus
     legacy Mermaid/DOT/PlantUML IDs containing regex metacharacters (`a+b`,
     `x(1)`).
- **Non-vacuous oracles:** `0 <= start <= end <= source.length`, `line >= 1`,
  `column >= 1`, exact line/column match with independent `\n` scan, no `\r`/
  `\n` inside single-line headers; `100%` sequence ID parity against
  `projectInstalledSourceToSuccessor028(source).graph.interaction`; operation
  span includes full `(params)` and closing `)`; port/compartment ranges
  anchor on their own line; `0` throws; `200`-node sweep `< 200 ms`.

### P5 — Browser Bundles, Forbidden Modules & Runtime (`taskset -c 0,1`)

- **Artifacts:** `packages/browser/dist/{coral-browser.js,chunks/*.js,
  coral-browser.iife.js,coral-browser.modern.iife.js,coral-viewer.js}` and
  `packages/browser/build/{bundle-attribution.json,bundled-packages.json}`.
- **Scenarios:**
  1. Independently recompute raw and gzip-9 bytes for every bundle/chunk and
     check budgets (`./iife <= 855 KiB` / target `<= 850 KiB`,
     `./iife-modern <= 816 KiB`, eager ESM `<= 280 KiB`, `./viewer <= 15 KiB`).
  2. Scan raw bundle text and module attribution with the unmangled markers
     from `bundle.test.ts` (`amazonwebservices`, `googlecloud`, `pinecone`,
     `bigquery`, `foreignkey`, `sequenceFlow`, `dataAssociation`,
     `Valid options: `, `/Did you mean [^;]{1,120},? or /`, `coral-plan/1`).
  3. Verify `packageVersion === "0.2.24"`, `<= 2` WOFF2 faces in `./iife`, `0`
     external/CDN URLs, `0` runtime `fetch`/`XMLHttpRequest`, zero
     `window.goog`, and `|sum(shareOfTotalPreMinifyRaw) - 1.0| <= 0.001`.
  4. Runtime probes under `taskset -c 0,1`: full `./iife` concurrent render
     determinism (`lowfi`, `anemone`, `uml-sequence`, `0.2.24` shorthand,
     `renderText`); `./iife-modern` `vm` smoke (`anemone` OK, `lowfi` &
     `renderText` fail closed); `./viewer` `jsdom` XSS rejection & ShadowRoot
     mount.
- **Non-vacuous oracles:** exact byte equality between recomputed raw/gzip-9
  counts and `bundle-attribution.json`; `0` forbidden markers; `<= 2` WOFF2
  faces; `0` external URLs or `window.goog`; `|sum - 1.0| <= 0.001`; `0`
  normalized SHA-256 drift and `0` duplicate DOM IDs; `./iife-modern` and
  `./viewer` fail closed on unsupported/hostile inputs; exact `0.2.24` version.

### P6 — Path Safety, Winsock, Website SVGO & Contracts (`taskset -c 0,1`)

- **Artifacts:** `packages/render/dist/cli.js` (`serve`),
  `packages/mcp-server/dist/index.js` (`coral_render`),
  `packages/browser/scripts/build.mjs` helpers, `website/node_modules/svgo` +
  `domutils@4.1.2`, and `website/scripts/generate-diagrams.mjs`.
- **Scenarios:**
  1. Live `coral serve --no-open --port 0` under `taskset -c 0,1` on disposable
     `/tmp/coral-0.2.24-hunt-p6-*` with valid session token & `Origin`: send
     oversized `> 2 MiB` `PUT /api/file` requests (declared `Content-Length`
     and chunked streaming).
  2. Hostile `coral serve` paths with valid auth: ADS (`app.coral:ads.coral`),
     trailing space (`sub%20/a.coral`), reserved names (`NUL.coral`,
     `CON.coral`, `COM1.coral`), backslash traversal (`..\\secret.coral`), and
     outside symlink pointing to a canary secret file.
  3. Live `coral_render` spawned with `cwd` inside `/tmp/coral-0.2.24-hunt-p6-*`
     and canary secret outside jail: test `CON.svg`, `out.svg:stream`,
     `../escape.svg`, and outside symlink `outputPath`.
  4. Synthetic Windows-path check on `build.mjs` `normPath`/`posix` semantics
     (`C:\repo\...`, `\\?\C:\repo\...`, mixed slashes).
  5. `website/` `domutils@4.1.2` / `svgo.optimize()` runtime smoke (optimizing
     a real Coral SVG with CSS selectors and verifying version `4.1.2`) plus
     `website/scripts/generate-diagrams.mjs --check` or disposable `/tmp`
     `vite build` verification.
  6. Offline checks (`test:release-version`, `verify-packed-*.mjs` if offline;
     mark registry/network probes `UNAVAILABLE` if offline).
- **Non-vacuous oracles:** exact HTTP `413` + valid JSON body with `0`
  `ECONNRESET` on Linux loopback (native Windows Winsock `RST` remains scoped
  to remote `win32` CI); exact HTTP `400`/`403` and `0` canary bytes leaked on
  hostile paths; `isError: true` and `0` outside bytes written for every
  hostile `outputPath`; `svgo.optimize()` outputs valid `<svg` with resolved
  `domutils === "4.1.2"` and `0` thrown selector errors; clean `SIGINT` exit
  `< 3,000 ms` with `0` orphans.

### P7 — CLI `0.2.24` Surface (`guide`, `convert`, `from-mermaid`, `validate`)

- **Artifact:** `node packages/render/dist/cli.js` under `taskset -c 0,1`.
- **Scenarios:**
  1. `guide --list --json` and `guide <notation> --edition 0.2.24 --json` for
     all `13` notations, plus `--edition 0.2.8` and `--edition 0.2.21`.
  2. `convert --from mermaid --to coral` and `--to json` with
     `--target-edition 0.2.24 --state-target-edition 0.2.24` across Flowchart,
     Sequence (`alt`/`else`), Class, ER, and State.
  3. `from-mermaid --target-edition 0.2.24 --state-target-edition 0.2.24`
     across all `5` families, piping emitted Coral into `cli.js validate
     --strict`.
- **Non-vacuous oracles:** `guide --list --json` returns exact `13` notations;
  all `13` `0.2.24` guides return non-empty templates/vocabularies; `5/5`
  converted and `from-mermaid` outputs pass `validate --strict` with exit `0`,
  `0` diagnostics, and emit `@coralVersion "0.2.24"`.

## 5. Target Environment Matrix

| Environment / Target | Status & Scope |
| --- | --- |
| Local Linux (`x86_64`, `Linux 7.0.0-44-generic`, `Node v26.8.2`, `npm 12.0.2`, `24` logical CPUs) | **LOCAL** (static audit, builds, unit tests, `lint:md`, `check:docs`) |
| 2-core constrained Linux (`taskset -c 0,1`) | **LOCAL** (Probes `P1`–`P7` against built `dist/` artifacts) |
| Windows x64 (`win32`, Winsock TCP `RST` & NTFS path semantics) | **UNAVAILABLE / NOT RUN** (Linux-only local host; validated remotely in hosted `final_candidate=true` CI) |
| macOS arm64 (`darwin`, `/var` -> `/private/var` `tmpdir()`) | **UNAVAILABLE / NOT RUN** (Linux-only local host; validated remotely in hosted `final_candidate=true` CI) |
| Minimum-runtime `Node v24.19.0` & hosted `final_candidate=true` matrix | **UNAVAILABLE / NOT RUN** (local host runs `Node v26.8.2`; runs remotely on `release/0.2.24`) |
| External npm registry (`smoke:consumer`, `smoke:native`, `verify-packed-*`) | **UNAVAILABLE / NOT RUN** when offline (no network in sandbox) |
| Physical mobile hardware (`test:e2e:on-device`) | **UNAVAILABLE / NOT RUN** (no mobile device attached to local host) |

## 6. Execution, Remediation & Cleanup Gate

- Record every probe result in `dev/releases/0.2.24/slice-70/probe-results.md`
  strictly separated into **PASS**, **DEFECT FOUND -> FIXED**, and
  **UNAVAILABLE / NOT RUN**.
- Fix every confirmed defect via strict TDD RED -> GREEN (failing regression
  test first, minimal fix, rebuild `dist/`, re-run probe + affected suites).
- Track and kill only explicitly spawned child PIDs (never broad `pkill`),
  remove all `/tmp/coral-0.2.24-hunt-*` directories, and confirm
  `npm run lint:md` exits `0`.
