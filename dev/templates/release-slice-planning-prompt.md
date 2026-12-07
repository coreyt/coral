# Release & Slice Planning Prompt Template

Use this prompt to plan a new release (`dev/x.y.z` or `release/x.y.z`) using
the Coral prework + mod-10 slice planning workflow. Model roles are specified
by **generic capability tier** so this template works unchanged across
Antigravity, Codex, and Claude Code.

---

## Prompt Template

```markdown
Plan `<project>` release `<x.y.z>` using the release and slice planning
approach:

### A. Prework (Slices 0–10)

- **Slice 0 (Environment & Project Infra):** Identify needed (1) environment
  setup or changes, and (2) project infrastructure. Ensure a release branch and
  worktree exist (under `/mnt/data/worktrees/` for Coral; do not pollute
  `main`), and switch to it. Ensure an overall plan for the version exists (or
  create a draft). Slice 0 decisions must cover runtime/toolchain/package-
  manager versioning (e.g., venv, npm, Node/Rust/Python/TS), platform coverage
  (Linux/Windows/macOS, amd64/arm64, Chromium/Firefox/Safari), and the
  existence and location of needed compute environments (external systems, VMs,
  GitHub remote runners). Write durably; take no action.
- **Slice 1 (Library & Dependency Sweep):** Run a library sweep, review
  Dependabot needs, and plan how to complete this work. Enumerate libraries
  requiring upgrades and check intentional pinning (compatibility, dependency,
  or runtime floor reasons). Write durably; take no action.
- **Slice 2 (Repo-Wide Cruft Audit):** Review the repository for cruft across
  program documentation, `dev/` (requirements, acceptance criteria,
  architecture, code, tests, designs), developer documentation (notes,
  intermediate docs), and public-facing documentation. Enumerate items and
  propose an action (`keep`, `deprecate-in-place`, `archive`, `delete`). Write
  proposal durably; take no action.
- **Slice 3 (Product Documentation & Architecture CRUD Drafts):** Review
  product documentation and create, rename, update, or delete (CRUD) User
  Needs, Requirements, and Acceptance Criteria as **draft** changes; allocate
  these draft changes to the appropriate slice. Review architecture and
  **draft** CRUD changes, allocating drafts to each slice. Write durably; take
  no action.
- **Slice 4 (Architecture Review & Code Alignment):**
  a. Take the work from earlier slices and propose any needed changes to
     architecture; write durably.
  b. Perform a high-level review of code to determine alignment with the
     architecture and propose any needed changes to either code or
     architecture. Write durably; take no action.
- **Slice 5 (Testing & Verification Adequacy):** Review the repository's
  testing and verification adequacy:
  a. Do requirements have acceptance criteria?
  b. Do acceptance criteria have tests?
  c. More broadly, is testing adequate for (1) the repo/product's overall
     goals, and (2) known critical paths?
  Write durably; take no action.
- **Slice 6 (Stale Documentation Evidence Audit):** Review available evidence
  (including session transcripts) for stale documentation across User-facing,
  Developer-facing (library/API/SDK consumers), and Contributor documentation.
  Write durably; take no action.
- **Slice 7 (CI/CD & Release Friction Audit):** Review available evidence
  (including transcripts) for build failures, preflight script failures,
  verification harness failures, CI failures, packaging failures, gitleaks
  failures, registry failures, and other CI/CD issues that delayed prior
  releases after product builds were green; propose pragmatic fixes. Write
  durably; take no action.
- **Slice 8 (Core Diagram Craft & Language Spec Audit):** Audit Coral's core
  value proposition across all 13 notations and `dev/ROADMAP.md`'s Pending Core
  Craft Opportunities backlog: (1) diagram layout, routing, and flow; (2)
  visual rendering craft across `anemone`/`parrotfish`/`hifi`/`lowfi` and
  plain-text output; and (3) `.coral` processing, importers, repair, and
  backward-compatible language-spec improvements. Propose concrete,
  backward-compatible candidates (noting any new `@coralVersion` edition gate
  or HITL syntax review required). Write durably; take no action.
- **Slice 9 (Prework Synthesis, HITL & Slice 10 Plan):** Collect Slices 0–8
  and prepare for review. Enumerate proposal items and score each on
  `understood`, `risk`, `effort`, and `include in release` vs `postpone`. Write
  durably. Run an interactive HITL session, presenting clearly and concisely to
  collect HITL decisions. Write a **Slice 10** plan to implement the work
  decided in Slice 9. Have a **Max-tier** subagent review the Slice 10 plan
  (up to four `FIX-n` cycles). Present changes interactively to HITL, capture
  decisions, and freeze the Slice 10 plan.
- **Slice 10 (Approved Prework Execution):** Execute only the HITL-approved
  prework items from Slice 9.

### B. Propose Feature Slices (Mod-10, Starting at 20)

- Organize the release's feature and closure work into mod-10 slices **starting
  at Slice 20** (`20`, `30`, `40`, ...).
- Reserve at least one dedicated feature slice (or explicit cross-notation
  allocation) in every release for **Core Diagram Craft & Language Evolution**
  (layout, flow, rendering, `.coral` processing, and backward-compatible
  language-spec improvements), preserving frozen editions and catalog digests.
- Have a **Max-tier** subagent critically review the release plan, providing
  findings and opportunities for improvement.
- Implement the review changes (**one `FIX-1` cycle** is allowed, so
  double-check every finding before sending it back for re-review).
- After passing review, commit uncommitted work.

### C. Draft Slice Plans

- Spawn a **Pro-tier** subagent to write a draft plan for each feature slice
  (`20`, `30`, ...). This is **writing the plan, not performing the work** in
  the slices.
- Every draft slice plan must include a **Slice Prep** section:
  1. Identify the goals of the slice.
  2. Propose additional User Needs, Requirements, and Acceptance Criteria
     (written durably local to the slice).
  3. Read the product's architecture and draft a design.
  4. Identify challenging aspects and perform web research on approaches to
     those challenges.
  5. Check architectural fit and revise the design draft.
  6. Identify any prerequisite work that surfaced and record it in the plan for
     the next reviewer.
- Write the full actionable Slice plan (not just a high-level note).
```

---

## Model Tier & Harness Mapping

Map the generic capability tiers above to the active harness:

| Capability Tier | Antigravity (Google / Gemini) | Codex (OpenAI / GPT) | Claude Code (Anthropic / Claude) | Typical Use Case & Routing Role |
| --- | --- | --- | --- | --- |
| **Max** | Gemini 4 Carbon (`gemini-4-carbon`; subagent `pro`) | GPT-6.2 Astra (`gpt-6.2-astra`) | Claude Fable 5.2 (`claude-fable-5-2`) | Multi-hour autonomous agents, formal proofs, deep architectural audits, critical plan/design reviews. |
| **Pro** | Gemini 4 Neon (`gemini-4-neon`; subagent `pro`, or `inherit` if parent >= Pro) | GPT-6.2 Sol (`gpt-6.2-sol`) | Claude Opus 5.5 (`claude-opus-5-5`) | Draft slice plans, multi-file refactoring, repository-wide debugging, complex design, code review. |
| **Standard** | Gemini 4 Hydrogen (`gemini-4-hydrogen`; subagent `flash`) | GPT-6.1 Terra (`gpt-6.1-terra`) | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | Everyday production coding, UI work, test/verification execution, parallel worker agents. |
| **Light** | Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`; subagent `flash_lite`) | GPT-6 Luna (`gpt-6-luna`) | Claude Haiku 5.5 (`claude-haiku-5-5`) | Low-latency routing, classification, schema extraction, inventory sweeps, fast subagents. |

*Harness notes:* In Codex, pair **Max**/**Pro** with `reasoning_effort` set to
`xhigh`/`high` (`high`/`medium` for Pro). In Claude Code, `opus`/`sonnet`/
`haiku` map to Pro/Standard/Light, and `claude-opus-5-5` is the Max fallback if
a seat lacks `Fable 5.2` access.
