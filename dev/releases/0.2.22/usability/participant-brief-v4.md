# Participant Brief — V4: Repo Publishing, Cold PR Review, and Edit

- **Traces to:** `UN-13`, `UN-14` (`VAC-13.1`, `VAC-14.1`)
- **Estimated time:** `20–25` minutes total (Part 1: Engineer A; Part 2:
  Engineer B)
- **Allowed resources:** Repository README, PR view, and public Coral docs
  only. Engineer A and Engineer B work independently with zero coaching.

## Setup provided by facilitator

- A clean disposable Git repository seeded with the repository publishing
  workflow (matching
  [examples/repo-publishing](../../../../examples/repo-publishing/README.md)).
- Engineer A has access to the `0.2.22` Coral editor and CLI.
- Engineer B starts cold with **zero Coral packages installed** and **no Coral
  editor open**.

## Part 1 — Engineer A: Publish a diagram to a pull request

1. Create a feature branch in the example repository.
2. Author or update one `.coral` architecture diagram showing a request flow
   with both a primary path and a failure or fallback path. Save the raw
   `.coral` source in the repository's diagram directory.
3. Run the repository's documented publish/render command so the committed SVG
   and manifest are generated reproducibly from the `.coral` source.
4. Embed or update the diagram link in the repository's Markdown documentation
   with:
   - descriptive alt text on the linked SVG, and
   - an adjacent link to the authoritative `.coral` source file.
5. Verify the repository's stale-output check passes locally and in the PR check
   (with an anchor-aligned visual diff summary if modifying an existing
   diagram).
6. Open a pull request and hand only the PR URL to Engineer B (do not explain
   the diagram verbally).

## Part 2 — Engineer B: Cold PR review and second-contributor edit

1. **Cold review (`<= 60` seconds, zero Coral install):**
   - Start the facilitator's timer and open only the pull request (source diff,
     rendered SVG in Markdown/files, and PR diff summary).
   - Without installing Coral or asking Engineer A, state aloud:
     - Which dependency or service changed in the PR.
     - Both the success path and the failure/fallback path at publication size.
     - Whether the committed SVG matches the `.coral` source.
2. **Make a follow-up edit without author assistance:**
   - Check out the PR branch locally.
   - Modify one service (for example, rename a service or add a cache/queue
     dependency) directly in the `.coral` source file.
3. **Trigger and resolve an intentionally stale SVG check:**
   - Before regenerating the SVG, run the repository's documented stale check
     command and confirm it fails cleanly, identifying the stale SVG.
   - Run the documented render/publish command to regenerate the SVG and update
     the manifest.
   - Re-run the check command and confirm it exits `0`.
4. **Explain the resulting diff:**
   - Inspect `git diff` (and any generated visual diff summary) and explain in
     your own words what changed in the source, rendered SVG, and manifest.

## Artifacts to hand back to the facilitator

- Pull request URL or commit range showing Engineer A's publish commit and
  Engineer B's follow-up commit.
- Measured cold-review duration (seconds) and Engineer B's spoken/written
  dependency and path summary.
- Terminal output showing the intentional stale-SVG failure and the passing
  re-check after regeneration.
