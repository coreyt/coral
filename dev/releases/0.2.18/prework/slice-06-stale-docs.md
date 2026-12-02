# Coral 0.2.18 Prework — Slice 6: Stale Documentation Evidence Audit

Status: **Analysis-only** — `dev/0.2.18` (`/mnt/data/worktrees/dev-0.2.18`),
branched from released **Coral `0.2.17`** (`origin/main` `f9e918ee`, tag
`v0.2.17` / `795b1d36`). Per [plan.md](../plan.md), this slice records durable
evidence and concrete proposals without editing any other repository file.

## 1. Evidence Baseline (`0.2.17` Shipped Truth)

Per [0.2.17 closure.md](../../0.2.17/closure.md) and
[0.2.17 verification-summary.md](../../0.2.17/verification-summary.md), the
published `0.2.17` baseline includes:

- All six npm packages published at `0.2.17` (`@graph-ir/core@0.2.4`,
  `libavoided-js@0.1.3`), Language Specification `1.3.0`, and four saved-source
  editions (`0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`).
- All 13 visual/text diagram notations (`0.2.8` baseline ten, `0.2.14` Crow's
  Foot ERD + `infrastructure` + expanded `architecture` + freeform `block`, and
  `0.2.17` visual hierarchical `uml-state`).
- Plain-text and ASCII renderer (`renderText`) across all 13 notations and all
  five surfaces (`@coral-viz/render`, CLI, MCP, `@coral-viz/browser`, editor).
- Deterministic five-family Mermaid transpiler (Flowchart, Sequence, Class, ER,
  State; `60/60` corpus pass) across API, CLI, MCP, and editor.
- Standalone `coral` CLI (`validate`, `render`, `convert`) on
  `@coral-viz/render`, Anemone v2 / Parrotfish presentation styles, and the
  `816 KiB` (`835,584`-byte) browser IIFE ceiling (`827,554` bytes measured).
- Owner allocation (`2026-12-01`): browser payload optimization moves to
  `0.2.22`; drag-and-drop stencil palette (Step 2), Firefox/Safari + `<800px`
  gate (`#8a`), and website fork move to `0.2.20`.

## 2. Audience Audit Findings

### 2.1 User-Facing Documentation

- **[README.md](../../../../README.md):**
  - Line 14 claims "ten built-in diagram notations" and line 15 mentions only
    "SVG/PNG export", omitting `0.2.14`/`0.2.17` notations (13 total) and
    `renderText` ASCII/text export.
  - Lines 83–84 omit the standalone `coral` CLI shipped on `@coral-viz/render`.
  - Lines 106–107 cite `Coral 0.2.17` and mention only editions `0.2.8` and
    `0.2.9`, omitting `0.2.14` and `0.2.17`.
- **[website/index.html](../../../../website/index.html):**
  - Lines 18–23 still load Inter, JetBrains Mono, Lora, and Plus Jakarta Sans
    from Google Fonts CDN instead of self-hosted WOFF2 + OFL notices.
  - Lines 67–72 and 342–345 lack links to the four Slice 20 sub-routes
    (`/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, `/examples/`).
  - Lines 81 and 336 use bare `https://coreyt.github.io/coral/` CTAs instead of
    Slice 40 deep-linked preloaded examples.
  - Line 341 stamps `Coral 0.2.17` (needs `0.2.18` in Slice 60).
- **[docs/use/reference/capabilities.md](../../../../docs/use/reference/capabilities.md):**
  - Line 3 cites `Coral 0.2.17` (bump in Slice 60).
  - Lines 15, 52, and 94–97 will need Slice 50 updates for curated Apache-2.0
    and CC0 starter packs in `My Icons` while keeping the proprietary vendor
    icon pack disclaimer intact.
  - Line 85 cites internal `"Slice 92 user journeys"` prose (clean up in
    Slice 60 via `P6-12`).
- **[docs/use/reference/notations.md](../../../../docs/use/reference/notations.md):**
  - Line 3 cites `Coral 0.2.17` (bump in Slice 60); lines 72–78 will need
    Slice 50 starter-pack alignment.
- **[docs/use/reference/conversion-support.md](../../../../docs/use/reference/conversion-support.md)**
  and **[docs/use/how-to/convert-from-mermaid.md](../../../../docs/use/how-to/convert-from-mermaid.md):**
  - Accurate for `0.2.17`, but will need Slice 40 additions for the 1-click
    "Paste Mermaid -> Convert to Coral" URL/UI entry.
- **[docs/use/how-to/start-from-an-example.md](../../../../docs/use/how-to/start-from-an-example.md):**
  - Lines 15–19 describe the `0.2.9` Welcome-modal handoff ("Choose **Open
    requested example** there"), which Slice 40 replaces with direct preloaded
    example loading and a lightweight dismissible status cue (while preserving
    unsaved recovery data).
- **[docs/use/how-to/place-and-edit-objects.md](../../../../docs/use/how-to/place-and-edit-objects.md):**
  - Line 27 ("Coral does not ship a notation palette or drag-to-create
    interaction") remains accurate throughout `0.2.18` because Step 2 stencil
    palette lives in `0.2.20`. Retain as-is in `0.2.18`.
- **[docs/use/how-to/import-icons.md](../../../../docs/use/how-to/import-icons.md):**
  - Lines 3–25 cover only manual file/bundle import; Slice 50 adds 1-click
    curated starter pack import and license/trademark attribution.
- **[docs/use/reference/interface-regions.md](../../../../docs/use/reference/interface-regions.md),**
  **[docs/use/reference/keyboard-shortcuts.md](../../../../docs/use/reference/keyboard-shortcuts.md),**
  and **[docs/use/reference/preferences.md](../../../../docs/use/reference/preferences.md):**
  - `interface-regions.md` (lines 6–28) and `preferences.md` (lines 6–17) will
    drift in Slice 30 when `BottomPanel` collapses by default (`30px` strip
    with `.coral-document-summary`), `EditorPane` becomes collapsible (`26%`),
    and `AppHeader` shrinks to `44px`.
  - `keyboard-shortcuts.md` (lines 6–31) omits `Ctrl/Command+B` (Slice 30) and
    line 27 still says "five Export commands" without plain-text export.
- **[docs/use/reference/browser-support.md](../../../../docs/use/reference/browser-support.md):**
  - Line 3 cites `Coral 0.2.17` (bump in Slice 60).

### 2.2 Developer and SDK Documentation

- **[scripts/fixtures/capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json):**
  - Lines 44–45 (`boundary-network`) still describe "LLM provider calls and
    first-load Whisper model loading require a network" and cite Whisper voice
    processing. Although `speech/whisperBackend.ts` and `llm/generate.ts`
    remain actively imported and tested internally, the drift is aligning
    `capability-matrix.json:44-45` with `docs/use/reference/capabilities.md:17`
    narrowed public claim (and `docs/use/reference/preferences.md:18`).
  - Line 160 (`platform-voice-input`) says "Composer voice is deferred to
    0.2.10" and "absent in 0.2.9".
  - Lines 141–142 (`notation-uml-sequence`) claim "flat loop/alt/opt fragments"
    and state "Nested fragments, par/critical/break ... are unsupported",
    contradicting `docs/use/reference/capabilities.md:57` and
    `docs/use/reference/notations.md:105-106`.
  - Lines 64–145 omit `notation-block`, `notation-infrastructure`, and
    `notation-uml-state` (Edition `0.2.17`) — move these 3 additions to Slice
    40 alongside `P4-17` (`catalog.json` `10 -> 13`,
    `scripts/capability-truth.test.mjs:76,130`, adding
    `` `notation-infrastructure` `` + `` `notation-uml-state` `` IDs to
    `docs/use/reference/capabilities.md`, and executable `surfaces[].evidence`
    bindings) — while `boundaries` omits `my-icons` (add with evidence bindings
    in Slice 10/50).
- **[packages/language/README.md](../../../../packages/language/README.md):**
  - Lines 7–8 cite only editions `0.2.8` and `0.2.9`; line 45 omits `0.2.17`;
    line 65 cites only `0.2.8/0.2.9`; omits `transpileMermaidToCoral`.
  - Lines 3–6, 18, and 45 cite `0.2.17` (bump in Slice 60).
- **[packages/browser/README.md](../../../../packages/browser/README.md)** and
  **[docs/embed/how-to/render-in-a-browser.md](../../../../docs/embed/how-to/render-in-a-browser.md):**
  - `packages/browser/README.md:54` and `render-in-a-browser.md:39` list only
    `lowfi` or `hifi` styles and omit `renderText` / `Coral.renderText` shipped
    in `0.2.17`.
  - Versioned `0.2.17` archive commands (`README.md:3,5,28`,
    `render-in-a-browser.md:15,18`) need Slice 60 bump.
- **[packages/tree-sitter-coral/README.md](../../../../packages/tree-sitter-coral/README.md)**
  and **[docs/embed/reference/tree-sitter.md](../../../../docs/embed/reference/tree-sitter.md):**
  - `README.md:8-9,30-31` and `tree-sitter.md:5-6,59` still describe `0.2.9`
    grammar framing and omit saved-source editions `0.2.14` and `0.2.17`.
  - Archive versions (`README.md:3,5,22,27`, `tree-sitter.md:12,36,39`) need
    Slice 60 bump.
- **[docs/embed/reference/language-api.md](../../../../docs/embed/reference/language-api.md):**
  - Line 3 says "Coral 0.2.9 source parsing"; line 8 cites only editions
    `0.2.8` and `0.2.9` and omits `transpileMermaidToCoral`.
  - Lines 16 and 19 cite `0.2.17` archive (bump in Slice 60).
- **[docs/embed/reference/render-api.md](../../../../docs/embed/reference/render-api.md):**
  - Line 82 says "The ten approved visual profiles", line 93 omits
    `Infrastructure` and `ERD (Crow's Foot)`, and line 98 describes UML State
    only as a partial character-only card without Edition `0.2.17`'s visual
    rendering and bounded U2 ruleset.
- **[docs/embed/index.md](../../../../docs/embed/index.md),**
  **[docs/embed/how-to/render-a-diagram.md](../../../../docs/embed/how-to/render-a-diagram.md),**
  **[docs/embed/how-to/embed-the-react-editor.md](../../../../docs/embed/how-to/embed-the-react-editor.md),**
  **[docs/embed/reference/mcp-server.md](../../../../docs/embed/reference/mcp-server.md),**
  **[packages/render/README.md](../../../../packages/render/README.md),**
  **[packages/mcp-server/README.md](../../../../packages/mcp-server/README.md),**
  and **[packages/viz/README.md](../../../../packages/viz/README.md):**
  - Content is aligned with `0.2.17` features; package/tarball version stamps
    (`0.2.17`) need coordinated Slice 60 bump to `0.2.18` while preserving
    independent source edition IDs (`0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`) and
    Language Spec `1.3.0`.

### 2.3 Contributor-Facing Documentation

- **[CLAUDE.md](../../../../CLAUDE.md):**
  - Line 14 states "including payload management carried from 0.2.17", which
    contradicts `PLAN.md:13-15` and `plan.md:51-56` (payload management moved
    to `0.2.22`).
  - Lines 14–15 cite `0.2.17` as the baseline until coordinated Slice 60 bump.
- **[PLAN.md](../../../../PLAN.md):**
  - Accurately reflects `0.2.18` scope and `0.2.22` payload allocation; lines
    25–28 update at Slice 60 candidate kickoff/closure.
- **[dev/README.md](../../../README.md):**
  - Line 3 states "The active release is **0.2.12**" and links
    `releases/0.2.12/plan.md` — five releases stale.
- **[dev/ROADMAP.md](../../../ROADMAP.md):**
  - `0.2.17`–`0.2.22` sections are aligned, but lines 433–438 cite external
    branch `website-early-market-strategy` paths
    (`website/early-market-strategy/...`) instead of the committed in-repo
    `dev/designs/early-market-strategy/` copies.
  - Lines 354–429 retain stale `0.2.10`–`0.2.12` planning sections (including
    `llm/s70-mermaid-coral`), and lines 536–560 retain stale post-`0.2.5`
    sections needing cleanup or archival framing.
- **[dev/docs-feature-map.json](../../../docs-feature-map.json):**
  - Tracks 24 features from `0.2.5`–`0.2.9`; omits coverage entries for
    `renderText` plain-text export, `convert-from-mermaid.md`, and
    `import-icons.md`. Line 5 (`examples` evidence `"matching catalog edition"`)
    will require updating in Slice 40 when direct preloaded links replace the
    Welcome-modal handoff.
- **[dev/designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md](../../../designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md):**
  - Lines 6 and 10 reference retired `.worktrees/` paths instead of
    `/mnt/data/worktrees/` (violating the Coral worktree location rule).
  - Line 55 specifies `Coral 0.2.17` for the colophon; file also carries
    pre-existing `lint:md` line-length debt (triaged alongside Slice 2).
- **[docs/contribute/how-to/release-and-recover.md](../../../../docs/contribute/how-to/release-and-recover.md):**
  - Line 4 cites stale `Slice 100` (now `Slice 60` in `0.2.18`), and lines
    6–7, 24, and 119 reference `0.2.17`, `release/0.2.17`, and `v0.2.17`.
- **[dev/requirements/specs/supported-diagram-types.md](../../../requirements/specs/supported-diagram-types.md):**
  - Frozen at `0.2.8`/`0.2.9`: marks `erd` disabled, `uml-state`
    character-only, omits `infrastructure`, and marks five notations as
    unsupported for character surfaces despite `0.2.17`'s all-13-notation
    `renderText` (coordinate update with Slice 3 CRUD drafts).

## 3. External Architecture-Framework Terminology Audit

Per `.agents/rules/diagram-terminology.md`, Coral architecture diagrams must be
referred to simply as **architecture** or **architecture diagrams** unless part
of an explicit external-standard comparison.

- **Public docs (`docs/`, `website/`, `README.md`), `CLAUDE.md`, `PLAN.md`:**
  **0** prose occurrences (clean; grep matched only binary PNG/base64 data and
  hex `#cbc4b6`).
- **Active internal authorities needing cleanup:**
  - [dev/DOMAIN.md](../../../DOMAIN.md) lines 99, 474, 699, and 731.
  - [dev/requirements/specs/supported-diagram-types.md](../../../requirements/specs/supported-diagram-types.md)
    lines 19 and 42.
  - [dev/designs/text-renderer-spec.md](../../../designs/text-renderer-spec.md)
    line 148.
- **Code metadata requiring cautious review:**
  - `packages/render/src/symbols/architecture.ts` lines 161, 163, 173, 181,
    183, 193, 201, 203, 212, and 214 carry external-framework descriptions and
    search tags; updating descriptions is safe, while tag removal requires
    checking downstream search/catalog tests first.
- **Explicitly exempt / historical records (do not rewrite):**
  - Immutable release records under `dev/releases/0.2.12/` through
    `dev/releases/0.2.17/`.
  - Historical design mockup archives under `dev/designs/anemone-v2/`.
  - Upstream Mermaid grammar identifiers in `dev/designs/mermaid-transpiler/`
    and competitor references in `dev/designs/early-market-strategy/` (note:
    rubric Criterion 4 in `03-website-mockup-evaluation-guide.md:96` is an
    evaluation rubric ID, not the external framework).
  - Internal component and criterion IDs (`c4-design.md`, `S49-C4`, `Q-C4-6`)
    in `dev/designs/llm-accuracy-harness.md`,
    `dev/designs/uml-state-visual-support.md`, and
    `packages/render/test/userSymbol*.ts`.
  - Deprecated design record `dev/designs/character-renderer-028-slice.md:103`
    (`Status: deprecated` at line 11).

## 4. Stale-Documentation Proposals

| ID | Target Slice | File(s) & Lines | Proposed Change | Effort | Risk | Recommended Disposition |
| --- | :---: | --- | --- | :---: | :---: | --- |
| `P6-01` | `10` | `CLAUDE.md:14` | Remove stale "including payload management carried from 0.2.17" carryover; note payload management is allocated to `0.2.22`. | XS | Low | Accept (Slice 10) |
| `P6-02` | `10` | `dev/README.md:3` | Update active release pointer from `0.2.12` (`releases/0.2.12/plan.md`) to `0.2.18` (`releases/0.2.18/plan.md`). | XS | Low | Accept (Slice 10) |
| `P6-03` | `10 / 40 / 50` | `scripts/fixtures/capability-matrix.json:44-45,64-145,160`; `scripts/capability-truth.test.mjs:76,130`; `docs/use/reference/capabilities.md` | **Slice 10 / 50:** align `boundary-network` wording with `capabilities.md:17`'s narrowed public claim (while `speech/whisperBackend.ts` and `llm/generate.ts` remain active internally), update `platform-voice-input` (remove `0.2.9`/`0.2.10` text) and `notation-uml-sequence` (recursive fragments), and add `my-icons` under `boundaries` with evidence bindings (updated in Slice 50 for starter packs). **Slice 40 (with `P4-17`):** add `notation-block`, `notation-infrastructure`, and `notation-uml-state` with executable `surfaces[].evidence` bindings alongside `catalog.json` `10 -> 13`, `scripts/capability-truth.test.mjs:76,130`, and adding `` `notation-infrastructure` `` + `` `notation-uml-state` `` IDs to `docs/use/reference/capabilities.md`. | M | Medium | Accept (split Slice 10 / 40 / 50) |
| `P6-04` | `10` | `README.md:14-15,83-84,106-107` | Update notation count to 13 across editions, mention ASCII/text export and standalone `coral` CLI, and list `0.2.14`/`0.2.17` source editions. | XS | Low | Accept (Slice 10) |
| `P6-05` | `10` | `packages/language/README.md:7-8,45,65`; `packages/browser/README.md:54`; `packages/tree-sitter-coral/README.md:8-9,30-31`; `docs/embed/reference/language-api.md:3,8`; `docs/embed/reference/render-api.md:82,93,98`; `docs/embed/reference/tree-sitter.md:5-6,59`; `docs/embed/how-to/render-in-a-browser.md:39` | Update stale `0.2.9`-era edition lists to `0.2.8`/`0.2.9`/`0.2.14`/`0.2.17`, document `transpileMermaidToCoral` and browser `renderText`/`anemone`, and update `render-api.md` conformance table for 13 profiles including `0.2.17` visual UML State. | S | Low | Accept (Slice 10) |
| `P6-06` | `10` | `dev/DOMAIN.md:99,474,699,731`; `dev/requirements/specs/supported-diagram-types.md:19,42`; `dev/designs/text-renderer-spec.md:148`; (review `packages/render/src/symbols/architecture.ts:161-214`) | Remove external architecture-framework label from active internal authorities, reconcile `supported-diagram-types.md` with `0.2.14`/`0.2.17` (coordinated with Slice 3), and review symbol metadata descriptions/tags safely. | S | Medium | Accept (Slice 10) |
| `P6-07` | `10` | `dev/designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md:6,10,55`; `dev/ROADMAP.md:354-429,433-438,536-560` | Replace retired `.worktrees/` paths with `/mnt/data/worktrees/`, note `0.2.18` colophon target, point `dev/ROADMAP.md:433-438` to in-repo `dev/designs/early-market-strategy/` files, and reconcile/archive stale `0.2.10`–`0.2.12` (`:354-429`, incl. `llm/s70-mermaid-coral`) and post-`0.2.5` (`:536-560`) sections. | S | Low | Accept (Slice 10) |
| `P6-08` | `20` | `website/index.html:18-23,67-72,342-345`; `website/README.md:1-36` | Replace Google Fonts CDN links with self-hosted WOFF2 + OFL notices, wire nav and colophon links to the 4 Slice 20 sub-routes, and align `website/README.md` with MPA routes and lockfile/Playwright commands. | S | Low | Accept (Slice 20) |
| `P6-09` | `30` | `docs/use/reference/interface-regions.md:6-28`; `docs/use/reference/keyboard-shortcuts.md:6-31`; `docs/use/reference/preferences.md:6-17` | Document default-collapsed `BottomPanel` (`30px` strip + `.coral-document-summary`), collapsible `26%` `EditorPane` (`Ctrl/Command+B`), `44px` header, `<= 100%` initial `fitView`, and current export command count. | S | Low | Accept (Slice 30) |
| `P6-10` | `40` | `docs/use/how-to/start-from-an-example.md:15-19`; `docs/use/how-to/convert-from-mermaid.md:24-27`; `docs/use/reference/conversion-support.md:11,18-23`; `website/index.html:81,336`; `dev/docs-feature-map.json:5,28` | Update example handoff docs and website CTAs for `#3` direct preloaded deep links, lightweight dismissible cue, and 1-click Mermaid-paste entry; update `docs-feature-map.json` `examples` evidence and add coverage entries for Mermaid conversion, text export, and icon import. | S | Low | Accept (Slice 40) |
| `P6-11` | `50` | `docs/use/how-to/import-icons.md:3-25`; `docs/use/reference/capabilities.md:15,52,94-97`; `docs/use/reference/notations.md:72-78` | Document `#7` curated Apache-2.0/CC0 starter icon packs in `My Icons` (1-click import, attribution, save/reopen) while keeping proprietary vendor icon pack disclaimers explicit. Leave `place-and-edit-objects.md:27` unchanged until `0.2.20` Step 2. | S | Low | Accept (Slice 50) |
| `P6-12` | `60` | `.github/ISSUE_TEMPLATE/bug_report.yml:25`; `website/index.html:341`; `website/package.json:18`; `README.md:106`; `CLAUDE.md:14`; `PLAN.md:25`; `docs/use/reference/capabilities.md:3,85`; `docs/use/reference/{notations,browser-support}.md:3`; `docs/contribute/how-to/release-and-recover.md:4,6-7,24,119`; `docs/embed/index.md:4,53,77,84-99`; `docs/embed/how-to/{embed-the-react-editor,render-a-diagram,render-in-a-browser}.md`; `docs/embed/reference/{language-api,mcp-server,tree-sitter}.md`; `packages/*/README.md` | Execute coordinated `0.2.17` -> `0.2.18` version bump (incl. `.github/ISSUE_TEMPLATE/bug_report.yml:25` `placeholder: "e.g. 0.2.17"`, `Slice 100` -> `Slice 60` in `release-and-recover.md`, and removing `"Slice 92 user journeys"` at `docs/use/reference/capabilities.md:85`) at release candidate kickoff; `CLAUDE.md:14` here is ONLY the `0.2.17 -> 0.2.18` baseline bump (since `P6-01` removes payload carryover in Slice 10). Preserve immutable source editions (`0.2.8`/`0.2.9`/`0.2.14`/`0.2.17`) and Language Spec `1.3.0`. | M | Medium | Accept (Slice 60) |
