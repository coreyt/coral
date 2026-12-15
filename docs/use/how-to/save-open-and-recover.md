# How to save, open, and recover

Keep portable Coral source files or full workspace snapshots, and understand
which state wins when work is replaced.

1. Select **Save** or press `Ctrl/Command+S`. For source-owned Coral diagrams,
   Coral writes the raw `.coral` source file (reusing the chosen File System
   Access file handle where supported, with a `.coral` download fallback).
   Foreign-format or GraphIR interchange documents continue saving
   `.coral.json` so imported source and graph state stay intact.
2. Open **More actions** for additional save and CLI actions:
   - **Save As (.coral)** writes a separate raw `.coral` source file when
     editable Coral DSL source is active.
   - **Save Workspace (.coral.json)** writes a full versioned `.coral.json`
     document including viewer settings and workspace state.
   - **Copy CLI Render Command** copies the matching `coral render` invocation
     using the active style, theme, and layout direction.
3. Select **Load** and choose a `.coral` or `.coral.json` file. If current work
   is unsaved, confirm replacement; cancel or a failed load leaves the current
   work intact.
4. After an interrupted session, select **Recover previous work** from Welcome.
   Recovery takes precedence over starting a new blank document.
5. Save the recovered document. Saving writes your durable `.coral` or
   `.coral.json` copy outside browser recovery storage.

Viewer theme and rendering style preferences live in `.coral.json` workspace
settings rather than raw `.coral` files.

Save keeps authored Coral text exactly, including malformed text and notation
findings. Export checks the current meaning separately and may refuse it.

::: warning
Clearing site data removes Coral recovery data, settings, and any explicitly
persisted credential or transcript.
:::

## Result

The intended document is active and has a durable saved copy when requested.

## Related

- [File and export formats](../reference/file-and-export-formats.md)
- [Understanding privacy and storage](../explain/privacy-and-storage.md)
- [Troubleshooting](../reference/troubleshooting.md)
