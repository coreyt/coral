# Understanding conversion loss

Conversion preserves the structure both formats can represent and reports what
the target format cannot encode.

## Formats have different vocabularies

Coral carries GraphIR metadata, nested objects, settings, exact geometry,
constraints, routes, and typed properties. Mermaid, DOT, and PlantUML each have
different diagram families and styling or layout concepts.

## Loss is directional

Mermaid imports retain their source until an explicit conversion succeeds.
The deterministic transpiler covers Flowchart, Sequence, Class, ER and State
and classifies every diagnostic in a categorized loss summary. The editor
presents every conversion note—including `info` omissions—for
review before replacing the source, rather than calling an `info`-normalized
output zero loss. Verified lossless sequence files open directly as Coral
without losing information.

## Loss categories and info omissions

Each Mermaid conversion diagnostic carries a `lossCategory` so authors and tools
can tell meaning changes apart from visual adjustments:

- **Semantic (`semantic`)**: dropped, clamped, or re-typed objects,
  relationships, fragments, cardinalities, or roles that change diagram meaning.
- **Layout (`layout`)**: dropped or altered placement hints such as nested
  subgraph direction overrides (`mermaid.flowchart.subgraph-direction.dropped`).
- **Cosmetic (`cosmetic`)**: dropped or normalized visual styling, classes,
  inline CSS properties (`info` diagnostics), comments, or syntax sugar.

`lossSummary.lossy` remains `true` whenever `errorCount > 0 || warningCount > 0`,
while `semanticCount`, `layoutCount`, and `cosmeticCount` count every emitted
diagnostic including `info` notes across the editor banner, Diagnostics drawer,
CLI `stderr`, and MCP tool results.

Keep the original file when you need its formatting, comments, unsupported
style directives or metadata. Rendering a supported preview and writing Coral
source have separate verification steps.

## Changing a saved-source notation

When you change a saved Coral diagram's type, its
explicit types and symbols remain authored.
Coral edits the header and checks the body against the new profile. Inferred
appearance can change; an unavailable explicit symbol receives a finding rather
than being silently replaced. Save retains the authored source even when the
new profile cannot render it. Use **Undo** to restore the earlier header.

Graph interchange conversion and foreign-format export have separate loss
rules. Keep the original source when a conversion reports fields that the target
cannot represent; a display fallback is not a new source master.

## Related

- [Conversion support](../reference/conversion-support.md)
- [How to convert from Mermaid](../how-to/convert-from-mermaid.md)
- [How to save, open, and recover](../how-to/save-open-and-recover.md)
