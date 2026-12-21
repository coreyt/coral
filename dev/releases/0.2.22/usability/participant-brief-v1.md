# Participant Brief — V1: First Session and Mermaid Migration

- **Traces to:** `UN-01`, `UN-06` (`VAC-01.1`, `VAC-01.2`, `VAC-01.3`,
  `VAC-01.4`, `VAC-06.1`)
- **Estimated time:** `15–20` minutes
- **Allowed resources:** Only the public Coral page, the hosted Coral editor,
  and in-app Help / public documentation. Do not ask the facilitator for hints.

## Setup provided by facilitator

- Public Coral starting URL (and optional deep link to test if assigned).
- A clean desktop Chrome browser profile.
- Local fixture file
  [fixtures/v1-grouped-mermaid.mmd](fixtures/v1-grouped-mermaid.mmd) (if you
  take the paste-Mermaid path).

## Your tasks

Work through these steps naturally and think aloud as you go. If something is
unclear or does not work as expected, describe what you expected before trying
another action.

1. **Start from the public page and inspect capabilities:**
   - Open the public Coral page in the clean Chrome profile and enter the
     editor.
   - Using only the UI, Help, and public docs, note your answers to four quick
     questions:
     - Does the Coral web editor work offline?
     - Where are your diagram documents stored?
     - Which diagram notations are unsupported or disabled?
     - Which browsers carry official support claims?
2. **Choose one starting path (your facilitator will indicate Path A or Path B,
   or you may run Path B directly):**
   - **Path A (Create from scratch / example):** Open a bundled architecture
     example (or follow the facilitator's shared `?example=...&catalog=1.0.0`
     link), modify at least two nodes and one connection, and export an SVG.
   - **Path B (Paste a grouped Mermaid diagram):** Open
     [fixtures/v1-grouped-mermaid.mmd](fixtures/v1-grouped-mermaid.mmd), copy
     its contents, and bring it into Coral (via the Mermaid paste/convert flow
     or local file open). Before committing conversion to editable Coral,
     inspect the conversion review and loss disclosures.
3. **Edit on the canvas and save `.coral`:**
   - Pin two nodes at deliberate positions on the canvas.
   - Add one new connection between existing or new nodes.
   - Run **Reflow** on the diagram.
   - Save the diagram to disk as a `.coral` file and export an SVG.
4. **Reopen check:**
   - Open your saved `.coral` file in a fresh editor tab or clean reload and
     verify that your edits and pinned positions came back intact.

## Post-task comprehension questions

Answer both questions in your own words without looking at facilitator notes:

1. **Authoritative file:** Between the original input (or workspace JSON /
   exported SVG) and the saved `.coral` file, which file is authoritative for
   future edits and version control, and why?
2. **Import disclosure:** What, if anything, changed or was omitted when the
   diagram was imported or converted (for example: meaning, layout, or styling),
   and how could you tell?

## Artifacts to hand back to the facilitator

- Your saved `.coral` file.
- Your exported `.svg` file.
- Your brief spoken or written answers to the four capability questions and
  two post-task comprehension questions.
