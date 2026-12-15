# Keyboard shortcuts

Editor chords and palette commands; browser and operating-system shortcuts are
excluded.

| Chord | Action | Scope |
| --- | --- | --- |
| `Ctrl/Command+K` | Command palette | Application |
| `Ctrl/Command+B` | Toggle Source Pane | Application |
| `Ctrl/Command+Alt+N` | Create Node | Document |
| `Ctrl/Command+Alt+E` | Create Edge | Document |
| `Ctrl/Command+S` | Save (`.coral` for source-owned Coral; `.coral.json` otherwise) | Document |
| `Ctrl/Command+Z` | Undo | Active editing scope |
| `Ctrl/Command+Shift+Z` | Redo | Active editing scope |
| `Ctrl+Y` | Redo (Windows convention) | Active editing scope |
| `Ctrl/Command+Shift+L` | Reflow layout | Diagram |
| `Ctrl/Command+,` | Preferences | Application |
| `Escape`, then `Tab` | Leave source forward | DSL editor |
| `Escape`, then `Shift+Tab` | Leave source backward | DSL editor |

AltGr character entry, input-method composition, open dialogs, and native text
fields do not trigger application shortcuts such as `Ctrl/Command+B`. Native
text fields retain their own undo and redo.

| Palette command | Category |
| --- | --- |
| Create Node, Create Edge | Edit |
| Reflow Layout, Undo, Redo | Layout |
| Save, Save As (.coral), Save Workspace (.coral.json), Copy CLI Render Command, and five Export commands | File |
| Switch to Mermaid, Switch to Coral DSL | Editor |
| Five Notation commands | View |
| Toggle Source Pane, Toggle Stencil Palette, Show or Hide Inspector, My Icons, Preferences | View |
| Welcome and Examples, Help, About Coral | Help |

Focused symbols in **Stencil Palette** insert unpinned `@ (x, y)` on `Enter`
or `Space`, and mark the object `pinned` when `Shift` is held (`Shift+Enter`).

## Related

- [How to use Coral with the keyboard](../how-to/use-coral-with-the-keyboard.md)
- [Interface regions](interface-regions.md)
- [Understanding accessibility status](../explain/accessibility-status.md)
