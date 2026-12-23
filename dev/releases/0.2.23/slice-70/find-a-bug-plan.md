# Coral 0.2.23 — Slice 70 Plan: Pre-Tag Almost-Escape Hunt

Status: **Active Hardening Plan** on branch `dev/0.2.23` in
`/mnt/data/worktrees/dev-0.2.23` (atop `origin/main` `9cfc8ffe` / published
`v0.2.22` `f068abd3`), following the `almost-escape-hunt` methodology across
`128` changed files (`+13,284` / `-561` lines; Slices 10–60: `fad05791`,
`eb5b2d11`, `aeabca0a`, `26353607`, `5239cb9e`, `5e9d1161`).

## 1. Mined Defect History (`v0.2.20`–`v0.2.22`) & `0.2.23` Risk Map

Mining tail pre-tag fixes and early post-release regressions across `v0.2.20`,
`v0.2.21`, and `v0.2.22` (plus the [0.2.22 retrospective](../../0.2.22/retrospective.md))
exposes five concrete defect-injection classes directly relevant to the
`0.2.23` candidate diff:

| Mined SHAs & Evidence | Recurring Defect Class | `0.2.23` Attack Surface |
| --- | --- | --- |
| `4d288ad5` (`v0.2.22`), `f068abd3` (`v0.2.22`) | **Windows path-separator, drive-letter & delivery blind spots**: `C:\...` paths hitting URL-scheme regexes before drive-letter checks (`markdown/core.ts`), `online-delivery` API inventory drift, and `node:fs` `globSync()` / `path.relative()` returning `\` separators on `win32` | `packages/render/src/serve/pathSafety.ts`, `packages/render/src/serve/server.ts`, `packages/render/src/serve/index.ts`, `packages/mcp-server/src/tools/render.ts`, `packages/render/src/cliMain.ts`, `packages/render/src/cliDeepLink.ts`, `scripts/mcp-registry.mjs`, and all new/modified tests across `packages/` and `scripts/` |
| `c52d5d25` (`v0.2.22` Slice 70 `D1`–`D3`), `c636d60b` (`v0.2.21`) | **Serialization/DOM-isolation drift & `taskset -c 0,1` concurrency risk**: mixed-case fence skips, incomplete sanitizer allowlists, duplicate DOM IDs, concurrent writers, external edits, CRLF line endings, symlink escapes, and shutdown leaks masked on 24-core hosts | `packages/render/src/serve/{server,pathSafety,index,workbenchAssets}.ts` (`coral serve` ETag `409` conflict guard, mutex-serialized in-place write (`O_NOFOLLOW`), SSE reload, symlink jail, `Host`/`Origin`/`Sec-Fetch-Site`/token CSRF guards, `SIGINT` shutdown) |
| `680c48ec` (`v0.2.22`), `85f787fb` (`v0.2.21`) | **CLI / importer / deep-link security & streaming cap regressions**: importer fallback drift, zip-bomb decompression exhaustion, Markdown/URL injection, and large-payload truncation edge cases | `packages/render/src/{cliMain,cliDeepLink,cliGuide}.ts`, `packages/diagram-editor/src/deepLink.ts` (`coral from-mermaid`, `coral guide`, `#coral=v1.` `deflate-raw` `8 KiB` encoded / `64 KiB` streaming inflate caps, `--editor-url` validation) |
| `5c22a725` (`v0.2.21`), `85f787fb` (`v0.2.21`) | **MCP tool contract, schema & edition-boundary drift**: `coral_generate` relation mapping bugs, output path traversal/ADS/reserved-name/symlink escapes, repair parity, and frozen `0.2.8` compatibility | Built `packages/mcp-server/dist/index.js` (`coral_render` `anemone` default + `compact`/`outputPath`/`txt`/`repair`, `coral_validate` hints + `repair`, `coral_generate` structured `spec` + tightened `description` + `edition: "0.2.8"`, exact `7`-tool inventory) |
| `9e8d7f11` (`v0.2.20` `batchRouterScale0220` / self-loop routing), `85f787fb` (`v0.2.21`) | **Parser / vocabulary / autocomplete quadratic cliffs & hostile inputs**: superlinear edit-distance or bracket scanning on huge/adversarial documents, prototype-key lookups (`__proto__`, `constructor`), and CRLF offset corruption | Built `packages/language/dist/index.js` (`didYouMean`) and `packages/diagram-editor/src/autocomplete/coralAutocomplete.ts` (`coralAutocomplete`) under `taskset -c 0,1` |

## 2. Adversarial & Stress Probe Matrix (Built Artifacts Only)

All probes execute against real built `dist/` artifacts and disposable
`/tmp/coral-0223-hunt-*` directories. No probe may mutate live user
directories, repo fixtures, or tracked files. Every disposable temp directory
and spawned server/MCP process MUST be cleaned up before handoff. Every probe
uses explicit non-vacuous oracles (exact hashes, status-code counts,
zero-finding checks, byte/latency caps — never exit code `0` alone).

### P1 — Windows Path-Safety Repo-Wide Audit

- **Scope:** Audit every new or modified occurrence of `globSync(`,
  `path.relative(`, `path.resolve(`, `path.join(`, `extname(`, and URL-scheme
  regexes across `packages/` and `scripts/` in `origin/main..HEAD`, plus
  sibling files in `packages/render/src/serve/`,
  `packages/mcp-server/src/tools/render.ts`, `packages/render/src/cliMain.ts`,
  `packages/render/src/cliDeepLink.ts`, and `scripts/mcp-registry.mjs`.
- **Checks:**
  1. Every `globSync(` result or `path.relative(` string used in comparisons,
     manifests, URLs, JSON keys, or snapshots normalizes `\` to `/` (e.g.,
     `.replaceAll('\\', '/')` or `path.posix` conversion).
  2. Every URL-scheme regex (`^[a-z][a-z0-9+.-]*:`) or path-vs-URL branch
     guards `^[A-Za-z]:[\\/]` Windows drive-letter paths before treating a
     single-letter prefix as a URL scheme (or explicitly rejects drive paths
     where only `http:`/`https:` URLs are allowed).
  3. Containment checks (`path.relative(root, target)` or prefix checks) handle
     both `path.sep` and cross-drive roots on Windows (`path.isAbsolute(rel)`
     and `rel.startsWith('..')`), and reject Windows Alternate Data Streams
     (`:`), reserved device names, and trailing dots/spaces where applicable.
- **Non-vacuous oracle:** `0` unnormalized backslash comparisons or
  mis-ordered drive-letter URL-scheme checks remaining across all audited files
  (any finding logged as `FAIL / DEFECT FOUND` and fixed via TDD RED -> GREEN).

### P2 — `coral serve` Concurrency, Symlink, CRLF & Shutdown Stress (`taskset -c 0,1`)

- **Target artifact:** Real built `node packages/render/dist/cli.js serve
  --no-open --port 0` spawned under `taskset -c 0,1` against a disposable
  `/tmp/coral-0223-hunt-p2-*` directory.
- **Adversarial scenarios:**
  1. **10-way concurrent same-ETag `PUT /api/file` race:** Fetch the initial
     ETag for a `.coral` file and launch `10` simultaneous `PUT /api/file`
     requests with the same `If-Match` / `etag` and distinct valid payloads.
  2. **External disk edit & CRLF preservation:** Save a CRLF (`\r\n`) file,
     verify `\r\n` bytes survive round-trip, then modify the file externally on
     disk and verify stale-ETag write returns `409` while fresh `GET` sees the
     updated content and new ETag.
  3. **Symlink escape & traversal:** Create a symlink inside the served root
     pointing to an outside-root `/tmp` secret file; request `GET /api/file`,
     `PUT /api/file`, and `GET /api/files` targeting the symlink and
     `../secret.coral`.
  4. **CSRF / Host / Origin / `Sec-Fetch-Site` / token bypass:** Attempt
     requests with forged `Host: evil.example`, cross-origin `Origin:
     https://evil.example`, `Sec-Fetch-Site: cross-site`, and missing or wrong
     `X-Coral-Token`.
  5. **Clean `SIGINT` shutdown:** Send `SIGINT` to the spawned server process
     and verify exit code, shutdown latency, and process cleanup.
- **Non-vacuous oracles:**
  - Concurrent `PUT` race: **exact** status tally of `1` HTTP `200` and `9`
    HTTP `409`, and the on-disk file's exact SHA-256 equals the single `200`
    winner's payload SHA-256 (zero torn writes, zero lost conflicts).
  - CRLF file preserves exact `\r\n` byte count (`\r\n` count `> 0`, lone `\n`
    count `0`); external disk edit invalidates prior ETag (`409`).
  - Symlink and `..` traversal return `403` or `400` with `0` secret bytes in
    response bodies and symlink omitted from `/api/files`.
  - Forged `Host`, cross-origin `Origin`, `Sec-Fetch-Site: cross-site`, and
    invalid/missing token on mutating endpoints all return `403`.
  - `SIGINT` terminates cleanly within `< 3000 ms` with `0` lingering
    `coral serve` processes.

### P3 — `coral from-mermaid`, `coral guide` & `#coral=v1.` Deep-Link Parity / Zip-Bomb (`taskset -c 0,1`)

- **Target artifacts:** Built `node packages/render/dist/cli.js`
  (`from-mermaid` and `guide`) plus built `deflate-raw` decode parity via
  Node's `DecompressionStream('deflate-raw')` and
  `packages/diagram-editor/src/deepLink.ts` streaming decode semantics.
- **Adversarial scenarios (under `taskset -c 0,1`):**
  1. Run `coral from-mermaid` across all 5 core Mermaid diagram families:
     Flowchart, Sequence, Class, ER, and State.
  2. Decode every emitted `#coral=v1.<payload>` URL via
     `DecompressionStream('deflate-raw')` with a `64 KiB` streaming cap and
     verify bit-identical UTF-8 equality with the transpiled `.coral` output.
  3. Craft both a `5 MB` zero-fill `deflate-raw` zip-bomb (`6,814` base64url
     chars, `< 8 KiB` encoded so it enters `decodeCoralDeepLinkPayload`) and a
     `50 MB` zero-fill `deflate-raw` zip-bomb (`> 8 KiB` encoded, fed directly
     to the `64 KiB`-capped `DecompressionStream` streaming check).
  4. Feed a Mermaid diagram whose transpiled `.coral` compresses to `> 8 KiB`
     encoded base64url into `coral from-mermaid` and verify the deep-link URL
     is cleanly omitted without crashing or truncating Coral output.
  5. Pass Markdown/URL-injection `--editor-url` payloads
     (`javascript:alert(1)`, `https://x.test/a)b`, `https://x.test/a[b]`,
     `https://x.test/a\nb`, `file:///etc/passwd`, `C:\evil\path`) and verify
     fail-closed exit code `2`.
  6. Run `coral guide` across all `13` frozen notations (both text and
     `--format json` where supported) plus an unknown notation near-miss.
- **Non-vacuous oracles:**
  - `5/5` Mermaid families transpile cleanly and produce valid Coral with
    exact SHA-256 bit-identity between emitted Coral source and decoded
    `#coral=v1.` payload.
  - Both `5 MB` (under-`8 KiB`) and `50 MB` (over-`8 KiB`) zip-bombs abort with
    explicit `64 KiB` size-cap rejection and peak RSS delta `< 25 MB` (never
    allocating the full inflated output buffer).
  - `> 8 KiB` encoded payload omits `#coral=v1.` cleanly while still outputting
    complete valid Coral source.
  - Every hostile `--editor-url` exits with exact code `2` and `0` injected
    URLs printed to stdout.
  - `coral guide` succeeds across all `13` notations with non-empty canonical
    templates and exact notation identifiers; unknown near-miss exits non-zero
    with actionable hint.

### P4 — Real Stdio `coral-mcp` Probe (`taskset -c 0,1`)

- **Target artifact:** Real built `node packages/mcp-server/dist/index.js`
  spawned over stdio JSON-RPC under `taskset -c 0,1`, using a disposable
  `/tmp/coral-0223-hunt-p4-*` workspace.
- **Adversarial scenarios:**
  1. Complete `initialize`, `notifications/initialized`, and `tools/list`.
  2. Call `coral_render`:
     - Default options (verify `anemone` default SVG output).
     - `compact: true` (verify metadata-only compact payload without inline
       raw SVG bloat).
     - `outputPath` happy path inside `/tmp` (verify exact file written and
       valid `<svg`).
     - `outputPath` refusals: parent traversal (`../escape.svg`), Windows ADS
       (`out.svg:stream`), bare `.coral` path (`diagram.coral` overwriting
       source), and symlink pointing outside allowed target.
     - `format: "txt"` (verify ASCII/Unicode plain-text render).
     - `repair: true` on repairable invalid Coral source.
  3. Call `coral_validate`:
     - Architecture source using `[http]` relation (verify actionable `[sync]`
       did-you-mean hint).
     - Repairable source with `repair: true` (verify repaired source + clean
       post-repair diagnostics).
  4. Call `coral_generate`:
     - Structured `spec` containing `\r\n` and `\t` characters in labels/notes
       (verify clean sanitization/escaping and valid Coral).
     - Tightened `description` prompt.
     - Explicit `edition: "0.2.8"` (verify `@coralVersion` omitted and parses
       under frozen `0.2.8`).
- **Non-vacuous oracles:**
  - `tools/list` returns **exact** `7` tool names (`coral_generate`,
    `coral_validate`, `coral_check_conformance`, `coral_convert`,
    `coral_layout`, `coral_render`, `coral_explain`) with `0` protocol errors.
  - Default `coral_render` produces `<svg` with Anemone markers; `compact`
    omits raw `<svg` body while reporting dimensions/counts; happy `outputPath`
    writes non-empty `<svg` matching reported bytes; all `4` hostile
    `outputPath` cases return `isError: true` and write `0` bytes outside
    permitted target; `txt` returns non-empty diagram text; `repair: true`
    renders valid SVG.
  - `coral_validate` on `[http]` returns diagnostic mentioning `sync`;
    `repair: true` returns repaired Coral that validates with `0` errors.
  - `coral_generate` outputs validate cleanly with `0` unescaped raw `\r`/`\n`
    or `\t` syntax breaks; `edition: "0.2.8"` omits `@coralVersion`.
  - Clean stdio shutdown and `0` leftover temp files or orphan processes.

### P5 — `didYouMean` & `coralAutocomplete` Adversarial Stress (`taskset -c 0,1`)

- **Target artifacts:** Built `packages/language/dist/index.js` (`didYouMean`
  exports) and `coralAutocomplete` (via `packages/diagram-editor` / built
  `@coral-viz/render` vocabulary) under `taskset -c 0,1`.
- **Adversarial inputs:**
  1. `20,000`-character single-token strings and `20,000`-character documents.
  2. Prototype-pollution / Object.prototype keys (`__proto__`, `constructor`,
     `toString`, `valueOf`, `hasOwnProperty`).
  3. Deeply nested brackets (`[[[[...]]]]` x `2,000` depth) and unclosed
     quotes/braces.
  4. Mixed CRLF (`\r\n`) documents with cursor positions at `\r`, `\n`,
     line start, inside `[...]`, and after `symbol:`.
- **Non-vacuous oracles:**
  - Every single call completes in `< 20 ms` under `taskset -c 0,1` (after warm
    import), with deterministic identical output across repeated runs.
  - Prototype keys return `null` / empty safe suggestions (`0` inherited
    `Object.prototype` properties leaked, `0` thrown exceptions).
  - Deep brackets and CRLF cursors return bounded valid replacement ranges
    (`0 <= from <= to <= doc.length`) with `0` crashes or hangs.

## 3. Target Environment Matrix

| Environment / Target | Status & Scope |
| --- | --- |
| Local Linux (`x86_64`, `Node v26.8.2`, `npm 12.0.2`, 24 logical CPUs) | **PLANNED (local)** (Probe `P1` static/path-safety audit, build, unit tests, `lint:md`) |
| 2-core constrained Linux (`taskset -c 0,1`) | **PLANNED (local)** (Probes `P2`, `P3`, `P4`, and `P5` against built `dist/` artifacts) |
| Windows x64 (`win32`) | **UNAVAILABLE / NOT RUN** (Linux-only local host; path-safety audited statically in `P1` and verified remotely on hosted `final_candidate=true` CI) |
| macOS arm64 (`darwin`) | **UNAVAILABLE / NOT RUN** (Linux-only local host; verified remotely on hosted `final_candidate=true` CI) |
| Hosted GitHub Actions `final_candidate=true` matrix | **UNAVAILABLE / NOT RUN** (Executes remotely on `release/0.2.23` after local verification) |

## 4. Evidence Separation, Remediation & Cleanup Gate

- Record every probe outcome in [probe-results.md](probe-results.md) strictly
  separated into **PASS**, **FAIL / DEFECT FOUND**, and **UNAVAILABLE / NOT
  RUN**.
- Any verified defect MUST follow strict TDD RED -> GREEN (failing regression
  test first, minimal fix, rebuild `dist/`, re-run probe + affected workspace
  tests + `build` + `typecheck` + `lint`).
- Before handoff, terminate all spawned processes, delete all
  `/tmp/coral-0223-hunt-*` directories, and confirm `npm run lint:md` exits
  with `0` issues.
