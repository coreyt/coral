# Coral 0.2.24 — Slice 70 Real-Artifact Adversarial Probe Results

Status: **Executed Locally on `dev/0.2.24` (`0.2.24` Candidate Build)** against
freshly built `dist/` artifacts in `/mnt/data/worktrees/dev-0.2.24` on Linux
`x86_64` (`Linux 7.0.0-44-generic`, `Node v26.8.2`, `npm 12.0.2`, `24` logical
CPUs) and 2-core constrained Linux (`taskset -c 0,1`), following
[find-a-bug-plan.md](find-a-bug-plan.md). All disposable `/tmp/coral-0.2.24-*`
directories and spawned child PIDs were cleaned up upon completion.

## 1. Defects Found & Fixed via TDD (RED -> GREEN)

| ID | Target & Root Cause | Regression Test & Fix | Before -> After | Status |
| --- | --- | --- | --- | --- |
| `D1` (`S6`) | `packages/mcp-server/src/tools/applyPlan.ts` — `serializeStrictPlanObject` reset `active.delete(frame.ref)` without tracking serialized UTF-8 byte cost, letting a depth-10 diamond DAG sharing a `200 KiB` leaf (`2,047 <= 4,096` visits) explode inside `JSON.stringify(root)`; `handleApplyPlan` also re-read string-valued `args.plan` getters | Added RED test in `packages/mcp-server/test/plan-tools.test.ts` (`541.17 ms`); added `addJsonStringBytes` cumulative UTF-8 budget check failing fast before `JSON.stringify` and reused `rawArgPlan` directly in `metaInput` | `773.84 ms` / `+200.43 MiB` RSS -> **`2.76 ms` / `+0.19 MiB` RSS** (`coral.plan.decode.resources`, `getterHits: 1`) | **DEFECT FOUND -> FIXED** |
| `D2` | `packages/browser/scripts/build.mjs:148-154,362` — discovered live by `P6` synthetic Windows-path probe: `stripQuery(posix(id))` ran `[?#].*$` before `.replace(/^\/\/\?\//, '')`, truncating Windows extended-length paths (`\\?\C:\repo\...`) to `'//'` and bypassing both `didYouMean.js` stub matching and `assertNoForbiddenBundledModules` | Added RED test in `packages/browser/test/build-output.test.ts` (got `'//'`); moved `.replace(/^\/\/\?\//, '')` into `stripQuery` ahead of `[?#].*$` | `'//'` -> **`'c:/repo/packages/language/dist/didyoumean.js'`** | **DEFECT FOUND -> FIXED** |
| `D3` (`S7`, `S2`) | `packages/diagram-editor/src/sourceNavigation.ts:341,625-626` — `uml-class` operation header spans omitted `stmt.parameters` and closing `)` when `returnType`/modifiers were absent; dead shadowed `reservedSeqIds` at line `341` | Added RED test in `packages/diagram-editor/test/sourceNavigation.test.ts` (got `'validate'`/`'save'`); removed dead `reservedSeqIds`, added parameter tokens to `lastCandidates`, and scanned closing `)` with `/^(?:\s*\(\s*\)\|[^()]*\))$/` | `'validate'` / `'save'` -> **`'validate(id: String)'` / `'save()'`** | **DEFECT FOUND -> FIXED** |
| `D4` (`S8`) | `packages/language/src/plan/execute.ts:182-186,384` & `sourceOwnedEdits.ts:542` — `UNNAMED = /^edge-\d+$/` misclassified explicit programmatic/future hyphenated ID `edge-1` as unnamed, and `execute.ts` unconditionally renumbered surviving `edge-2` -> `edge-1` even when `unnamed.length === 0` (note: Coral text syntax rejects hyphenated IDs via `isBareId` today) | Added RED test in `packages/language/test/plan/executeGuards.test.ts` (mocked AST with explicit `edge-1` + unnamed `edge-2`, failed `coral.plan.loss` until fix); switched to AST `declaration.id === undefined` (regex fallback only when misaligned), gated `working` on `unnamed.length > 0`, and skipped surviving explicit IDs in both files | `coral.plan.loss` -> **`ok: true`, `renumbered: {}`, `edges: ['edge-2']`** | **DEFECT FOUND -> FIXED** |

## 2. Executed Real-Artifact Probes (`P1`–`P7`)

### P1 — `language/plan` & `render/plan-runtime` (`taskset -c 0,1`): **PASS**

- **Notation round-trip matrix (LF & CRLF across `13` notations):** `54/54`
  passed (`0` failures, `0` lone `\n` in CRLF, `0` dropped `pinned` or `//`
  comments, clean re-snapshot).
- **Hostile `decodePlanResponse` fuzzing:** `12/12` passed (`duplicate key`,
  `__proto__`, `constructor`, `toJSON`, lone surrogate, depth `17`, `65,537`
  bytes, multi-byte UTF-8 `> 65,536` B, emoji `4,100` B, exact emoji `4,096` B
  accepted, `33` ops, invalid UTF-8 bytes). `201`-node and `401`-relation
  diagrams refused cleanly with `coral.plan.snapshot.too-large`.
- **DAG, hash & manifest parity:** `0` forbidden render/ELK/React/DOM/Node
  imports in `packages/language/dist/plan/*.js`; `0` `sha256Hex028` vs
  `node:crypto` mismatches across empty/ASCII/UTF-8/emoji/`70 KiB`/CRLF inputs;
  `HEADER_MANIFEST_028['0.2.24']` equals `'0.2.21'` verbatim.
- **Spatial execution (`previewGeometry` + `executePlanWithGeometry`):**
  Disjoint `layout.relative` + `layout.arrange` (`row`) + `layout.boundary`
  (`diagram`, `left`) succeeded in `238.41 ms` (`allFinite: true`, `anchored:
  2`, `pinnedE: true`, `a.y=280 < b.y=374`, `c.x=163 < d.x=281`); overlapping
  `layout.relative` + `layout.arrange` on the same node refused atomically with
  `coral.plan.repeated-write`.
- **Explicit edge removal & `50`-iter repeat:** Hyphenated `edge-1 = a -> b`
  rejected by text parser; explicit `e1 = a -> b` deletion left `renumbered:
  {}` (`['edge-1']`); `50` repeats produced `1` unique SHA-256 (`avg 158.07 ms`,
  `max 179.32 ms`, total `22,405.24 ms`, RSS delta `128.76 MiB < 150 MiB`).

### P2 — Stdio Plan Tools (`taskset -c 0,1`): **PASS (after `D1`)**

- **Stdio session:** `serverVersion: "0.2.24"`, exact `9` sorted tools,
  `overNodeLimitIsError: true`, `overRelLimitIsError: true`, `coral_generate`
  default emits `@coralVersion "0.2.24"`, explicit `edition: "0.2.8"` omits
  `@coralVersion`, `fsUnchanged: true`, clean EOF exit `26.03 ms`, RSS delta
  `0 MiB`.
- **Refusal codes (`isError: false`, `source === undefined`):** `stale`
  (`coral.plan.stale`), cross-view token (`coral.plan.decode.stale`), stub
  write (`coral.plan.stub`), `no_change` & `clarify` (`coral.plan.not-a-plan`),
  duplicate JSON key & raw `__proto__` (`coral.plan.decode.malformed`),
  `70 KiB` JSON (`coral.plan.decode.resources`), `uml-sequence`
  `measureLayout: true` (`coral.plan.spatial.measure`).
- **Hostile object-form `plan` (`handleApplyPlan`):** `11/11` hostile JS
  values (`__proto__`, `toJSON`, getter with `getterCalled: false`, cycle,
  `NaN`, `Infinity`, `undefined`, `BigInt`, symbol, sparse array, `Date`,
  `Proxy`) refused as `coral.plan.decode.malformed`; `[]` and `null` threw as
  expected; diamond-DAG fixed by `D1` (`2.76 ms`, `+0.19 MiB` RSS,
  `getterHits: 1`).
- **Slice 30 x Slice 40 shorthand matrix:** `9/9` passed (`arch-bare-service`,
  `arch-label-set`, `arch-label-unset`, `arch-symbol-pinned`, `arch-group-add`,
  `uml-class-bare`, `uml-class-labeled`, `arch-explicit-e1-del` `renumbered:
  {}`, `arch-unnamed-del` `renumbered: { "edge-2": "edge-1" }`).
- **`git merge-file`:** `lfClean: true`, `crlfNoLoneLf: true`,
  `conflictExitCode: 1`.

### P3 — `0.2.24` Fuzz, Tree-Sitter & Transpilers (`taskset -c 0,1`): **PASS**

- **Non-leakage (`6/6` pre-`0.2.24` editions):** `0` leaked constructs across
  unpinned, `0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`, and `0.2.21`:
  - Node shorthand: `coral.syntax.node.kind-required` (+ unresolved refs).
  - Anonymous word-vis & omitted-vis UML members: `coral.uml.member.invalid`.
  - Unguarded `} else {`: `coral.sequence.fragment.operands`,
    `coral.sequence.fragment.else`.
- **Sequence ID collision & fuzz:** `seqCollideDiags: 0`, `dupSeqIds: []`;
  `10` malformed/deep/long/NBSP/control inputs produced `0` throws with max
  latency `42.26 ms < 100 ms`.
- **Round-trip (`printSuccessorSource028(...).text`):** `4/4` non-sequence
  cases (`arch-shorthand`, `uml-compact`, `unicode-crlf`, `nested-200`) printed
  with `0` diagnostics and exact `canonicalJson` semantic equality;
  `uml-sequence` correctly reported `coral.writer028.successor.unsupported`
  (`Recursive interaction generation requires its authored source.`).
- **Mermaid -> `0.2.24` transpilers:** `5/5` (`flowchart`, `sequence`, `class`,
  `er`, `state`) passed with `tsOk: true` and `0` diagnostics.

### P4 — `#9a` `sourceNavigation` (`taskset -c 0,1`): **PASS (after `D3`)**

- **ID parity & spans:** `seqParityGaps: []` against
  `projectInstalledSourceToSuccessor028(source).graph.interaction`; unguarded
  `} else {` resolved to `frag1-operand-2`; `omittedAttrText: "id: String"`;
  `portAnchorLine: 4`; `malformedOk: true`; `mermaidRegexHit: false`; `D3`
  fixed operation spans to exact `"validate(id: String)"` and `"save()"`.
- **Measured `200`-offset sweep latency (observed note, non-blocking):**
  `nested50(LF)` `299.6 ms`, `big200(LF)` `275.4 ms`, `big200(CRLF)` `253.0 ms`
  (`~1.3–1.5 ms` per explicit jump call — acceptable because `#9a` never runs
  during normal typing).

### P5 — Browser Bundles & Runtime (`taskset -c 0,1`): **PASS**

- **Exact gzip-9 payload measurements (recomputed & attribution-matched):**
  - `./iife`: `868,047 B` (**`847.70 KiB <= 850 KiB <= 855 KiB`**)
  - `./iife-modern`: **`760.17 KiB <= 816 KiB`**
  - `./viewer`: **`5.87 KiB <= 15 KiB`**
  - Eager split ESM: **`252.02 KiB <= 280 KiB`**
- **Integrity & isolation:** `packageVersion: "0.2.24"`, `byteMismatches: []`,
  `forbiddenHits: []` (all `didYouMean` and `coral-plan/1` markers absent),
  `shareSum: 0.9999` (`|sum - 1| = 0.0001 <= 0.001`), `iifeFaces: 2`,
  `modernFaces: 1`, `hasGoog: false` (only static Rolldown/ELK/EMF namespace
  URI strings present — zero runtime fetches or CDNs).
- **Runtime probes:** `iifeDeterministic: true`, `dupIds: []`,
  `modernAnemoneOk: true`, `modernLowfiRefused: true`,
  `modernTextRefused: true`, `viewerMountOk: true`, `viewerXssBlocked: 5/5`.

### P6 — Path Safety, Winsock & SVGO (`taskset -c 0,1`): **PASS (after `D2`)**

- **`coral serve` `413` & path jail (authenticated):**
  - Declared `Content-Length` `> 2 MiB` `PUT /api/file`: HTTP `413` JSON body,
    `reqErr: null`.
  - Chunked streaming `> 2 MiB` `PUT /api/file`: HTTP `413` JSON body, `0`
    errors.
  - Hostile paths (`ads`, `trail-space`, `nul`, `con`, `com1`,
    `backslash-trav`): HTTP `400`, `leaked: false`; outside `symlink`: HTTP
    `403`, `leaked: false`; `SIGINT` exit `28.31 ms`.
- **`coral_render` `options.outputPath` (cwd in `/tmp`, canary outside):**
  `CON.svg`, `out.svg:stream`, `../escape.svg`, `out-link/leak.svg` all
  returned `isError: true`, `outsideLeaked: false`.
- **Synthetic Windows `build.mjs` `//?/` prefix:** fixed by `D2`.
- **`website/` `domutils@4.1.2` + `svgo`:** `domutilsVersion: "4.1.2"`;
  `svgo.optimize()` on real Anemone Coral SVG (`68,844 B -> 68,203 B`,
  `hasSvg: true`, `error: null`); `generate-diagrams.mjs --check` **PASS**;
  disposable `/tmp` `vite build` **PASS**.

### P7 — CLI `0.2.24` Surface (`taskset -c 0,1`): **PASS**

- `guide --list --json`: `13` notations; `guide <notation> --edition
  0.2.24|0.2.21|0.2.8 --json`: `39/39` succeeded (`0` empty `0.2.24` templates).
- `convert --from mermaid --to coral|json` and `from-mermaid` with
  `--target-edition 0.2.24 --state-target-edition 0.2.24`: `5/5` families
  emitted `@coralVersion "0.2.24"`, parsed JSON, and passed `validate --strict`
  with exit `0`.

## 3. UNAVAILABLE / NOT RUN Targets

| Target | Reason |
| --- | --- |
| Windows x64 (`win32`, native Winsock TCP `RST` & NTFS semantics) | Linux-only local host; validated remotely in hosted `final_candidate=true` CI |
| macOS arm64 (`darwin`, `/var` -> `/private/var` `tmpdir()`) | Linux-only local host; validated remotely in hosted `final_candidate=true` CI |
| Minimum-runtime `Node v24.19.0` & hosted `final_candidate=true` matrix | Local host runs `Node v26.8.2`; executes remotely on `release/0.2.24` |
| External npm registry (`smoke:consumer`, `smoke:native`, `verify-packed-*`) | Offline sandbox environment (no external network access) |
| Physical mobile hardware (`test:e2e:on-device`) | No physical mobile device attached to local host |
