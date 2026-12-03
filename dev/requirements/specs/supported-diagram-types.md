# Specification-as-AC: Supported Diagram Types

This specification serves directly as the normative Verification Acceptance
Criterion for `REQ-D1` and `REQ-E2` and supports `UN-01`, `UN-05`, and `UN-10`.
Every supported, bounded, and disabled diagram type names its authoritative
source standard or validator, supported output surfaces, and explicit
exceptions.

**Conformance rule:** Explicit strict checks certify only the versioned Coral
U1/U2 inventory listed below—never full external ISO/OMG standard conformance.

## Diagram Types Matrix

| Diagram Type | Status & Source Edition | Source Standard / Validator | Visual Surfaces (Canvas / SVG / Browser) | Plain-Text Surfaces (Document / Comment / MonoTrue) | Explicit Exceptions & Non-Claims |
| --- | --- | --- | --- | --- | --- |
| `flowchart` | Supported (0.2.8 / 0.2.9 / 0.2.14) | ISO 5807 (informative reference); Coral U1 symbol catalog + bounded U2 flowchart card | Supported (generic ELK, `ORTHOGONAL` default + contour/route checks) | Supported (`renderText` across all 5 surfaces: document ASCII, comment `utf8-box`/`ascii`, opt-in `monotrue-v1`) | Example-tested subset covers terminal, process, decision, start/end variants, data, document, predefined-process, connector, annotation, flow edges. Does not claim full ISO 5807 compliance. |
| `block` | Supported (0.2.8 / 0.2.9 / 0.2.14) | Coral-native U1 block catalog + bounded U2 block card (no external ISO validator) | Supported (`POLYLINE` default; `0.2.14` adds 10 freeform shapes & inline `[style]`) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Functional blocks and signal connections only. No electrical/circuit simulation or SysML BDD compliance. |
| `bpmn` | Supported — bounded subset (0.2.8 / 0.2.9) | ISO/IEC 19510 (BPMN 2.0, informative reference); Coral U1 BPMN catalog + bounded U2 BPMN card | Supported (`ORTHOGONAL` default) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Plain `->` between eligible BPMN nodes maps to Sequence Flow. Pools and lanes draw visually, but participant/process/lane membership is unverified. Cross-process connections, Message Flow, choreography, and full ISO/IEC 19510 validation are excluded. |
| `architecture` | Supported (0.2.8 / 0.2.9 / 0.2.14) | Coral-native U1 architecture catalog + bounded U2 architecture card (no external ISO validator) | Supported (`POLYLINE` default; `0.2.14` adds structured nodes/boundaries + `technology`/`description`) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Covers actor, person, system, externalSystem, service, container, component, database, queue, API glyph, boundaries, sync/data edges. Outside-captioned `actor` governed by `REQ-B1` and `DRQ-10`. No external architecture-framework semantics or vendor-specific cloud icon sets (AWS/GCP/Azure). |
| `infrastructure` | Supported (0.2.14) | Coral-native U1 infrastructure catalog + bounded U2 infrastructure card (no external ISO validator) | Supported (built-in Apache-2.0 geometric glyphs, `[provider]` tag, `My Icons` compatible) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`; `[provider]` tags, labelled boxes for `@symbol`) | Covers cloud boundaries/subnets, compute, k8s, storage, queue, network, IAM, and monitoring primitives. Proprietary vendor-specific cloud icon sets (AWS/GCP/Azure brand packs) are excluded. |
| `erd` | Supported — Crow's Foot (0.2.14); Chen retired (`0.2.8` disabled) | Coral-native U1 Crow's Foot catalog (`entity`, `weakEntity`, `table`, `view`, `note`, PK/FK/UK/nullability) + `0.2.14` structural checks | Supported in `0.2.14` (Crow's Foot entities & cardinality connectors); Chen ERD disabled in `0.2.8` and retired in `0.2.14` (`coral.erd.chen.retired`) | Supported in `0.2.14` (`renderText` across all 5 surfaces: multi-compartment column boxes & Crow's Foot connectors); Chen ERD refused | Authored Chen source remains saveable while failing visual/semantic admission. Does not claim complete logical or physical data-modeling coverage. |
| `aiml` | Supported (0.2.8 / 0.2.9 / 0.2.14) | Coral-native U1 AI/ML catalog + bounded U2 AI/ML card (no external ISO validator) | Supported (`ORTHOGONAL` default) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Covers model, LLM, dataset, vector store, embedding, training, inference, agent, retrieval, memory, tool, guardrail, evaluator, and `data-flow`/`tool-use` edges. Outside-captioned glyphs (`actor`, `brain`, `neural-net`) governed by `REQ-B1` and `DRQ-10`. No model execution/inspection. |
| `data-engineering` | Supported (0.2.8 / 0.2.9 / 0.2.14) | Coral-native U1 data-engineering catalog + bounded U2 card (no external ISO validator) | Supported (`ORTHOGONAL` default) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Covers source, transform, stream, pipeline, quality, warehouse, lake, orchestration, sink, monitoring, and `stream-flow` edges. Outside-captioned `funnel` governed by `REQ-B1` and `DRQ-10`. No live pipeline execution or platform connectors. |
| `code` | Supported (0.2.8 / 0.2.9 / 0.2.14) | Coral-native U1 code catalog + bounded U2 card (no external ISO validator) | Supported (`ORTHOGONAL` default) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Covers module, class, function, variable, type, namespace, external dependency, comment, containment. No repository indexing or static source-code analysis (`REQ-H1`). |
| `sketch` | Supported (0.2.8 / 0.2.9 / 0.2.14) | Coral-native U1 sketch catalog + bounded U2 card (no external ISO validator) | Supported (`SPLINES` default) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Loose planning diagrams (step, box, decision, circle, cloud, label, group). No UI wireframes or freehand vector drawing. |
| `uml-class` | Supported — tested core (0.2.8 / 0.2.9 / 0.2.14) | ISO/IEC 19505-2 (UML 2.5.1, informative reference); Coral U1 UML-class catalog + bounded U2 card | Supported (`ORTHOGONAL` default) | Supported (`renderText` across all 5 surfaces: document, comment, opt-in `monotrue-v1`) | Covers structured classes, interfaces, enums, ordered members, and finite relationship set via Coral source and Mermaid transpilation/import. Excludes packages, templates, association classes, arbitrary stereotypes, XMI/UML export, AI UML generation, and full ISO/IEC 19505 conformance. |
| `uml-sequence` | Supported — bounded core (0.2.8 / 0.2.9 / 0.2.14) | ISO/IEC 19505-2 (UML 2.5.1, informative reference); Coral U1 sequence catalog + specialized sequence integrity validator | Supported (deterministic specialized sequence layout; capability-gated visual editing) | Supported (`renderText` across all 5 surfaces: repeats participant headers & re-opens fragments across pages) | Covers ordered participants, messages, recursive fragments, scoped activations, notes, participant groups, and Mermaid transpilation. Targets unable to preserve meaning refuse explicitly with findings while keeping source saveable. Full visual editing of recursive fragments and complete Mermaid sequence parity are not claimed. |
| `uml-state` | Supported (`0.2.17` visual & hierarchical); partial (`0.2.8` character-only) | ISO/IEC 19505-2 (UML 2.5.1, informative reference); `0.2.17` `uml-state@1.1.0` catalog + bounded U2 state ruleset (`0.2.8` partial card) | Supported in edition `0.2.17` (canvas, SVG, browser across `lowfi`, `hifi`, `anemone`); `0.2.8`/`0.2.14` refuse visual rendering explicitly | Supported across all 5 surfaces via `renderText` (`0.2.17` & `0.2.8`; legacy `0.2.8` flat character preview deprecated) | Edition `0.2.17` supports `state`, nested `composite`/`group`, `initial`, `final`, `choice`, `fork`, `join`, `note`, and `transition`/`annotation` edges. Authored `0.2.8` source stays saveable. Orthogonal regions and full ISO/IEC 19505 statechart conformance are excluded. |

## Cross-Cutting Type Rules (Normative AC)

1. **No silent symbol substitution:** Changing a document's diagram type keeps
   explicitly authored symbol choices and emits an unavailable-symbol finding
   rather than replacing symbols silently.
2. **Catalog membership is not a support claim:** Only subsets backed by
   versioned examples, U1/U2 tests, and surface checks carry support claims.
3. **Document-local user symbols (`0.2.9+` editions):** Permitted across enabled
   visual profiles under `REQ-D2`. On `renderText` plain-text surfaces across all
   13 notations, `@symbol` SVG artwork renders as labelled boxes with a
   non-fatal `text.artwork.ignored` notice (opt-in `--strict` refuses). Legacy
   `0.2.8` character-preview APIs (`renderInstalledCharacterPreview028`) remain
   hard-deprecated until `0.3.0`.
4. **Explicitly unsupported families:** External architecture frameworks,
   vendor-specific cloud iconography, UI wireframes, and complete external
   ISO/OMG standard validation are outside current scope and must remain
   explicitly disclaimed in public docs.
