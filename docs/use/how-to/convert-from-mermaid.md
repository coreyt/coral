# How to convert from Mermaid

Open a supported Mermaid file or launch Mermaid paste mode to create editable
Coral source. The shared transpiler accepts messages, notes, recursive
fragments, and verified activations. Conversion diagnostics describe unsupported
or lossy constructs.

1. Save this text as `request.mmd` on your computer:

   ```mermaid
   sequenceDiagram
     participant Client
     participant API
     Client->>API: Request
     API-->>Client: Response
   ```

2. Choose **Open local file** in Welcome, or use the header's file-open control,
   and select `request.mmd`. Confirm replacement only if you want to replace
   the current document. The accepted sequence opens as editable Coral source.
3. Inspect the conversion notice and diagram. Save the new document; save and
   reopen preserve the resulting Coral source. Keep the original Mermaid file
   if you need its original formatting.

To paste Mermaid directly without saving a local `.mmd` file first, open the
editor with `?entry=mermaid-paste` (or add `&sample=flowchart`,
`&sample=sequence`, `&sample=erd`, or `&sample=state`). When no unsaved recovery
draft exists, Coral expands the source pane directly in Mermaid mode with the
**Mermaid | Coral** toggle active and no network or model calls. Paste or edit
your Mermaid text, then choose **Convert to Editable Coral**. From the terminal,
run `coral from-mermaid flow.mmd -o flow.svg` to convert directly to Coral,
Anemone SVG, HTML, TXT/ASCII, or a PR comment and print a `#coral=v1.` shareable
editor deep link on stderr.

Flowchart, Sequence, Class, ER, and State diagrams use the deterministic
Mermaid-to-Coral transpiler. For a Mermaid draft, choose **Convert to Editable
Coral**. Review every categorized conversion note (`semantic`, `layout`, and
`cosmetic`, including `info`-severity styling or syntax normalizations) before
accepting a lossy conversion. An accepted conversion is one Undo step.

Lossless sequence files open directly as verified Coral source. Other Mermaid
files, Mermaid paste sessions, and lossy or refused sequences retain their
original Mermaid text for review. Before conversion, **Save** preserves that
original text in a `.coral.json` workspace; after conversion to source-owned
Coral, **Save** (`Ctrl/Command+S`) writes the new portable `.coral` file (while
**More actions** > **Save Workspace (.coral.json)** keeps workspace settings).
Saved Coral documents keep their source ownership when using the format
selector.

## Result

Accepted source becomes editable Coral. Categorized diagnostics identify
semantic, layout, and cosmetic differences, including `info` normalizations,
instead of presenting silent drops as lossless. Keep the original Mermaid file
when its formatting or unsupported details matter to your workflow.

## Related

- [Conversion support](../reference/conversion-support.md)
- [Understanding conversion loss](../explain/conversion-loss.md)
- [Coral DSL](../reference/coral-dsl.md)
