# Interface regions

Names used by Coral instructions; individual object fields are covered by their
task pages.

| Name | Purpose | How to reach it |
| --- | --- | --- |
| Diagram editor | Canvas and visual selection | Main application region |
| Stencil Palette | Notation-scoped symbols and My Icons | Left dock (`>= 1280px`), **Show Stencil Palette** (`< 1280px`), or **Toggle Stencil Palette** |
| DSL editor region | Coral or Mermaid source | Upper-left source region |
| Properties panel | Selected diagram and object fields | **Show Inspector** |
| Bottom panel tabs | Diagnostics, activity, summary | Lower collapsible strip |
| Canvas controls | Zoom and fit actions | Lower-right of the canvas |
| Resize source | Changes or toggles source width | Separator beside DSL editor |
| Resize Properties | Changes Properties width | Separator beside Properties |
| Resize bottom panel | Changes lower-panel height | Horizontal separator |

The source pane opens at 26% width (`220px` minimum) and collapses via the
header **Source** toggle, `Ctrl/Command+B`, **Toggle Source Pane**, or
**Resize source**. The bottom panel opens collapsed as a compact strip with a
live **Diagnostics** severity badge and the document summary on its right edge,
and expands when a tab or diagnostic action is activated.

Properties starts closed in each session. Selecting or moving an object does
not open it; run **Command palette** > **Show Inspector** to inspect fields.

The source pane, canvas or sequence pane, Properties panel, bottom panel,
and header/dialogs form the five main editor areas. The controller coordinates
source edits, parsing, layout, history, save and stale-result rejection; panels
do not own a separate saved graph.

At narrow widths, **Save**, **Source**, and **More actions** remain in the
compact `44px` header while secondary actions move under **More actions**.
Requested panel sizes are kept when the viewport temporarily clamps their
effective size.

## Related

- [How to use Coral with the keyboard](../how-to/use-coral-with-the-keyboard.md)
- [Preferences](preferences.md)
- [Keyboard shortcuts](keyboard-shortcuts.md)
