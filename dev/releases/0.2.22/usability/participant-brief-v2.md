# Participant Brief — V2: Headless CLI Install, Validation, and CI Exit Codes

- **Traces to:** `UN-09`, `UN-13` (`VAC-09.1`, `VAC-13.1`)
- **Estimated time:** `15–20` minutes
- **Allowed resources:** Public Coral documentation and CLI `--help` output
  only. Do not ask the facilitator for flags, workarounds, or internal notes.

## Setup provided by facilitator

- An empty local project directory with Node.js `>= 24.19.0`.
- Package installation source (either the published npm coordinates or the
  facilitator-supplied `0.2.22` packed `.tgz` archives).
- A saved `.coral` diagram file (from `V1` or provided by the facilitator).
- Sample workspace file
  [fixtures/v2-sample-workspace.coral.json](fixtures/v2-sample-workspace.coral.json).

## Your tasks

Work through these steps from a fresh terminal in the empty project directory
and think aloud as you go:

1. **Install `@coral-viz/render` using public docs:**
   - Initialize the empty directory and install `@coral-viz/render` (using the
     documented install command or facilitator-provided local tarballs).
   - Confirm the installed `coral` CLI runs from the project without opening a
     browser.
2. **Validate and render the saved `.coral` file:**
   - Run `coral validate` on the saved `.coral` file and check its exit code.
   - Render the saved `.coral` file to SVG and to plain text (`txt` or `ascii`)
     and inspect the outputs.
3. **Trigger intentional refusals and verify CI exit codes:**
   - Introduce a syntax or semantic error in a copy of the `.coral` file, run
     `coral validate`, check the exit code, and fix the mistake using only the
     CLI diagnostic message.
   - Pass
     [fixtures/v2-sample-workspace.coral.json](fixtures/v2-sample-workspace.coral.json)
     directly to `coral validate` and `coral render`. Record the exit code and
     note whether the diagnostic message clearly explains what went wrong and
     what to do next.
   - Trigger one invalid-usage invocation (for example, an unknown flag) and
     verify its exit code differs from a validation refusal.

## Windows host checklist (complete when running on Windows)

If you are executing this session on Windows (`PowerShell` or `cmd.exe`),
explicitly verify and report each item:

- `npm install` of `@coral-viz/render` completes cleanly with no native build
  errors.
- `npx coral validate` and `npx coral render` execute cleanly with Windows
  backslashes and paths containing spaces (for example, `.\my diagrams\`).
- Stdout redirection or `--out` produces valid UTF-8 SVG without corrupted
  encoding or stray carriage-return errors.
- Record the observed exit codes (`$LASTEXITCODE` in PowerShell or
  `%ERRORLEVEL%` in `cmd.exe`) for valid input, validation or `.coral.json`
  refusal, and invalid CLI usage.

## Artifacts to hand back to the facilitator

- Terminal transcript (commands, diagnostics, and observed exit codes).
- Generated `.svg` and plain-text output files.
- Note of host OS, shell, and Node.js version (`node -v`).
