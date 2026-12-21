# Importers Chore Run Playbook

Use this playbook for both **manual passes** (hybrid Phase 1) and **scheduled
`/automation` runs** (hybrid Phase 2) in `/mnt/data/worktrees/chore-importers`.

## 1. Per-Run Protocol

1. **Preflight and branch guard:**
   - Work exclusively in `/mnt/data/worktrees/chore-importers`.
   - Confirm `git branch --show-current` prints `chore/importers` and
     `git status` is clean.
   - Run `npm run check:toolchain` (`Node 26.8.2`, `npm 12.0.2`).
   - Check upstream drift: run `git log --oneline HEAD..dev/0.2.21` (or the
     current active `dev/0.2.x` branch).
   - If `dev/0.2.21` has landed `@graph-ir/core@0.2.5`, Slice 40, or Slice 70,
     note that a rebase is due before touching Lane B items. Do **not** rebase
     automatically inside an unattended scheduled run if conflicts appear — stop
     and report instead.
2. **Pick one unblocked item:**
   - Read [README.md](README.md) and select the highest-priority `queued` item
     in **Lane A** (or **Lane B** only after the required `dev/0.2.21` +
     `@graph-ir/core@0.2.5` rebase has completed and passed `npm run api-compat`).
   - Scope each run to **one** item ID (`IMP-xx`) so the resulting commit is
     small, clean, and independently cherry-pickable.
3. **TDD RED -> minimal GREEN:**
   - Add failing unit tests and realistic external-format fixtures first
     (including malformed/unsupported inputs that must emit positioned loss
     diagnostics rather than throwing or silently dropping content).
   - Verify semantic correctness in Coral (using the gitignored corpus in
     `data/importer-harvest/` as ground truth) rather than pixel-for-pixel
     visual parity with native renderers; for Mermaid, target open-source
     `mermaid.js` syntax only (never Mermaid Chart / `mermaid.ai` proprietary
     extensions).
   - Implement the minimal additive change in `packages/language/src/formats/*`
     (and, if explicitly scoped, `packages/language/src/transpile/*`) strictly
     **clean-room**: never inspect, copy, translate, or adapt parser, lexer,
     grammar, macro, or renderer source code from Mermaid.js, PlantUML,
     Graphviz, Structurizr, C4-PlantUML, or any other external project.
   - Respect all guardrails in [README.md](README.md): clean-room
     implementation, zero Coral notation changes, zero
     `packages/render/src/symbols/*` edits, zero unilateral `@graph-ir/core`
     bumps, and honest loss diagnostics.
4. **Update tracking docs:**
   - Update [SPECS.md](../../../packages/language/src/formats/SPECS.md) with
     the newly supported constructs and date.
   - Update [README.md](README.md): set the item status to `ready-for-release`
     (or `blocked-on-language-spec` if a Coral grammar gap blocked completion)
     and append a row to the Cherry-Pick Ready Log after measuring the bundle.
5. **Run verification gates:**

   ```bash
   cd /mnt/data/worktrees/chore-importers
   npm run build:public
   npm run test:run -w @coral-viz/language
   npm run test:run -w @coral-viz/render -- test/mermaidTranspileVerify.test.ts test/graphIrImport029.test.ts test/catalogDigest028.test.ts
   npm run test:run -w @coral-viz/viz -- test/converter.test.ts
   npm run test:run -w @coral-viz/mcp-server -- test/convert.test.ts
   npm run test:run -w @coral-viz/browser -- test/bundle.test.ts
   npm run api-compat
   npm run lint:md
   node scripts/check-markdown-links.mjs
   ```

   - If any check fails, fix the issue before committing. If `bundle.test.ts`
     shows unexpected browser IIFE growth, verify that non-Mermaid importers are
     not pulled into `@coral-viz/browser` entrypoints.
6. **Commit atomically on `chore/importers`:**
   - Stage only the files for the single item and commit with:
     `chore(importers): <IMP-xx> <concise summary>`
   - Never commit to `main`, `dev/0.2.21`, or `release/0.2.x`, and never push
     or publish.
7. **Emit a concise run report:**
   - State the item ID, commit SHA, test counts, browser IIFE gzip-9 size and
     delta, whether the commit is cherry-pick ready for `dev/0.2.x`, and any
     newly discovered `blocked-on-language-spec` or `graph-ir` items.

## 2. Rebase Checklist (When `dev/0.2.21` Lands `@graph-ir/core@0.2.5` or Slices 40/70)

Run this manually in `/mnt/data/worktrees/chore-importers` whenever `dev/0.2.21`
(or a subsequent `dev/0.2.x` branch) advances past a coordination boundary:

```bash
cd /mnt/data/worktrees/chore-importers
git status
git rebase dev/0.2.21
npm ci --prefer-offline
npm run build:public
npm run api-compat
npm run check:graphir-adoption
npm run test:run -w @coral-viz/language
npm run test:run -w @coral-viz/browser -- test/bundle.test.ts
```

After a clean rebase past `@graph-ir/core@0.2.5` + Slice 40 (and Slice 70),
promote the newly unblocked **Lane B** rows in [README.md](README.md) from
`blocked-on-0221-rebase` to `queued`.

## 3. Scheduled `/automation` Prompt Template (Hybrid Phase 2)

After 1–2 manual runs confirm the workflow, paste this prompt into Antigravity
`/automation` (for example, nightly or Mon/Wed/Fri):

```markdown
Run one scoped iteration of Coral's ongoing importers chore in
`/mnt/data/worktrees/chore-importers` on branch `chore/importers`.

Follow `/mnt/data/worktrees/chore-importers/dev/chores/importers/PLAYBOOK.md`
and `/mnt/data/worktrees/chore-importers/dev/chores/importers/README.md`
strictly:

1. Verify `git branch --show-current` is `chore/importers`, the worktree is
   clean, and `npm run check:toolchain` passes. Never switch branches, never
   touch `main` or `dev/0.2.21`, and never push.
2. Check `git log --oneline HEAD..dev/0.2.21` and note any new upstream
   `@graph-ir/core@0.2.5` or Slice 40/70 commits, but do not rebase
   automatically.
3. Select the top `queued` item from `dev/chores/importers/README.md` (Lane A
   only until a manual rebase unlocks Lane B).
4. Implement that single item strictly **clean-room** with TDD (failing tests +
   realistic black-box fixtures first, then minimal additive code written only
   from public format syntax docs and black-box inputs/renders — never read,
   copy, or adapt source code from Mermaid.js, PlantUML, Graphviz, Structurizr,
   C4-PlantUML, or any other external project). Keep frozen symbol catalogs,
   Coral source notation, and `@graph-ir/core` versions untouched, and evaluate
   for semantic correctness in Coral rather than pixel-identical rendering.
5. Update `packages/language/src/formats/SPECS.md` and
   `dev/chores/importers/README.md`.
6. Run the full verification command block in `PLAYBOOK.md` (including
   `npm run api-compat`, browser `bundle.test.ts`, `npm run lint:md`, and
   `node scripts/check-markdown-links.mjs`).
7. Commit one atomic commit on `chore/importers` with message
   `chore(importers): <IMP-xx> <summary>` and report commit SHA, tests run,
   browser IIFE gzip-9 delta, and cherry-pick readiness.
```
