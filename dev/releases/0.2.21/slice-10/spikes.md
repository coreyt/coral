# Coral 0.2.21 — Slice 10 Technical Spikes (`S1`–`S4`)

Status: **Complete (Empirical Data Recorded on `dev/0.2.21` @ `73dd9202`)**.
Zero files under `packages/` were modified. The standalone HTML/SVG mockup
from Spike S4 is committed durably at
[clipart-vs-card-comparison.html](clipart-vs-card-comparison.html). The four
one-off benchmark/proof scripts were executed via Node `26.8.2` from the
session scratch directory with exact observed outputs recorded below.

---

## Spike S1 — Frozen Catalog Digest Isolation Proof (`notations/index.ts`)

- **Command:** `node spike-s1-digest.mjs` (exit `0`, against built
  `packages/render/dist` and `packages/language/dist`)
- **Observed Results:**
  - All **`50`** manifest catalog entries across editions `0.2.8`, `0.2.9`,
    `0.2.14`, and `0.2.17` match installed runtime snapshots
    (`manifestMismatches: []`).
  - Baseline `uml-state@1.1.0` (`0.2.17`) pin:
    `sha256-528426177521c593c78acfbb60541dd1e92e88d5054bb6caceeae1f773d07489`
    (`umlState0217CurrentReproMatchesPin: true`).
  - Simulating a synthetic symbol
    `{ id: 'uml-state-history', addedInEdition: '0.2.21' }`:
    - Unfiltered `snapshotFor0217`
      ([notations/index.ts](../../../../packages/render/src/notations/index.ts#L264-L266)):
      `sha256-cff882b14be3fe9778bca6eec745b883d73433c1b6476ef43f6399594ff15a53`
      (**`umlState0217UNFILTEREDBroken: true`**).
    - Filtered with `!item.addedInEdition || !editionAdmits0221(item.addedInEdition)`
      plus stripping `symbols0221`, `edgeStyles0221`, `connectionRules0221`,
      and `validation0221`: **`umlState0217FILTEREDPreservesPin: true`**
      (`sha256-52842617...`).
  - Simulating `*0221` notation fields on `erd` (`0.2.14` pin
    `sha256-3cdd1e70...`) and `architecture` (`0.2.8` pin `sha256-79f8605c...`):
    - Unstripped: **`erd0214UNSTRIPPEDBroken: true`**,
      **`arch028UNSTRIPPEDBroken: true`**.
    - Stripped: **`erd0214STRIPPEDPreservesPin: true`**,
      **`arch028STRIPPEDPreservesPin: true`**.
- **Required Edition `0.2.21` Isolation Touchpoints (Slices 20, 40 & 50):**
  - `packages/render/src/notations/index.ts` (`snapshotFor`, `snapshotFor0214`,
    `snapshotFor0217`, `snapshotFor0221`, `notationCatalogIdentityForEdition`,
    `installedCatalogSnapshotForEdition`)
  - `packages/render/src/types.ts` (optional `symbols0221`, `edgeStyles0221`,
    `connectionRules0221`, `validation0221`)
  - `packages/render/src/installedDocument028.ts` (`trustedDigests`)
  - `packages/render/src/successorInterpretation028.ts`
    (`successorCatalogSnapshot028`, `resolveSuccessorGraphNodes028`)
  - `packages/render/src/rulesets/index028.ts` (`profileRuleCardForEdition`)
  - `packages/render/src/svg/serialize.ts:989–998` and
    `packages/diagram-editor/src/hooks/diagramUtils.ts:521–537` (extract one
    shared `derivedEdition` helper handling `1.2.0` -> `'0.2.21'` instead of
    falling back silently to `'0.2.8'`)
  - `packages/render/src/layout/portSlotAllocator0211.ts:422–423` (extend
    `auditCatalogPortContracts0211` to `symbols0214` / `symbols0217` /
    `symbols0221`)

---

## Spike S2 — `@graph-ir/core@0.2.4` vs. Coordinated `@graph-ir/core@0.2.5`

- **Command:** `node spike-s2-graphir.mjs` (exit `0`, invoking
  `validateGraphIRSuccessor` from
  `node_modules/@graph-ir/core/dist/validation/successor-candidate.js`)
- **Observed Results:**
  - `enumAndModifiersGraph` (`enum` + `literals` + `ClassifierLiteral` +
    classifier `modifiers: ['abstract']` + member `modifiers: ['static']` /
    `['abstract']` + `List<OrderItem>`, `String[]`, `Map<String, Object>` +
    optional member/param types, with `ClassifierParameter` omitting `id`):
    **`valid: true`** (`0` errors, `0` warnings).
  - `lostFoundUnlabeled` (`interaction.messages` with `lost`/`found` +
    `interaction.items` entries `{ kind: 'message', id: 'm1' }` and `'m2'`):
    **`valid: true`** (`0` errors, `0` warnings).
  - `lostFoundLabeled` (adding `label: 'dropped'` / `'external event'`):
    **`valid: false`** (`additionalProperties: false` rejects `label` on
    `lost` and `found` in `graph-ir-4.0.candidate.schema.json:2018–2064`).
  - `stateWithClassifier` (`classifier: { kind: 'state', ... }`):
    **`valid: false`** (`Classifier.kind` enum is closed to
    `class | interface | enum`).
  - `stateWithProperties` (`properties.stateBehaviors0221`):
    **`valid: true`** (`0` errors, `0` warnings).
- **Decision Matrix for HITL Gate 1:**

| Criterion | Option A — Stay on `@graph-ir/core@0.2.4` | Option B — Coordinated `@graph-ir/core@0.2.5` |
| --- | --- | --- |
| Labeled `lost`/`found` in GraphIR 4 | Unsupported (withhold/refuse label on GraphIR 4 export; allow visual label) | **First-class** optional `label?: string` on `lost`/`found` |
| `uml-state` `entry`/`do`/`exit` storage | Untyped `properties.stateBehaviors0221` (mirrors `erdColumns0214`) | **Typed** optional state-behavior contract in GraphIR 4 schema/validator |
| GraphIR 3 (`3.0.0`) compatibility | Unchanged | Unchanged (additive GraphIR 4 only) |
| Release coupling & blast radius | Zero external publish; Slice 40 runs immediately | Requires coordinated `graph-ir` PR/publish + `graph-ir-tools` validator + `check:graphir-adoption` lockfile bump before Slice 40 |

- **Recommendation:** **Option B (`@graph-ir/core@0.2.5`)** if labeled
  `lost`/`found` edges and typed `uml-state` behaviors should be portable
  first-class GraphIR 4 meaning (matching `ENG-06` coordinated governance);
  otherwise **Option A (`0.2.4`)** keeps `0.2.21` self-contained while still
  delivering `enum` literals, modifiers, generic/optional types, and unlabeled
  `lost`/`found`.

---

## Spike S3 — `libavoided-js@0.1.3` Multi-Edge Batch & Polyline Benchmark

- **Evidence:** `spike-s3-libavoided.mjs` plus inspection of
  `/home/coreyt/projects/libavoided-js/src/router.ts:18–177`.
- **Observed Benchmarks:**
  - Full-graph `perf-349n` (`349` obstacles, `348` edges): **hung `> 70s`**
    (cancelled).
  - Real Coral `architecture` (`8` nodes, `8` edges; ELK+Coral layout
    `146.82ms`):

| Case | Mode | Style | Obstacles | Edges | Wall ms | Crossings | Overlap px | Obs Hits | Total Bends |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `real-arch` | single | orthogonal | 8 | 8 | `16.42` | 0 | 4 | 0 | 10 |
| `real-arch` | batch | orthogonal | 8 | 8 | `11.23` | 1 | 0 | 0 | 10 |
| `real-arch` | batch | polyline | 8 | 8 | `6.89` | 1 | 0 | 0 | 10 |
| `grid-12n` | single | orthogonal | 12 | 19 | `33.34` | 0 | 200 | 4 | 0 |
| `grid-12n` | batch | orthogonal | 12 | 19 | `49.40` | 0 | 200 | 4 | 0 |
| `grid-12n` | batch | polyline | 12 | 19 | `62.16` | 0 | 200 | 4 | 0 |
| `grid-48n` | single | orthogonal | 48 | 95 | `573.32` | 0 | 1500 | 18 | 0 |
| `grid-48n` | batch | orthogonal | 48 | 95 | `1086.55` | 0 | 1500 | 18 | 0 |
| `grid-48n` | batch | polyline | 48 | 95 | `1167.51` | 0 | 1500 | 18 | 0 |
| `grid-48n-10e` | single | orthogonal | 48 | 10 | `63.82` | 0 | 200 | 3 | 0 |
| `grid-48n-10e` | batch | orthogonal | 48 | 10 | `56.57` | 0 | 200 | 3 | 0 |
| `grid-48n-10e` | batch | polyline | 48 | 10 | `54.30` | 0 | 200 | 3 | 0 |
| `perf-349n-10e` | single | orthogonal | 349 | 10 | `1186.04` | 0 | 0 | 0 | 0 |
| `perf-349n-10e` | batch | orthogonal | 349 | 10 | `371.65` | 0 | 0 | 0 | 0 |
| `perf-349n-10e` | batch | polyline | 349 | 10 | `407.49` | 0 | 0 | 0 | 0 |

- **Root-Cause Architectural Findings (`libavoided-js/src/router.ts:18–177`):**
  1. **`opts.routingStyle` (`'polyline'`) is ignored:** `router.ts` never reads
     `opts.routingStyle`; `buildGrid`, `findPath`, and `simplifyPaths` are 100%
     orthogonal-only despite `types.ts:24,30` declaring
     `routingStyle?: 'orthogonal' | 'polyline'`.
  2. **Silent through-obstacle straight-chord fallback (`router.ts:133–136`):**
     When A* `findPath` returns `null`, `routeEdges` silently emits
     `[edge.sourcePoint, edge.targetPoint]`, causing `totalBends: 0`,
     `obsHits: 3–18` on `grid-12n` and `grid-48n`.
  3. **Scale cliff:** Full-graph batch routing explodes past `48` obstacles;
     small obstacle sets (`<= 64` local obstacles, `<= 16` fallback edges) stay
     fast (`~11–57ms`), while batching saves `3.2×` on `perf-349n-10e`
     (`371.65ms` vs `1,186.04ms`) by building the grid once.
- **Locked Slice 60 Architecture:** Keep `libavoided-js` pinned at `0.1.3` for
  `0.2.21`. Implement `POLYLINE`/`SPLINES` coordination natively in Coral
  (`spatial.ts`/`batchRouter0211.ts`), keep `batchRouter0211` analytic passes
  primary, restrict batched `libavoided-js` orthogonal fallback to
  `2 <= fallbackEdges.length <= 16` and `localObstacles.length <= 64`
  (bounding-box-culled), and retain strict post-validation (`isPathOrthogonal`,
  `respectsEndDirections`, `!pathHitsObstacles`). Both upstream `libavoided-js`
  findings are optional future work outside `0.2.21`.

---

## Spike S4 — 48-Icon Kit, Clipart-to-Card & Browser Payload Budget Proof

- **Command:** `node spike-s4-bundle-budget.mjs` (exit `0`, measuring built
  `packages/browser/dist/coral-browser.{iife,}.js` with `zlib.gzipSync`
  level `9`)
- **Measured Bundle Baseline & Synthetic Deltas (`gzip -9`):**
  - Baseline IIFE: `2,579,573 B` raw / **`845,349 B` (`825.54 KiB`)** gzip-9
    (matches `test/bundle.test.ts` `825.5 KiB`).
  - Baseline ESM: `2,579,539 B` raw / **`845,326 B` (`825.51 KiB`)** gzip-9.
  - Cap: **`921,600 B` (`900.00 KiB`)** — remaining headroom: **`76,251 B`
    (`74.46 KiB`)**; exact `2` WOFF2 faces (`Coral Inter`, `Coral Lowfi Caveat`).
  - Synthetic deltas: `+36` duotone glyphs **`+521 B`**, ERD/UML structured cell
    helper **`+279 B`**, `sketch` tactile contour helper **`+306 B`**, combined
    Option A **`+1,085 B` (`826.60 KiB`)**, Option B catalog entries
    **`+390 B` (`826.98 KiB`)**.
  - **Entropy caveat:** Synthetic loop-generated SVG paths compress more tightly
    than hand-authored icons; budget **`~3–6 KiB` gzip-9** conservatively for
    the real `36` duotone glyphs + cells + sketch register (`~828.5–831.5 KiB`,
    leaving `> 68 KiB` below `900 KiB` and well inside the `855 KiB` Slice 30
    target).
- **Durable Visual Comparison Mockup:**
  [clipart-vs-card-comparison.html](clipart-vs-card-comparison.html) (Light &
  Dark side-by-side for `aiml-llm`, `data-warehouse`, and `infra-compute` with
  `AWS` pill).
- **Clipart Strategy Decision Matrix (14 shapes across `aiml`,
  `data-engineering`, `infrastructure`):**

| Criterion | Option A — Parrotfish Card Transform (`anemone` only) | Option B — Edition `0.2.21` Catalog Cards (`hifi` + `anemone`) |
| --- | --- | --- |
| Catalog digest impact | **Zero** (`0.2.8`–`0.2.17` untouched) | New `0.2.21` catalog digests (`0.2.8`–`0.2.17` remain immutable) |
| `hifi` / `lowfi` consistency | Keeps Visio-era silhouettes in `hifi`/`lowfi` | Clean icon-badged cards in **both** `hifi` and `anemone` under `@coralVersion "0.2.21"` |
| Native `infrastructure` provider pills | Enabled via Parrotfish card transform in `anemone` | Enabled cleanly on card geometry across `hifi` + `anemone` |
| Layout / pre-layout 3-tier sizing | Presentation-only inside existing fitted box | Native pre-layout 3-tier `architecture` card measurement (`Title` / `[tech]` / `desc`) |
| Visual rubric (`visual-communication-design`) | High in `anemone` (`>= 4.5/5.0` target); mixed in `hifi` | Consistently `>= 4.5/5.0` across Precision styles |

- **Recommendation:** **Option B** for `@coralVersion "0.2.21"` (consistent
  modern icon-badged cards + pre-layout 3-tier sizing while keeping
  `0.2.8`–`0.2.17` byte-identical), paired with Option A's non-breaking
  `anemone` icon/pill presentation upgrades in Slice 30 so legacy `0.2.14` docs
  also benefit immediately.
