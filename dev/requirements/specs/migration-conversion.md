# Specification-as-AC: Migration and Format Conversion

This decomposed specification defines the acceptance contract for **Persona P5
(Diagram Author Migrating to Coral)** and **Persona P3 (Automation Consumer)**
under `UN-06`, `UN-09`, `REQ-D3`, and `REQ-E3`. It explicitly separates
**Shipped Baseline** behavior from **P5 Target** capabilities so capability
truth (`REQ-H1`) stays exact at all times.

## Standing Foreign-Format Compatibility Boundary

Coral treats Mermaid and other foreign formats as an honest on-ramp into
native `.coral` authoring rather than a permanent bidirectional compatibility
layer:

> Make it easy to bring existing diagrams into Coral, communicate conversion
> limitations accurately, and continue working natively.

**Operating invariant:** An accurately disclosed unsupported feature is
acceptable in a beta. An undisclosed change of meaning is a defect.

| Invest in | Defer unless demonstrated demand justifies it |
| --- | --- |
| Reliable conversion of the five supported Mermaid families | Complete Mermaid syntax parity |
| Preservation of essential semantic meaning | Pixel-equivalent reproduction |
| Distinct, inspectable loss accounting (semantic, layout, and cosmetic/info) | Reproducing every styling directive |
| Non-destructive adoption with pre-commit review and 1-step Undo | Bidirectional Mermaid synchronization |
| Tightening semantic assertions on the 60-diagram corpus and growing from field failures | Large speculative compatibility inventories |
| Helpful alternative target selection (such as `--flowchart-target block`) | Supporting every foreign diagram family |

## Supported Source Formats and Subsets

| Source Format | Status | Supported Subset | Explicit Refusals & Known Losses |
| --- | --- | --- | --- |
| **Mermaid Flowchart** | Shipped baseline (`0.2.17` transpiler: `transpileMermaidToCoral` / `transpileAndVerifyMermaidToCoral`, `coral convert`, `coral_convert`, Chrome **Convert to Editable Coral**) | Nodes, shapes, labels, edges, edge labels, subgraphs, direction, `flowchart`/`block`/`architecture` targets, `visual-safe`/`portable` styles | Styling directives, click handlers, and unsupported shape variants emit structured conversion losses; Chrome conversion opens a pre-commit loss review with 1-step Undo. |
| **Mermaid Class** | Shipped baseline (`0.2.17` transpiler & import) | Classes, interfaces, enums, attributes/operations/visibility, namespaces/groups, finite UML relationships into `0.2.14` saved Coral source | Packages, templates, and unsupported notes/styles report structured losses; no Mermaid export. |
| **Mermaid Sequence** | Shipped baseline (`0.2.17` transpiler & bounded GraphIR importer) | Ordered participants/actors, messages, activations, notes, nested `alt`/`loop`/`opt`/`par`/`critical`/`break` fragments, `box` participant groups into `0.2.14` saved Coral source | Complete Mermaid sequence parity not claimed; unsupported constructs and degraded arrows emit typed losses (GraphIR 3 `parseMermaid` keeps its tighter subset). |
| **Mermaid ER** | Shipped baseline (`0.2.17` transpiler) | Entities, typed attributes (`PK`/`FK`/`UK`), and Crow's Foot cardinality (one, zero-or-one, one-or-many, zero-or-many) mapped into `0.2.14` Crow's Foot `erd` | Non-bare column types sanitized with warning; unmapped attributes/styles reported as typed losses. |
| **Mermaid State** | Shipped baseline (`0.2.17` transpiler) | `stateDiagram` / `stateDiagram-v2` states, initial/final `[*]`, composite nested states, choice/fork/join, descriptions, notes, self-transitions; defaults to `0.2.17` visual `uml-state` (`0.2.8` opt-in) | Orthogonal regions (`--`) and unsupported styling directives report structured losses. |
| **Graphviz / DOT** | Shipped baseline (library converter & Chrome `.dot`/`.gv` file preview) | Directed/undirected graphs, nodes, edges, subgraphs/clusters, labels, scalar attributes | Chrome opens `.dot`/`.gv` files for preview with structured loss diagnostics; editable file-to-saved-`.coral` conversion in Chrome is a **P5 Target**. Unsupported Graphviz layout/record attributes reported as loss. |
| **PlantUML** | Shipped baseline (diagnostic line importer & Chrome `.puml` file preview) | Component, deployment, and use-case diagrams (typed elements, arrows, optional labels) | Unsupported diagram kinds (such as activity and ER) refused explicitly by name; Chrome editable file-to-saved-`.coral` adoption is a **P5 Target**; unsupported notes/colors/directives reported as loss. |
| **GraphIR 1 & 2** | Shipped baseline (named migrations, `REQ-E3`) | Explicit `1 -> 2` and `2 -> 3` migration adapters via `@graph-ir/core` | Never silently cast or relabeled to GraphIR 3. |

## P5 Migration Workflow Contract

| Capability | Operating Context | Status | Normative Acceptance Criteria |
| --- | --- | --- | --- |
| **Mermaid transpilation, foreign-file preview & library conversion** | Desktop Chrome, `coral` CLI, MCP, & `@coral-viz/language` / `@coral-viz/render` | **Shipped Baseline** | Deterministically transpiles Top-5 Mermaid diagrams (Flowchart, Sequence, Class, ER, State) without LLM calls via `transpileMermaidToCoral` / `transpileAndVerifyMermaidToCoral`, `coral convert`, `coral_convert`, and Chrome **Convert to Editable Coral** (pre-commit loss review + 1-step Undo); opens `.dot`/`.gv` and `.puml` files for non-destructive preview with structured losses; refuses unsupported diagram kinds by name; and never overwrites a saved-header Coral document silently. |
| **Single-diagram interactive adoption to `.coral` (DOT / PlantUML)** | Desktop Chrome (editor) | **P5 Target (Planned)** | Non-destructively converts an opened DOT or PlantUML file into an editable saved `.coral` draft without modifying the original file, displays the exact fidelity-loss breakdown before/after adoption, and shows the similarity score when available. |
| **Batch migration CLI** | Command line (Node.js >= 24.19.0) | **P5 Target (Planned)** | Accepts one or more files or directories plus an explicit output directory. **Non-destructive:** input files are read-only and never modified in place. Mirrors relative subdirectories under the output root and prevents stem collisions (e.g., `foo.mmd` and `foo.dot` in the same directory write `foo.mmd.coral` and `foo.dot.coral`). Non-zero exit codes trigger only on hard I/O or fatal errors; per-file refusals are recorded cleanly in the report. |
| **Fidelity-loss accounting** | Chrome, CLI & MCP | **Shipped Baseline** (structured diagnostics; semantic/layout/info separation tightened in `Target 0.2.20`) | Every dropped construct, attribute, layout hint, styling directive, or unsupported diagram kind is recorded with source file, line/span (where available), construct category (`semantic`, `layout`, or `cosmetic/info`), and plain-language impact description. Zero undisclosed changes of meaning; never label an output with info or warning omissions as "0 loss." |
| **Visual and structural similarity score** | Chrome & CLI | **P5 Target (Planned)** | Reports a deterministic `0–100%` score (rounded to 1 decimal place) with two clearly separated components so layout-engine differences (e.g., Dagre vs. ELK) never mask semantic fidelity: (1) **Structural/topological similarity** (`0–100%`: normalized node, edge, group, and label isomorphism, always computed) and (2) **Rendered visual similarity** (`0–100%`: layout-normalized rendered comparison when a configured external reference renderer is available, or explicit `NOT MEASURED (no reference renderer)` otherwise). Triage bands: `>= 90%` Ready, `70–89.9%` Review, `< 70%` Manual Follow-Up. |
| **Reference-renderer sandboxing** | CLI (external renderers) | **P5 Target (Planned)** | Any invocation of external reference renderers (PlantUML, Graphviz, Mermaid CLI) MUST pass safe/sandbox flags disabling `!include` directives, local file reads, arbitrary preprocessor execution, and network fetches on untrusted diagram inputs. |
| **Side-by-side batch report** | CLI output (HTML / Markdown) | **P5 Target (Planned)** | Generates a self-contained side-by-side review report indexing every discovered diagram: original relative path, detected format, status (`Migrated`, `Migrated with losses`, `Refused`), side-by-side original vs. Coral preview (when reference render exists), structural + visual similarity scores and triage band, exact fidelity-loss breakdown, and link to generated `.coral` output. |

## Verification Matrix (for P5 Target Implementation)

When P5 interactive file adoption, batch migration, similarity scoring, and
side-by-side reporting enter an active release slice, implementation must
satisfy:

1. **Non-destructive invariant:** Input directory SHA-256 tree digest before
   batch run equals input directory SHA-256 tree digest after batch run.
2. **Collision-free deterministic outputs:** Running the same batch twice with
   the same inputs and renderer versions produces byte-identical `.coral`
   files, loss lists, and similarity scores; mixed-extension same-stem files
   (`foo.mmd`, `foo.dot`, `foo.puml`) produce distinct output paths with zero
   overwrites.
3. **Honest unavailable-renderer scoring:** Disabling or omitting an external
   reference renderer never crashes the batch, still computes structural
   similarity, and marks rendered visual similarity explicitly as
   `NOT MEASURED (no reference renderer)`.
4. **Safe external execution:** Adversarial inputs containing PlantUML
   `!include` or external URLs are blocked by mandatory safe flags with zero
   unauthorized file reads or outbound requests.
5. **Report completeness:** Every input file discovered in the batch appears
   exactly once in the side-by-side report with its status, scores, triage
   band, losses, and output link (or refusal reason).
