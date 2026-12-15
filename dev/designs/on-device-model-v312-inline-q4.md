# On-device editing model v3.12-inline Q4 integration design

Status: approved design and implementation plan for replacing the shipped
`coralsmol-lfm230-r2f-q4` browser artifact with the verified `wise-bal-v2-v4`
Q4 ONNX model (`LFM2.5-230M`, 30/30 gates and 6/6 pilot rule pass in both FP32
and Q4 ONNX).

## 1. Summary and scope

Coral currently ships `coralsmol-lfm230-r2f-q4` in
[model-manifest.json](../../packages/diagram-editor/src/onDeviceModel/model-manifest.json).
The new champion checkpoint `wise-bal-v2-v4` — a float64 WiSE-FT merge of
`soup2-bal`, `soup2-dpo-v2`, and `soup2-dpo-v4` fine-tuned from Liquid AI's
`LFM2.5-230M` — passes **30/30 evaluation gates** and **6/6 pilot checks** in
both native FP32 and exported INT4 Q4 ONNX (`coralsmol-lfm-export/1`).

| Metric (gate threshold) | `v3.9` ref | `v3.12` pilot | `wise-bal-v2-v4` FP32 | `wise-bal-v2-v4` Q4 ONNX |
| --- | ---: | ---: | ---: | ---: |
| Gates passed | 9/30 | 24/30 | 30/30 | 30/30 |
| Pilot rule vs `v3.9` ref | — | 5/6 | 6/6 | 6/6 |
| `v4 qualified` (>= 45/56) | 34/56 | 28/56 | 53/56 | 52/56 (92.9%) |
| `v3 qualified` (>= 44/54) | 35/54 | 42/54 | 49/54 | 49/54 (90.7%) |
| `v3 case-qualified` (>= 12/14) | 10/14 | 8/14 | 13/14 | 13/14 (92.9%) |
| `v3 pair` / `v3 elsewhere` (>= 114/120) | 110 / 111 | 111 / 111 | 119 / 119 | 119 / 119 (99.2%) |
| `v3` / `v4` / `v5` ask (>= 96/120) | 46 / 62 / 50 | 108 / 105 / 107 | 115 / 113 / 112 | 115 / 110 / 110 |
| `v5` follow-up click (handle, >= 98%) | — | 108/108 | 108/108 | 108/108 (100%) |
| `v5` follow-up typed / neighbour (>= 90%) | — | 270 / 77 | 270 / 77 | 270/270 · 77/77 (100%) |
| `clear first-turn asks` (<= 5.5) | 2/1960 | 6/1960 | 5/1960 | 4/1960 |
| `probes16` (>= 54.2%) | 57.8% | 56.2% | 72.4% | 67.2% |
| `sampled16` (>= 67.5%) | 70.4% | 82.7% | 79.8% | 77.4% |
| `p1-unquoted-lower` greedy / + logit guard | 80.9% / — | 83.3% / — | 89.0% / 91.9% | 84.2% / 86.6% |
| `p1-plain-unquoted-lower` greedy / + logit guard | — | — | 84.1% / 87.6% | 81.6% / 85.6% |
| `casual-eval` (>= 79.8%) / `natural` | 80.2% / 81.9% | 81.9% / — | 81.5% / 86.2% | 80.2% / 83.8% |
| `dev200` | 99.5% | 100.0% | 100.0% | 100.0% |

Three host-side mechanisms enable these gains without changing the frozen
`coralsmol-compact/3` system prompt or increasing model size:

1. **Inline parent group labels** in the compact snapshot (`in nK "Group"`),
   turning 2-hop group lookup into a 1-hop match (+5.7% prompt tokens).
2. **Restated choices with adjacent arrows** (`choices:` system message after
   `ask ambiguous`, appending `; arrows: to nK "Label", from nJ "Label"`)
   plus **click-by-handle** answers, extending the
   `experiment/coralsmol-choices` POC (`002cc22e` and `629d7274`).
3. **Optional opening-quote leading-space logit guard** in `model.worker.ts`,
   eliminating BPE `" word"` glitches on unquoted lowercase prompts (+2.4 to
   +4.0 pts on Q4 with zero regressions).

### Package and surface boundaries

- **`packages/diagram-editor`:** Owns all runtime changes (`src/onDeviceModel/`,
  `scripts/on-device-model-manifest.mjs`, `manual/`, `test/onDeviceModel/`).
- **`packages/browser`:** Zero changes. `@coral-viz/browser` is Coral's
  zero-framework standalone SVG and plain-text embedder; it has no React,
  editor, WebGPU, or on-device AI surface.
- **Static delivery (`vite.config.ts`, `scripts/online-delivery.mjs`):** Zero
  header changes. The worker runs ONNX Runtime with `numThreads = 1` and
  `proxy = false`, so cross-origin isolation (`COOP`/`COEP`) is not required.
  `moduleGraph.test.ts` continues to enforce that zero on-device code enters
  the main bundle when the feature is off.
- **Website (`website/embed/mcp/index.html`):** Already states `~219 MB`
  decimal download and LFM Open License v1.0; no change required (see byte-size
  reconciliation below).
- **Requirements and Use docs:** Updated under `dev/requirements/` and
  `docs/use/` to reflect the amended wire contract, qualified references, and
  disambiguation flow while keeping capability truth strict (`REQ-H1`).

## 2. Model artifact, byte-size precision, and hosting

### Export provenance

The verified export lives at
`local/artifacts/slice-250/exports/lfm230-v312-inline-wise-bal-v2-v4/` in the
`coralsmol` training worktree (`manifest.json` schema `coralsmol-lfm-export/1`),
and is backed up in private Hugging Face dataset `coreyt/coralsmol-runs` under:

- Native checkpoint: `runs/lfm230-v312-inline-wise-bal-v2-v4/native`
- Q4 ONNX browser bundle: `runs/lfm230-v312-inline-wise-bal-v2-v4/onnx-q4`

Key graph provenance from `manifest.json`:

- `nativeWeightSha256`:
  `24a0a39a832faa8a117cd4116308576a00ce33966db0c55bc292b59e550e1a91`
- `exporterRevision`: `5ae758991464f2acd77c4ba5b654a9f32dbd60ea`
- `localLoaderOverrideSha256`:
  `8a322f0801be6f11f710abe8a63ceddd2dc014ee8deca8beefa43fbc69bb38d1`
- `remoteCode`: `false`
- Q4 graph (`onnx/model_q4.onnx`): IR version `10`, opsets `ai.onnx: 21` and
  `com.microsoft: 1`, `lastTokenProjection` output `batch,1,vocabulary`
  (`selectedPosition: -1`), `allInputFactsAndCachesRetained: true`,
  `learnedInitializerRecordsSha256`:
  `5f5523671325ca465f2e8abc6d3d32f79737c46a35bc91514fe752dd07a43aff`.
- Quantized operators: `83` `com.microsoft:MatMulNBits`, `1`
  `com.microsoft:GatherBlockQuantized`, `6` `com.microsoft:GroupQueryAttention`,
  `12` `com.microsoft:RotaryEmbedding`, `1`
  `com.microsoft:SkipSimplifiedLayerNormalization`.

### Exact 9-file Q4 manifest and SI vs binary size reconciliation

Only the two Q4 ONNX files change relative to shipped
`coralsmol-lfm230-r2f-q4`. All seven tokenizer, configuration, template, and
license files are byte-identical.

| Path | Bytes | SHA-256 | Diff vs shipped R2f |
| --- | ---: | --- | --- |
| `onnx/model_q4.onnx` | 168,413 | `7b2553f6f96a3ee6b7c860375d77e3abdaa5f4eb400c01b91c09c4c3b79c15b7` | Updated (same byte length) |
| `onnx/model_q4.onnx_data` | 213,651,456 | `0d9f9946f6967cfd4a212a5c0d21ed69677e7aa6429dca375fd07dfe893cb095` | Updated (same byte length) |
| `tokenizer.json` | 4,733,389 | `df1d8d5ec5d091b460562ffd545e4a5e91d17d4a0db7ebe733be34ed374377bd` | Identical |
| `tokenizer_config.json` | 5,521 | `d3fb773637a9f403a3ced33b5e540023e04c72707650b3b54714e495521e53a1` | Identical |
| `config.json` | 1,695 | `f32262a6eee97f20668887c90e8efe609c0f5a539f42860085062a9b404207a5` | Identical |
| `generation_config.json` | 304 | `5dc84e75f2e63831af022c7839bfeb2ac631e3ee07224db11f1bb0b97d46f56d` | Identical |
| `chat_template.jinja` | 4,762 | `c5b67247c9f736f6c40eaa91ae1ef27dc67f5b041eedaadb97a1bea5030fb0ff` | Identical |
| `LICENSE` | 10,574 | `30adf9d6478191fb87f2424f63ba0728598335aaf99cd2848ef17e8e545fe94b` | Identical |
| `LICENSE.md` | 306 | `2f1c000105b4be9b76a8633e11d8ac6be78cf6bfe2dc9cc1b5eef9ac19e91dbb` | Identical |
| **Total (`totalBytes`)** | **218,576,420** | — | **Identical total bytes** |

**Byte-size accuracy note:** The experiment report refers to
`model_q4.onnx_data` as **204 MB** using binary mebibytes
(`213,651,456 / 1,048,576 = 203.75 MiB`). The full 9-file browser download is
`218,576,420` bytes:

- Binary: `208.45 MiB` total (`203.75 MiB` weights + `4.70 MiB` tokenizer and
  metadata).
- Decimal SI: `218.58 MB` total (`213.65 MB` weights + `4.92 MB` tokenizer and
  metadata).

Because `OnDevicePreference.tsx` formats sizes as
`Math.round(bytes / 1_000_000) + ' MB'`, the enable dialog and Preferences panel
will display **219 MB**. All user-facing docs and website copy MUST keep
**about 219 MB** (optionally clarifying `204 MiB` of quantized weights where
useful) so UI and documentation stay consistent.

### License notice

`LICENSE` (LFM Open License v1.0, `10,574` bytes) and `LICENSE.md` (`306` bytes)
match `packages/diagram-editor/src/onDeviceModel/model-LICENSE.txt` verbatim.
`preference.test.tsx` continues to verify that `model-LICENSE.txt` matches the
manifest `LICENSE` SHA-256. No license-text update is needed.

### Publishing workflow to public Hugging Face model repository

`coreyt/coralsmol-runs` is a private backup dataset repo and MUST NOT be
referenced by `model-manifest.json`. Publication promotes only the 9 Q4 files
(never `onnx/model.onnx` or `onnx/model.onnx_data`) to the public model
repository `coreyt/coral-diagrams-lfm2.5-230m` (see Section 8):

1. Verify `coreyt/coralsmol-runs` contains the exact SHA-256 digests above (or
   read directly from the local verified export directory).
2. Publish only the 9 files in `Q4_FILES` plus an updated model card `README.md`
   (recording `wise-bal-v2-v4`, `v3.12-inline`, and LFM Open License v1.0
   attribution) as a new commit on `coreyt/coral-diagrams-lfm2.5-230m`.
   Because `model-manifest.json` pins an immutable 40-character git `revision`
   SHA, existing Coral releases pinned to
   `bf57f7016a3c438d6fb1ac2a8f98430a19ce4b43` continue to resolve R2f without
   interruption.
3. Capture the resulting 40-character commit hash `NEW_REV` and regenerate
   `packages/diagram-editor/src/onDeviceModel/model-manifest.json` via
   `scripts/on-device-model-manifest.mjs`:

   ```sh
   node packages/diagram-editor/scripts/on-device-model-manifest.mjs \
     --export /mnt/data/worktrees/coralsmol/coral/dev/experiments/coralsmol/local/artifacts/slice-250/exports/lfm230-v312-inline-wise-bal-v2-v4 \
     --model-id coralsmol-lfm230-v312-q4 \
     --inline-parents \
     --choices restated-arrows \
     --opening-quote-guard \
     --repository coreyt/coral-diagrams-lfm2.5-230m \
     --revision 6cc35330636080a8e0556f44a57bced3ca435aef \
     --out packages/diagram-editor/src/onDeviceModel/model-manifest.json
   ```

4. Before Phase 5 browser verification completes on the local export, keep
   `repository: null, revision: null` on the development branch (unpublished
   guard in `storage.ts`) or point only acceptance harnesses at `--baseUrl` via
   `composeOnDeviceModel`. Pin `--repository` and `--revision` only once Gates
   B1–B3 pass.

### Manifest schema update and OPFS cache migration

`model-manifest.json` stays on schema `coral-on-device-model-manifest/1` with
strictly backwards-compatible optional fields:

```json
{
  "schema": "coral-on-device-model-manifest/1",
  "modelId": "coralsmol-lfm230-v312-q4",
  "licence": "LFM Open License v1.0",
  "source": {
    "host": "huggingface.co",
    "repository": "coreyt/coral-diagrams-lfm2.5-230m",
    "revision": "6cc35330636080a8e0556f44a57bced3ca435aef"
  },
  "files": [ "... 9 files ..." ],
  "totalBytes": 218576420,
  "contract": {
    "format": "coralsmol-compact/3",
    "plan": "coral-plan/1",
    "sha256": "7551b5d8f5ce54a199e6600f8c0ce1d7e5f55a3513ecda1ca8e6ad88ac119181",
    "inlineParents": true,
    "choices": "restated-arrows"
  },
  "decoding": {
    "openingQuoteNoSpace": true
  },
  "tokenCaps": {
    "input": 2048,
    "output": 1024
  }
}
```

#### Cache rotation behavior for returning R2f users

- `manifestIdentity` in `storage.ts` hashes
  `{ modelId, files, contract }`. Because `modelId`, both Q4 file hashes, and
  `contract` change, an OPFS directory holding `coralsmol-lfm230-r2f-q4`
  automatically evaluates to `storedModelState() === 'other'`.
- Keep `decoding` **outside** `manifestIdentity`: toggling a decode-time guard
  does not alter OPFS files and MUST NOT force users to re-download 219 MB.
- `storageEstimate()` already adds `await storedBytes(root)` to free quota
  because `downloadModel()` calls `removeDirectory(root)` before streaming the
  new files. Returning users will never fail quota checks solely because the old
  R2f files occupy 219 MB.
- **UX improvement for returning users:** Today, `index.ts` maps both `'none'`
  and `'other'` to `code: 'not-ready'`, and `OnDevicePanel.tsx` always displays
  `"Download the model in Preferences first."` Update `index.ts` and
  `OnDevicePanel.tsx` to return `code: 'model-outdated'` when
  `state === 'other'`, displaying:
  "A newer on-device model is required for this Coral release. Open
  Preferences to replace the stored model."
  In **Preferences**, `OnDevicePreference.tsx` already shows
  "A different model version is stored. Downloading replaces it." alongside
  **Download model** and **Remove model**.

## 3. Prompt and wire contract updates

### Unchanged frozen system contract (`contract.ts`)

`FROZEN_CONTRACT` (`coralsmol-compact/3`) and its SHA-256
`7551b5d8f5ce54a199e6600f8c0ce1d7e5f55a3513ecda1ca8e6ad88ac119181` are
**unchanged**. `wise-bal-v2-v4` was trained on those exact bytes.

### Manifest TypeScript interface (`storage.ts`)

Extend `ModelManifest` cleanly while preserving compatibility with R2f and
test fixtures:

```ts
export type ChoicesMode = 'restated' | 'restated-arrows';

export interface ModelManifest {
  schema: string;
  modelId: string;
  licence: string;
  source: { host: string; repository: string | null; revision: string | null };
  files: ModelFile[];
  totalBytes: number;
  contract: {
    format: string;
    plan: string;
    sha256: string;
    /** Emit `in nK "Group"` on grouped nodes (v3.12-inline). */
    inlineParents?: boolean;
    /** Insert host-built `choices:` after `ask ambiguous` and send clicked choices as handles. */
    choices?: ChoicesMode;
  };
  decoding?: {
    /** Forbid leading-space tokens directly after an opening quote unless the user prompt quotes `" `. */
    openingQuoteNoSpace?: boolean;
  };
  tokenCaps: { input: number; output: number };
}
```

### Inline parent serialization (`translator.ts`)

Reference authority: `inline_parent_snapshot()` in `build_v312_inline.py`.

Update `renderCompactSnapshot(snapshot, table, options?)` and
`compactMessages(request, snapshot, table, options?)` to accept
`options: { inlineParents?: boolean } = {}`:

1. Build `const nodesByRef = new Map(snapshot.nodes.map(n => [n.ref, n]))`.
2. In `nodeLine(table, n, nodesByRef, inlineParents)`:
   - When `n.parent` is absent: emit `root`.
   - When `n.parent` is present:
     - Look up `const parent = nodesByRef.get(n.parent)`.
     - If `inlineParents` is true and `parent?.type === 'group'` with
       `parent.label !== undefined`: emit
       `` `in ${handleOf(table, n.parent)} ${quote(parent.label)}` ``.
     - Otherwise (either `inlineParents` is false, the parent group has no
       label, or a partial-coverage S6 disclosure omits the parent group node):
       emit `` `in ${handleOf(table, n.parent)}` ``.
3. Field order on every node line remains strictly:

```text
HANDLE TYPE ["LABEL"] (in PARENT ["GROUPLABEL"] | root) [ports p1,p2] id SOURCE_ID
```

Example comparison:

```text
# Legacy R2f (inlineParents: false)
n1 group "Team A" root id a
n2 process "Review" in n1 id r
n3 decision "Paid?" in n1 ports yes,no id d1

# v3.12-inline (inlineParents: true)
n1 group "Team A" root id a
n2 process "Review" in n1 "Team A" id r
n3 decision "Paid?" in n1 "Team A" ports yes,no id d1
```

Compatibility verification:

- `quote(parent.label)` uses `JSON.stringify`, matching Python's escaped double
  quotes in `GROUP_RE` (`"(?:\\.|[^"\\])*"`).
- `NODE_LINE` in `renderCompactChoices` matches `(?:in (n\d+)|root)(?: |$)`
  and stops at the space after `n1`, so it parses both legacy and inline-parent
  snapshots identically.
- `fakeModel.ts`'s `nodeHandle()` checks `text.includes(\` in ${parent} \`)`,
  which continues to match `in n1 "Team A" id r`.

### Restated choices with arrows (`translator.ts`)

Reference authority: `render_choices()` in `training/v3/generate.py` with
`ARROWS = True` and `renderCompactChoices()` in `baseline/compact.mjs` with
`{ arrows: true }`.

Extend the `experiment/coralsmol-choices` (`002cc22e` / `629d7274`)
implementation in `translator.ts`:

```ts
const CHOICE_NODE = /^(n\d+) (\S+)( "(?:[^"\\]|\\.)*")? (?:in (n\d+)|root)(?: |$)/;
const CHOICE_ARROW = /^e\d+ \S+ (n\d+)(?:\.\S+)? -> (n\d+)(?:\.\S+)?(?: |$)/;

export function renderCompactChoices(
  snapshotText: string,
  askText: string,
  options: { arrows?: boolean } = {},
): string | null {
  const snapshotLines = snapshotText.split('\n');
  const lines = new Map(snapshotLines.map(line => [line.split(' ')[0], line]));
  const label = (handle: string) => CHOICE_NODE.exec(lines.get(handle) ?? '')?.[3] ?? '';
  const edges = options.arrows
    ? snapshotLines.map(line => CHOICE_ARROW.exec(line)).filter((m): m is RegExpExecArray => m !== null)
    : [];
  const arrowsOf = (handle: string) => {
    if (!edges.length) return '';
    const found: string[] = [];
    for (const [, from, to] of edges) {
      if (from === handle) found.push(`to ${to}${label(to)}`);
      else if (to === handle) found.push(`from ${from}${label(from)}`);
    }
    return found.length ? `; arrows: ${found.join(', ')}` : '';
  };
  const out: string[] = [];
  const offered = askText.split('\n')[0].replace(/^ask ambiguous /, '').split(/[\s|]+/).filter(Boolean);
  for (const handle of new Set(offered)) {
    const line = lines.get(handle);
    if (!line) continue;
    const m = CHOICE_NODE.exec(line);
    if (m) {
      out.push(`${m[1]} ${m[2]}${m[3] ?? ''} ${m[4] ? `in ${m[4]}${label(m[4])}` : 'root'}${arrowsOf(m[1])}`);
    } else if (/^e\d+ /.test(line)) {
      out.push(line);
    }
  }
  return out.length ? `choices:\n${out.join('\n')}` : null;
}
```

Exact parity invariants (checked byte-for-byte against `generate.py`):

1. **Snapshot-only source:** Derived strictly from `messages[2].content` (the
   rendered snapshot text) and `reply` (the assistant's `ask ambiguous ...`
   line), never mutating or adding information outside the snapshot.
2. **Arrow filtering and format:** Only `->` relation lines match `CHOICE_ARROW`
   (matching training). Port suffixes (`.yes`, `.no`) and edge labels are
   omitted. Edge order follows snapshot `relations:` order (`e1`, `e2`, ...).
   Self-loops (`n2 -> n2`) emit `to n2 "Label"` once (`if (from === handle)`
   takes precedence over `else if (to === handle)`). Nodes with no matching
   arrows omit `; arrows:` entirely.
3. **Deduplication and ordering:** Handles are extracted from line 0 of
   `askText` only, split on `[\s|]+`, and deduplicated in first-seen order via
   `new Set(...)` (matching Python `dict.fromkeys`).
4. **Edge choices:** Any offered `eN` handle emits its verbatim snapshot line.
5. **Turn-2 message layout:** When `manifest.contract.choices` is `'restated'`
   or `'restated-arrows'` and `renderCompactChoices(...)` returns non-null
   text, insert `{ role: 'system', content: choices }` between the assistant's
   `ask ambiguous` message and the user's answer message (both for clicked
   buttons and typed answers). When `askText` is `ask unclear`, no `choices:`
   message is inserted (`renderCompactChoices` is not called or returns `null`).

Example turn-2 message sequence (`choices: 'restated-arrows'`):

```text
[0] system:    <FROZEN_CONTRACT>
[1] user:      rename review to approve
[2] system:    snapshot ...
               nodes:
               n1 group "Team A" root id a
               n2 process "Review" in n1 "Team A" id r
               n3 group "Team B" root id b
               n4 process "Review" in n3 "Team B" id r
               n5 terminal "Start" root id start
               relations:
               e1 flow n5 -> n2
[3] assistant: ask ambiguous n2 | n4
[4] system:    choices:
               n2 process "Review" in n1 "Team A"; arrows: from n5 "Start"
               n4 process "Review" in n3 "Team B"
[5] user:      n4
```

### Click-by-handle answers and duplicate-label button handling (`OnDevicePanel.tsx`)

Adopt the Fable-reviewed design from `experiment/coralsmol-choices`
(`629d7274`):

- When `manifest.contract.choices` is set (`'restated'` or `'restated-arrows'`),
  each choice button's submitted answer is resolved from the validated
  `response.choices` refs via the handle table:
  `choice.refs.map(ref => exchange.table.toHandle.get(ref)).join(' ')`.
  This avoids re-parsing raw `askText` and handles multi-handle pair choices
  (`ask ambiguous n3 n4 | n5` -> button sends `"n3 n4"`).
- When two or more offered choices share the exact same human-readable `label`
  (for example, two `"Review"` nodes inside the same `"Team A"` group), omit
  buttons for the colliding labels
  (`labels.indexOf(choice.label) === labels.lastIndexOf(choice.label)`). The
  **Your answer** field stays focused and active so the user can disambiguate
  by typing (for example, `"the one connected to Start"`), which the model now
  resolves at `100%` (`77/77` on `v5` neighbour answers) thanks to `; arrows:`.

## 4. Decoding and opening-quote logit guard

### Problem and measured Q4 impact

In unquoted lowercase user requests (such as `rename ship to escalate case`),
LFM2.5's ByteLevel BPE tokenizer encodes `escalate` as `Ġescalate` (leading
ASCII space). During greedy decoding right after an opening label quote `"`,
the model occasionally copies `Ġescalate` directly, producing
`label n11 " escalate case"`.

A deterministic 5-line quote-parity `LogitsProcessor` (`test_logit_guard.py`)
forbids leading-space tokens directly after an opening quote unless the user's
own prompt explicitly quotes a leading space (`" `):

| Q4 ONNX benchmark (`wise-bal-v2-v4`) | Plain greedy | With logit guard | Delta | Leading-space errors |
| --- | ---: | ---: | ---: | ---: |
| `p1-unquoted-lower` (209) | 84.2% | **86.6%** | **+2.4 pts** | 0 |
| `p1-plain-unquoted-lower` (201) | 81.6% | **85.6%** | **+4.0 pts** | 0 |
| Remaining 28 gates | All PASS | All PASS | 0.0 pts | 0 |

### Worker design (`model.worker.ts` and `client.ts`)

1. **Plumbing:** Add `openingQuoteNoSpace?: boolean` to `WorkerRequest` and
   `ClientOptions`. `composeOnDeviceModel()` passes
   `openingQuoteNoSpace: Boolean(manifest.decoding?.openingQuoteNoSpace)`.
2. **Prompt exemption:** Before `model.generate`, compute:

   ```ts
   const allowQuotedSpace = request.messages
     .filter(m => m.role === 'user')
     .map(m => m.content)
     .join(' ')
     .includes('" ');
   const useQuoteGuard = Boolean(request.openingQuoteNoSpace && !allowQuotedSpace);
   ```

3. **Fast per-worker token mask construction:** Because `OnDeviceModelClient`
   spawns a fresh worker per exchange (`REQ-G2`), calling
   `tokenizer.decode([id])` 65,536 times inside every worker would add
   unnecessary startup latency. Instead, extract the forbidden token IDs
   directly from the verified OPFS `tokenizer.json` file (already in OPFS):
   - Parse `tokenizer.json` once when `useQuoteGuard` is true (~10–15 ms).
   - Detect ByteLevel decoding (`decoder.type === 'ByteLevel'` or
     `decoder.type === 'Sequence'` containing a single `ByteLevel` decoder,
     which matches LFM2.5's exact `tokenizer.json`).
   - Collect into `Int32Array`:
     - `spaceIds`: every entry `[tok, id]` in `model.vocab` starting with
       `\u0120` (`Ġ`, 34,146 tokens on LFM2.5), plus any `added_tokens` whose
       `content` starts with `' '`.
     - `openSpaceIds`: every entry `[tok, id]` in `model.vocab` containing
       `"\u0120` (0 tokens on LFM2.5), plus any `added_tokens` whose `content`
       contains `'" '`.
   - Fallback for non-ByteLevel tokenizers: iterate `0..vocabSize-1` using
     `tokenizer.decode([id], { skip_special_tokens: false })`.
4. **`OpeningQuoteNoSpaceProcessor` (Transformers.js v4):**

   ```ts
   import { LogitsProcessor, LogitsProcessorList } from '@huggingface/transformers';

   class OpeningQuoteNoSpaceProcessor extends LogitsProcessor {
     constructor(
       private readonly tokenizer: { decode(ids: number[], opts: Record<string, unknown>): string },
       private readonly promptLen: number,
       private readonly spaceIds: Int32Array,
       private readonly openSpaceIds: Int32Array,
     ) { super(); }

     _call(inputIds: (bigint | number)[][], logits: { data: Float32Array }) {
       const row = inputIds[0];
       const gen: number[] = [];
       for (let i = this.promptLen; i < row.length; i++) gen.push(Number(row[i]));
       const text = gen.length
         ? this.tokenizer.decode(gen, { skip_special_tokens: false, clean_up_tokenization_spaces: false })
         : '';
       const nl = text.lastIndexOf('\n');
       const line = nl >= 0 ? text.slice(nl + 1) : text;
       let quotes = 0;
       let escaped = false;
       for (let i = 0; i < line.length; i++) {
         const ch = line[i];
         if (escaped) escaped = false;
         else if (ch === '\\') escaped = true;
         else if (ch === '"') quotes++;
       }
       const mask = quotes % 2 === 1 && line.endsWith('"')
         ? this.spaceIds
         : quotes % 2 === 0
           ? this.openSpaceIds
           : null;
       if (mask) {
         const scores = logits.data;
         for (let i = 0; i < mask.length; i++) {
           const id = mask[i];
           if (id < scores.length) scores[id] = -Infinity;
         }
       }
       return logits;
     }
   }
   ```

5. **Passing to `model.generate`:**

   ```ts
   const logitsProcessor = useQuoteGuard
     ? new LogitsProcessorList()
     : undefined;
   if (logitsProcessor && masks) {
     logitsProcessor.push(new OpeningQuoteNoSpaceProcessor(
       tokenizer, inputIds.length, masks.spaceIds, masks.openSpaceIds,
     ));
   }
   const output = await model.generate({
     ...inputs,
     max_new_tokens: request.maxNewTokens,
     min_new_tokens: 0,
     do_sample: false,
     num_beams: 1,
     repetition_penalty: 1.0,
     return_dict_in_generate: false,
     ...(logitsProcessor ? { logits_processor: logitsProcessor } : {}),
   } as never);
   ```

6. **Recommendation:** Ship `decoding.openingQuoteNoSpace: true` by default in
   `model-manifest.json` for `wise-bal-v2-v4`. It is purely deterministic,
   zero-regression, adds negligible runtime overhead (< 15 ms per worker init,
   < 0.1 ms per decode step), respects explicit quoted leading spaces in user
   prompts, and can be disabled cleanly in manifest or harness overrides to
   verify raw greedy parity.

## 5. Webpage, editor UX, and documentation updates

### `OnDevicePanel.tsx`

1. Read `inlineParents = Boolean(getModel().manifest.contract.inlineParents)`
   and `choicesMode = getModel().manifest.contract.choices`.
2. Pass `{ inlineParents }` to `compactMessages` when building the prompt:
   `compactMessages(text, adapted.snapshot, table, { inlineParents })`.
3. On `response.kind === 'clarify'`, compute choice buttons using `629d7274`:
   suppress buttons for duplicate rendered labels and map surviving buttons to
   resolved handles when `choicesMode` is `'restated'` or `'restated-arrows'`.
4. On `reply(text)`, when `choicesMode` is set, compute restated choices via
   `renderCompactChoices` with `{ arrows: choicesMode === 'restated-arrows' }`
   on `(current.exchange.messages[2].content, current.reply)` and insert
   `{ role: 'system', content: choices }` before the user answer when
   non-null.
5. Update the helper hint under **Request** (`hintId`):
   - Current: "For example: rename Ship to Deliver. Quotes are optional.
     Requests of one to four edits work best."
   - Updated: "For example: rename Ship to Deliver, or rename Review in Team B
     to Approve. Quotes are optional. Requests of one to four edits work best."
6. Handle `code === 'model-outdated'` distinctly from `code === 'not-ready'`
   so returning R2f users see an actionable upgrade message pointing to
   **Preferences**.

### `OnDevicePreference.tsx`

- Keep `megabytes(manifest.totalBytes)` (`219 MB`) and existing
  `stored.state === 'other'` copy ("A different model version is stored.
  Downloading replaces it.").
- Ensure `Download model` remains enabled and focused smoothly when
  `stored.state === 'other'` and `publishedBaseUrl(manifest)` is non-null.

### `manual/onDeviceFakeModel.ts`

`e2e/on-device-keyboard.spec.ts` runs against `onDeviceFakeModel.ts` using the
bundled `MODEL_MANIFEST`. Once `MODEL_MANIFEST` enables `inlineParents: true`
and `choices: 'restated-arrows'`, clicking `"Review" inside "Team B"` sends a
6-message conversation (`messages[4]` is `choices:\n...`, `messages[5]` is the
clicked handle `nK`). Update `scriptedReply()` in `onDeviceFakeModel.ts` to
handle both:

- 6-message restated-choices turns (`messages.length === 6` with
  `messages[4].role === 'system'`): if `messages[5].content` matches
  `/^n\d+$/`, return `` `label ${messages[5].content} "Approve"` ``; otherwise
  parse group text from `messages[5].content`.
- Legacy 5-message turns (kept for backwards compatibility).

### Documentation and website updates

- **`dev/requirements/system-requirements.md` (`REQ-G1`, `REQ-G2`):** Record
  the amended wire contract (`inlineParents`, `choices: "restated-arrows"`,
  click-by-handle with duplicate-label button suppression, optional
  opening-quote logit guard) and OPFS manifest-rotation UX.
- **`dev/requirements/specs/budgets-and-ceilings.md`:** Link the v3.12-inline
  Q4 upgrade to the existing 1.0 GB ceiling / `CS-10` exception pending Phase 5
  Chrome re-measurement.
- **`docs/use/explain/on-device-editing-model.md`:** Document qualified
  references (group, type, or connection), clickable disambiguation choices vs
  typed answers, natural unquoted/lowercase requests, and `219 MB` total
  download (`204 MiB` weights). Do NOT publish unmeasured Chrome benchmark
  percentages ahead of Phase 5; refresh the Chrome-measured section once Gate
  B3 completes.
- **`docs/use/how-to/edit-with-the-on-device-model.md`:** Add qualified-request
  examples and explain when to click a choice vs type in **Your answer**.
- **`dev/ROADMAP.md`:** Record the verified `v3.12-inline` Q4 candidate link.
- **`website/embed/mcp/index.html`:** Already accurate (`~219 MB`, LFM Open
  License v1.0); no change required.

## 6. Verification and release gate plan

### Automated unit and E2E suite (no GPU required)

| Test file | Required assertions |
| --- | --- |
| `test/onDeviceModel/translator.test.ts` | Byte-identical `renderCompactSnapshot` for both `inlineParents: false` (existing parity fixture) and `inlineParents: true` (new v3.12-inline fixture); unlabelled group fallback; partial-coverage missing-parent fallback; `compactMessages` passes `inlineParents` cleanly. |
| `test/onDeviceModel/choices.test.ts` | Byte-identical `renderCompactChoices(diag, ask, { arrows: true })` against `training/v3/generate.py --choices-arrows` over the full parity set (including inline-parent snapshots, ports, edge labels, self-loops, multi-handle pairs, edge choices, and non-`->` relations). |
| `test/onDeviceModel/storage.test.ts` | OPFS directory verified for R2f returns `'other'` under v3.12-inline manifest; toggling `decoding.openingQuoteNoSpace` preserves `'ready'`; `downloadModel()` cleanly removes prior R2f files; `storageEstimate()` counts replaced bytes as free. |
| `test/onDeviceModel/worker.test.ts` | `OpeningQuoteNoSpaceProcessor` masks `spaceIds` only when `n_q % 2 === 1 && line.endsWith('"')`, masks `openSpaceIds` outside quotes, respects escaped `\"`, resets per `\n`, bypasses when any user message contains `'" '`, and matches Python `test_logit_guard.py` token sets on the real `tokenizer.json`. |
| `test/onDeviceModel/panel.test.tsx` | `choices: 'restated-arrows'` sends `choices:` with `; arrows:` before clicked and typed answers; clicks send resolved handles (`n3`, `n3 n4`); identical choice labels render no buttons; `inlineParents: true` flows into `messages[2]`; `model-outdated` displays upgrade prompt. |
| `test/onDeviceModel/preference.test.tsx` | Exact `LICENSE` SHA-256 check, `219 MB` disclosure text, and `'other'` -> **Download model** upgrade path. |
| `test/onDeviceModel/moduleGraph.test.ts` | Zero static imports outside `onDeviceModel/`, zero main-chunk leakage after `npm run build`. |
| `e2e/on-device-keyboard.spec.ts` & `e2e/on-device-spatial.spec.ts` | `npm run test:e2e:on-device` passes end-to-end with `onDeviceFakeModel.ts` receiving inline-parent snapshots and 6-message handle-click follow-ups. |

### Browser WebGPU validation gates (headed Chrome on RTX 3090)

Run inside a `coralsmol-250-*` resource-guarded unit on an Ampere RTX 3090
adapter (refusing Quadro K620 / software adapters):

1. **Gate B1 — Numeric parity (`wise-bal-v2-v4-q4-gpu-ref.json.gz`):**
   Validate `onnx/model_q4.onnx` + `model_q4.onnx_data` in Chrome WebGPU
   against the 12-case FP32-activation Q4 reference (`length 16, 64, 3072`, 3
   steps each). Require zero NaNs, 12/12 top-1 agreement, and logit deltas
   within the Slice 220 WebGPU tolerance.
2. **Gate B2 — P2 acceptance (`manual/onDeviceModelAcceptance.mjs`):**
   Rebuild `test/fixtures/onDeviceModel/parity.json.gz` (or a sibling v3.12
   fixture) from `wise-bal-v2-v4` Q4 replies with inline-parent snapshots.
   Verify corrupt download never reaches `ready`, clean download verifies,
   recorded browser prompts reproduce identically, zero model-host requests
   occur once ready, **Stop** cancels, second tab returns `in-use`, and zero
   foreign requests occur.
3. **Gate B3 — Browser quality, latency, and memory (`browser-eval.mjs`):**
   Run Chrome WebGPU evaluation of `wise-bal-v2-v4` Q4 on `p1-unquoted-lower`
   (209), `p1-plain-unquoted-lower` (201), `v4 qualified` (56), and `v5`
   follow-up (click + typed + neighbour) with `openingQuoteNoSpace: true` and
   spot-check raw greedy (`false`). Measure and record:
   - Exact Chrome accuracy numbers (to refresh
     `docs/use/explain/on-device-editing-model.md` before merging to `main`).
   - Peak incremental memory (host + GPU high-water over >= 100 consecutive
     short requests with per-exchange worker termination; compare against
     1.0 GB target and `CS-10` 1.17 GB exception).
   - Cold worker load latency and decode tok/s.
4. **Gate B4 — P5 release smoke (`manual/onDeviceReleaseSmoke.mjs` and
   `manual/onDeviceFailurePaths.mjs`):**
   Update `REQUESTS` in `onDeviceReleaseSmoke.mjs` to exercise:
   - Direct unquoted lowercase (`rename ship marmot to deliver marmot`, now
     expected to produce a plan on turn 1 without `ask unclear`).
   - Qualified group reference
     (`rename review zephyr in team birch to approve zephyr`).
   - Ambiguous request with clickable handle answer and restated arrows.
   - Spatial placement, structure addition, and arrow removal.
   Verify real download from the pinned HF commit, zero exfiltration of
   `SECRETS`, zero console/page/worker errors, clean OPFS eviction recovery,
   second-tab lock, and unsupported-browser refusals.

## 7. Phased implementation plan

```mermaid
flowchart LR
    P1["Phase 1\nWire contract & translator"] --> P2["Phase 2\nWorker logit guard"]
    P1 --> P3["Phase 3\nPanel, Preferences & E2E"]
    P2 --> P4["Phase 4\nHF publish & manifest pin"]
    P3 --> P4
    P4 --> P5["Phase 5\nChrome WebGPU gates & docs refresh"]
```

| Phase | Files touched | Dependencies | Exit criteria |
| --- | --- | --- | --- |
| **Phase 1: Wire contract & translator** | `storage.ts`, `translator.ts`, `scripts/on-device-model-manifest.mjs`, `test/onDeviceModel/{translator,choices,storage}.test.ts` | Design approval | `inlineParents` and `renderCompactChoices(..., { arrows: true })` pass 100% byte-parity tests; existing R2f tests remain green when flags are omitted. |
| **Phase 2: Worker logit guard** | `model.worker.ts`, `client.ts`, `index.ts`, `test/onDeviceModel/{worker,client,index}.test.ts` | Phase 1 | `OpeningQuoteNoSpaceProcessor` passes parity tests against `test_logit_guard.py` on real `tokenizer.json`; fast ByteLevel vocab scan < 20 ms; `model-outdated` code wired in `index.ts`. |
| **Phase 3: UI & E2E harness** | `ui/OnDevicePanel.tsx`, `manual/onDeviceFakeModel.ts`, `test/onDeviceModel/{panel,preference}.test.tsx` | Phases 1–2 | Click-by-handle answers, duplicate-label suppression, updated Request hint, and `model-outdated` message pass Vitest + `npm run test:e2e:on-device`. |
| **Phase 4: HF publication & manifest** | Publish 9 Q4 files to `coreyt/coral-diagrams-lfm2.5-230m`, regenerate `model-manifest.json`, update `manual/onDeviceReleaseSmoke.mjs` | Phases 1–3, Gate B1–B2 on local export | Pinned 40-char commit hash passes `storage.test.ts`, `preference.test.tsx`, `moduleGraph.test.ts`, and `npm run verify`. |
| **Phase 5: Chrome WebGPU validation & doc refresh** | Execute Gates B1–B4 on RTX 3090; refresh Chrome-measured figures in `docs/use/explain/on-device-editing-model.md` and `dev/requirements/specs/budgets-and-ceilings.md` | Phase 4 | All 4 browser gates pass with recorded evidence; `npm run lint:md`, `npm run check:docs`, `npm run test:capability-truth`, and `npm run verify` pass cleanly. |

## 8. Finalized decisions

All four architectural decisions were approved on 2026-12-14:

1. **Public Hugging Face repository target:** Publish the 9 Q4 files as a new
   commit on the existing `coreyt/coral-diagrams-lfm2.5-230m` model repo
   (published at revision `6cc35330636080a8e0556f44a57bced3ca435aef`). Because
   `model-manifest.json` pins an exact 40-char git revision, older Coral builds
   stay pinned to R2f (`bf57f701...`) with zero breakage and one canonical repo
   URL.
2. **Default state of `decoding.openingQuoteNoSpace`:** Ship `true` by default
   on `coralsmol-lfm230-v312-q4` (+2.4 to +4.0 pts on Q4 unquoted lowercase,
   zero regressions, respects explicit `" ` in user prompts), stored outside
   `manifestIdentity` so toggling it never forces an OPFS re-download.
3. **`modelId` string:** `coralsmol-lfm230-v312-q4` (concise, parallel to
   `coralsmol-lfm230-r2f-q4`, while the HF model card records the full
   `wise-bal-v2-v4` merge provenance).
4. **Duplicate-label disambiguation buttons:** Keep
   `experiment/coralsmol-choices` (`629d7274`) behavior: suppress buttons for
   colliding rendered labels so the user types a clarifying phrase, which the
   model resolves via `; arrows:`.

## 9. Phase 5 Chrome WebGPU verification record (2026-12-14)

All live browser checks ran on headed Chrome `159.0.8154.58` with the RTX 3090
(`nvidia/ampere`) WebGPU adapter against `coralsmol-lfm230-v312-q4` (pinned at
`coreyt/coral-diagrams-lfm2.5-230m` revision
`6cc35330636080a8e0556f44a57bced3ca435aef`).

| Gate | Status | Key measured evidence |
| --- | --- | --- |
| **B1 — Numeric parity** | **PASS** | `252/252` checks passed against `wise-bal-v2-v4-q4-gpu-ref.json.gz` (lengths `16`, `64`, `3072`, 3 steps each); `12/12` top-1 agreement; max logit error `3.91e-5`; max cache error `3.33e-5`; `0` NaNs; `3.02 s` load. |
| **B2 — P2 acceptance (`onDeviceModelAcceptance.mjs`)** | **PASS** | Built `test/fixtures/onDeviceModel/parity-v312.json.gz` (`209` `p1-browser` diagrams with `inlineParents: true` snapshots and exact `wise-bal-v2-v4` Q4 ORT replies, `0` translation rejections) and updated `onDeviceModelAcceptance.mjs` to pass `inlineParents`. Headed Chrome WebGPU acceptance passed **`20/20` byte-identical**, `corruptNeverReady: true`, `downloadVerified: true`, `zeroModelHostRequestsOnceReady: true`, `stopCancels: true`, `secondTabInUse: true`, `noForeignRequests: true`, `adapters: ["nvidia/ampere"]`. |
| **B3 — Quality & decode speed** | **PASS** | Full Chrome WebGPU eval with production `OpeningQuoteNoSpaceProcessor`: `dev200` **`200/200` (`100.0%`, all 8 strata S1–S8 at 100%)** at `64.3 tok/s`; `p1-unquoted-lower` **`181/209` (`86.6%`, matching ORT CPU)** at `77.9 tok/s`; `v4 qualified` **`53/56` (`94.6%`)** and `v4 case-qualified` **`14/14` (`100.0%`)** at `75.8 tok/s`; persistent WebGPU load `1.14 s`. |
| **B3 — Built-bundle memory & cold latency** | **PASS (`CS-10` active)** | Built `dist/` (`vite preview`, 200 ms PSS + NVML sampling): (a) **25 consecutive short requests (quiet workstation):** first `3.57 s`, median **`2.79 s`**, p95 **`3.19 s`**, incremental peak **`841.9 MB`** simultaneous / **`903.0 MB`** upper bound, post-run `-59.3 MB`; (b) **100 consecutive back-to-back requests (contended workstation, load ~13):** GPU VRAM stayed flat (`366.0 MB` peak, `32.5 MB` post-run — zero GPU leak), while renderer PSS sawtoothed up to **`3.44 GB`** incremental (`4.05 GB` total) during rapid back-to-back worker teardown before dropping to `1.36 GB` after 2 s idle. `CS-10` remains formally active. |
| **B4 — Release smoke & failure paths** | **PASS** | `onDeviceReleaseSmoke.mjs` and `onDeviceFailurePaths.mjs` exited `0` with `0` errors: real HF download verified at `6cc35330`, `referrerOrCookieSent: false`, `0` model-host requests once ready, `0` secret leaks, live Chrome WebGPU edits applied (`unquoted`, `clarification` with restated `; arrows:` + handle click, `qualified`, `removal`), safe zero-mutation rejections on underspecified prompts, OPFS eviction recovery, second-tab lock, and unsupported-browser refusals verified. |
