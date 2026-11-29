# Coral 0.2.18 release plan

## Scope

The next planning target is **Coral 0.2.18**, building directly on released
**`0.2.17`** (`origin/main` `f9e918ee`). Because `0.2.17` already shipped `#1`
(60/60 Mermaid-to-Coral transpiler), `#2` (`coral` CLI / verified MCP /
reconciled docs), Edition `0.2.17` visual UML State, Anemone v2 / Parrotfish
Classic, and the all-13-notation Plain-Text & ASCII Renderer (`renderText`),
`0.2.18` clears immediate runway to **start building the production website
in-repo (ready to fork cleanly to its own repository)** while upgrading the
editor's first-impression layout and example activation ahead of `0.2.20`'s
stencil palette and `Show HN` launch.

### 1. Website V1 Bootstrap (In-Repo, Fork-Ready Boundary)

- Stand up the production static website scaffold based on the approved
  Mockup 1 ("The Pinned-Reflow Workbench") direction, refreshed for shipped
  `0.2.17` capabilities (Anemone v2 / Parrotfish styling, 60/60 Mermaid
  transpiler across 5 families, `96.91/100` routing benchmark, and
  all-13-notation code-comment/paginated ASCII output).
- Structure the website directory with a clean, self-contained package/build
  boundary (consuming published `@coral-viz/*` packages and exported catalog
  assets rather than private `dev/` paths) so it can fork cleanly into its own
  repository without untangling monorepo internals.
- Build the core root landing page (`/`) and high-signal sub-routes
  (`/embed/mcp/`, `/learn/spatial-intent/`, `/compare/`, `/examples/`).

### 2. Editor Pane, Chrome & Default Zoom Overhaul (Step 1)

- Pull Step 1 of
  [editor-stencil-palette-and-layout.md](../../designs/editor-stencil-palette-and-layout.md)
  into `0.2.18` so first-session visitors immediately experience a clean,
  uncluttered canvas:
  - Collapse `BottomPanel` by default (`30px` tab strip with live
    error/warning badge).
  - Make `EditorPane` collapsible at `26%` default width (`Ctrl/Cmd+B`).
  - Merge `.coral-document-summary` into the bottom strip and trim `AppHeader`
    to `44px`.
  - Recalibrate initial `fitView` to `padding: 0.08`, `maxZoom: 1.0`, and
    `controlSafeFitPadding` (blank documents open at `100%` zoom).

### 3. Deep-Linked Preloaded Examples (`#3`) & Curated `My Icons` Packs (`#7`)

- **Deep-linked examples (`#3`):** Shared example URLs open the intended
  pre-pinned flagship diagram directly (including a 1-click **"Paste Mermaid
  → Convert to Coral"** entry). Avoid building a throwaway "no shape toolbar"
  modal—use a lightweight dismissible status cue until `0.2.20` adds the
  drag-and-drop stencil dock.
- **Curated starter icon packs (`#7`):** Licensed Apache-2.0/CC0 starter packs
  (CNCF/K8s, generic cloud, platform primitives—wrapping `0.2.14`'s
  `convert-cloud-icons.mjs`) import into `My Icons` in one action, survive
  save/reopen, and plug directly into `0.2.20`'s stencil palette.

## Re-Allocated Carryover

- **Browser payload measurement and code-splitting (`816 KiB` IIFE baseline)**
  moves from `0.2.18` to **`0.2.22`** alongside `#5` (GitHub Action and
  VitePress/Astro docs plugins), pairing bundle attribution and splitting
  directly with the docs-embedder cohort that feels embed payload size.

## Planning and verification

Package version `0.2.17` identifies the published baseline. Implementation of
`0.2.18` needs a coordinated version update and its own candidate
configuration. Preserve published release evidence and frozen source catalogs
(`0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`). New code follows the repository build,
test, documentation, compatibility, and exact-SHA release gates.
