# Coral 0.2.23 — Slice 70 Real-Artifact Adversarial Probe Results

Status: **Executed Locally on `dev/0.2.23` (`0.2.23` Candidate Build)** against
freshly built `dist/` artifacts in `/mnt/data/worktrees/dev-0.2.23` on Linux
`x86_64` (`Node v26.8.2`, `npm 12.0.2`, 24 logical CPUs) and 2-core constrained
Linux (`taskset -c 0,1`), following [find-a-bug-plan.md](find-a-bug-plan.md).

## 1. Defects Found & Fixed via TDD (RED -> GREEN)

| ID | Target & Root Cause | Regression Test & Fix | Status |
| --- | --- | --- | --- |
| `D1` | `packages/render/src/serve/pathSafety.ts:103-130` & `server.ts:423` — discovered by `P1` and reproduced live by `P2`: `normalizeRelativeCoralPath` accepted Windows NTFS Alternate Data Stream paths (`app.coral:ads.coral`, returning HTTP `404` after hitting the filesystem instead of `400`) and trailing dot/space segments (`sub /a.coral`, `sub./a.coral`); `isContainedInRoot` omitted backslash normalization and `/^[A-Za-z]:/` guard; `server.ts:423` omitted `\` normalization before `path.basename(...)` | Added TDD RED unit + HTTP `400` tests in `packages/render/test/cliServe.test.ts` (confirmed 2 failures); updated `normalizeRelativeCoralPath` to reject `:` and `/[. ]$/` per segment, normalized `\` and guarded drive letters in `isContainedInRoot`, normalized `\` in `server.ts:423`; rebuilt `dist/` and re-ran `P2` (`adsGetStatus: 400`, `trailSpaceGetStatus: 400`) | **DEFECT FOUND & FIXED** |
| `D2` | `packages/render/test/cliServe.test.ts:261` — discovered by `P1`: test constructed `PathJail` directly with raw `mkdtemp(join(tmpdir(), ...))` instead of `createPathJail(root)` (which calls `realpath`). On macOS (`darwin`), `tmpdir()` under `/var/folders/...` symlinks to `/private/var/folders/...`, causing `resolveJailedPath` to fail `isContainedInRoot` on `safe.coral` (`403`) in `macos-product` CI | Replaced raw `PathJail` literal with `await createPathJail(root)` in `packages/render/test/cliServe.test.ts` so the test exercises realpath jail initialization identically across Linux, macOS, and Windows | **DEFECT FOUND & FIXED** |
| `D3` | `packages/mcp-server/test/render.test.ts:748,791,795` — discovered by `P1`: test hardcoded POSIX `symlinkSync('/tmp', escapeLink)` without Windows `'junction'` type or an OS temp directory, and sliced `tmpBase.slice(process.cwd().length + 1)` instead of `relative(...)` | Replaced with a disposable `mkdtempSync(join(tmpdir(), 'coral-mcp-outside-'))` cleaned up in `finally`, linked with `process.platform === 'win32' ? 'junction' : 'dir'`, and switched to `relative(process.cwd(), tmpBase).replaceAll('\\', '/')` | **DEFECT FOUND & FIXED** |
| `D4` | `packages/render/src/serve/pathSafety.ts` (`normalizeRelativeCoralPath`, `writeRegularFileSafe`) & `packages/mcp-server/src/tools/render.ts` (`validateOutputPath`) — raised during Slice 70 review (`P2-1`, `P2-3`): path validators allowed Windows reserved device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`, with or without extension), and `writeRegularFileSafe` performed a single `handle.write(...)` call without looping on short writes | Added TDD RED unit + HTTP `400` tests in `packages/render/test/cliServe.test.ts` (`NUL.coral`, `con.sub/a.coral`, `COM1.coral`, HTTP `400` on `sub%20/arch.coral` and `NUL.coral`) and `packages/mcp-server/test/render.test.ts` (`CON.svg`, `COM1.svg`, `nul/out.svg`); added `WINDOWS_RESERVED_NAME_RE` guard in both validators and short-write loop with `0`-byte guard in `writeRegularFileSafe` | **DEFECT FOUND & FIXED** |

## 2. Executed Real-Artifact Probes (`P1`–`P5`)

All probes ran against built `0.2.23` `dist/` artifacts using disposable
`/tmp/coral-0223-hunt-*` directories, which were deleted upon completion.

### Probe P1 — Windows Path-Safety Repo-Wide Audit: **PASS (after `D1`–`D4` fixes)**

- **Scope audited:** All `globSync(`, `path.relative(`, `path.resolve(`,
  `path.join(`, `extname(`, `path.basename(`, `new URL(`, and URL-scheme
  regexes across `origin/main..HEAD` in `packages/` and `scripts/` plus
  sibling files `packages/render/src/serve/*`,
  `packages/mcp-server/src/tools/render.ts`, `packages/render/src/cliMain.ts`,
  `packages/render/src/cliDeepLink.ts`, `packages/diagram-editor/src/deepLink.ts`,
  and `scripts/mcp-registry.mjs`.
- **Verified clean:**
  - All `globSync(` calls in `packages/browser/test/{bundle,build-output}.test.ts`
    and `packages/diagram-editor/test/starterPackIsolation.test.ts` normalize
    `\` to `/` via `.replaceAll('\\', '/')`.
  - `packages/mcp-server/src/tools/render.ts` (`isInsideDir`, `validateOutputPath`,
    `writeSafeOutput`) normalizes `\` to `/`, checks `/^[A-Za-z]:/`, and rejects
    `:`, trailing `.`/space, traversal, bare `.coral`, and symlinks.
  - `packages/render/src/cliDeepLink.ts` and `packages/diagram-editor/src/deepLink.ts`
    reject `\` before `new URL(...)` and enforce strict `http:`/`https:` scheme
    allowlisting (blocking `C:\...`, `C:/...`, `file:`, `javascript:`).
  - `packages/render/src/cliMain.ts` extension inference uses `.toLowerCase()`
    suffix matching (separator-independent) and `scripts/mcp-registry.mjs` uses
    `path.join`/`path.resolve`/`pathToFileURL` cleanly.
- **Findings remediated:** `D1`, `D2`, `D3`, and `D4` (table above); `0`
  unnormalized backslash comparisons, Windows reserved device-name gaps, or
  mis-ordered drive-letter URL checks remain.

### Probe P2 — `coral serve` Concurrency, Symlink, CRLF & Shutdown Stress (`taskset -c 0,1`): **PASS (after `D1` fix)**

- **Artifact:** Spawned `taskset -c 0,1 node packages/render/dist/cli.js serve
  --no-open --port 0 <tmpRoot>` (bound ephemeral port `33135`).
- **10-way concurrent same-ETag `PUT /api/file` race:** Completed in `16 ms`
  with exact tally `1` HTTP `200` and `9` HTTP `409`; on-disk SHA-256 matched
  the single winner's exact SHA-256
  `e44aba40dcb4f0617427e6763aaecbe4fb671c4d24b372090d0c23e08a548a13`.
- **CRLF preservation & external disk edit:** `PUT` with CRLF returned `200`
  and wrote exact `4` `\r\n` sequences (`0` lone `\n`); after external disk
  edit, stale-ETag `PUT` returned `409` and fresh `GET /api/state` matched the
  external file's SHA-256 ETag.
- **Path jail & security headers:** Outside symlink `escape.coral` omitted from
  `files` list (`symlinkListed: false`), `GET /api/state?path=escape.coral` ->
  `403` (`0` secret bytes leaked), `PUT /api/file` force on symlink -> `403`,
  `../secret.coral` -> `400`, `app.coral:ads.coral` -> `400` (fixed from `404`
  in `D1`), `sub /app.coral` -> `400`; forged `Host`, cross-origin `Origin`,
  `Sec-Fetch-Site: cross-site`, missing token, and wrong token all -> `403`.
- **Shutdown:** `SIGINT` exited cleanly with code `0` (`signal: null`) in
  `21 ms`, leaving `0` lingering server processes.

### Probe P3 — `coral from-mermaid`, `coral guide` & `#coral=v1.` Parity / Zip-Bomb (`taskset -c 0,1`): **PASS**

- **Artifact:** `taskset -c 0,1 node packages/render/dist/cli.js`
  (`from-mermaid` and `guide`) plus `decodeCoralDeepLinkPayload` in
  `packages/diagram-editor/src/deepLink.ts`.
- **5 Mermaid families bit-identical `#coral=v1.` round-trip:**
  - `flowchart`: exit `0`, `174` chars encoded, SHA-256 prefix `6d7d0ef9f65cd36c`
    (bit-identical via `DecompressionStream('deflate-raw')`).
  - `sequence`: exit `0`, `148` chars encoded, SHA-256 prefix `d0cd1fed93766341`
    (bit-identical).
  - `class`: exit `0`, `150` chars encoded, SHA-256 prefix `1b5787cdd122b227`
    (bit-identical).
  - `er`: exit `0`, `110` chars encoded, SHA-256 prefix `058a33bd4ad99f29`
    (bit-identical).
  - `state`: exit `0`, `144` chars encoded, SHA-256 prefix `0d2e0330c7be10af`
    (bit-identical).
- **Zip-bomb streaming cap:**
  - `50 MB` zero-fill (`50,970` B compressed / `67,960` base64url chars):
    streaming `DecompressionStream` aborted at `81,920` bytes (`too_large`) in
    `5 ms` with `+0.56 MB` RSS delta.
  - `5 MB` zero-fill (`5,110` B compressed / `6,814` base64url chars, strictly
    `< 8 KiB` so it passes the encoded-length gate into `decodeCoralDeepLinkPayload`):
    rejected cleanly with `"exceeds the 64 KiB decompressed size limit"` in
    `7.46 ms` with `+1.50 MB` RSS delta.
- **`> 8 KiB` encoded omission:** `650`-node high-entropy flowchart (`39,295` B
  Coral output) exited `0`, printed full valid Coral to stdout, omitted
  `#coral=v1.` with `Notice:` on stderr; `--print-url` exited `1`.
- **Hostile `--editor-url` payloads (`10/10`):** `javascript:alert(1)`,
  `https://x.test/a)b`, `https://x.test/a[b]`, `https://x.test/a\nb`,
  `file:///etc/passwd`, `C:\evil\path`, `C:/evil/path`,
  `https://user:pass@x.test/`, `https://x.test/?q=1`, and
  `https://x.test/#frag` all exited `2` with `0` stdout bytes.
- **`coral guide` (`13/13` notations):** `--list --json` returned `13` frozen
  notations; every notation passed both text and `--json` (exit `0`, non-empty
  canonical template); near-miss `architectur` exited `2` suggesting
  `architecture`.

### Probe P4 — Live Stdio `coral-mcp` Probe (`taskset -c 0,1`): **PASS**

- **Artifact:** Spawned `taskset -c 0,1 node packages/mcp-server/dist/index.js`
  over stdio JSON-RPC inside disposable `/tmp/coral-0223-hunt-p4-work-*`.
- **Handshake & inventory:** `initialize` reported `serverInfo.version =
  "0.2.23"`; `tools/list` returned exact `7` tools (`coral_generate`,
  `coral_validate`, `coral_check_conformance`, `coral_convert`, `coral_layout`,
  `coral_render`, `coral_explain`).
- **`coral_render`:**
  - Default style emitted Anemone `<svg` (`anemone-shadow-sm` present).
  - `compact: true` omitted raw `<svg` and returned metadata (`style:
    "anemone"`, `byteLength: 68785`).
  - `outputPath: "out/arch.svg"` wrote exact `68,785` bytes matching
    `structuredContent.byteLength`.
  - Refusals (`6/6`): `../escape.svg`, `out.svg:stream`, `.coral`,
    `diagram.coral`, `escape.svg` (file symlink), and `escape-dir/evil.svg`
    (dir symlink) all returned `isError: true` with
    `mcp.render.output-path.invalid`; outside target and `diagram.coral`
    remained byte-identical.
  - `format: "txt"` rendered diagram text containing `API`; `repair: true`
    applied `1` fix and rendered valid `<svg`.
- **`coral_validate`:** `@diagram infrastructure` `[http]` emitted
  `coral.relation.unknown` with exact hint `Did you mean "[sync]"?`;
  `repair: true` applied `1` fix with `0` unresolved errors.
- **`coral_generate`:** Structured `spec` with `\r\n` and `\t` sanitized cleanly
  (`0` raw `\r`/`\t`, re-validated with `0` diagnostics); tightened
  `description` produced `6` nodes / `3` edges (`0` diagnostics);
  `edition: "0.2.8"` omitted `@coralVersion` and validated with `0` diagnostics.
- **Shutdown:** Closing stdin exited cleanly with code `0` (`1` startup banner
  line on stderr) and `0` leftover temp files.

### Probe P5 — `didYouMean` & `coralAutocomplete` Adversarial Stress (`taskset -c 0,1`): **PASS**

- **Artifacts:** Built `packages/language/dist/index.js` (`suggestCandidates`,
  `formatDidYouMeanHint`) and `getCoralCompletions` backed by built
  `@coral-viz/render` vocabulary under `taskset -c 0,1`.
- **Measured latencies (`17/17` core cases + `6/6` ReDoS patterns all `< 20 ms`):**
  - `didYouMean` `20,000`-char input: `0.156 ms` (deterministic); `20,000`-char
    candidate in vocabulary: `0.338 ms` (`Did you mean "service"?`); prototype
    keys (`__proto__`, `constructor`, `toString`, `valueOf`, `hasOwnProperty`):
    `0.798 ms` total (`0` prototype leaks).
  - `coralAutocomplete` `20,000`-char single-line edge: `7.991 ms` (`9` items,
    deterministic); `23,835`-char `600`-node document: `0.148 ms` (`9` items);
    `2,000` nested `[` brackets: `0.121 ms` (`1` item); `500` unclosed quotes:
    `1.178 ms`; prototype keys: `<= 0.050 ms` (`0` crashes, valid ranges).
  - CRLF document cursors (`at-CR`, `at-LF`, `after-symbol`, `inside-bracket`,
    `line-end`): `<= 0.363 ms` each, all with exact valid ranges
    (`0 <= replaceStart <= replaceEnd <= doc.length`).
  - ReDoS stress (`20,000` spaces/dashes/dots/pipes/colons): max `13.035 ms`.

## 3. Post-Fix Build, Test & Lint Verification

- `npm run build`: **PASS** (all 6 workspaces built cleanly)
- `npm run typecheck`: **PASS** (all 6 workspaces, `0` errors)
- `npm run lint`: **PASS** (`0` errors)
- `npm run test:run -w @coral-viz/render`: **PASS** (`156/156` files,
  `3,411/3,411` tests)
- `npm run test:run -w @coral-viz/mcp-server`: **PASS** (`25/25` files,
  `519/519` tests)
- `npm run lint:md`: **PASS** (`0` issues)

## 4. UNAVAILABLE / NOT RUN Targets

| Target | Reason |
| --- | --- |
| Windows x64 (`win32`) | Linux-only local host; path-safety audited statically in `P1` and verified remotely on hosted `final_candidate=true` CI |
| macOS arm64 (`darwin`) | Linux-only local host; verified remotely on hosted `final_candidate=true` CI |
| Hosted GitHub Actions `final_candidate=true` matrix | Executes remotely on `release/0.2.23` after local verification |
