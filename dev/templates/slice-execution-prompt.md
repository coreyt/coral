# Slice Execution Prompt Template (Slices 20+)

Use this prompt template to execute any feature or hardening slice (`Slice 20`,
`Slice 30`, ...) on a release branch/worktree. Model roles use **generic
capability tiers** so the template works identically across Antigravity, Codex,
and Claude Code.

---

## Prompt Template

```markdown
Work on and complete Slice <N> for <project> `<branch>` (in worktree
`<worktree-path>`).

Ensure the slice has planned any needed work regarding requirements +
acceptance criteria, design, implementation, and testing; each must be
slice-complete and correct. The slice may have slice-related "change plan" or
draft plan documentation for guidance
(`dev/releases/<x.y.z>/slice-<N>/plan.md`).

### 1. Reconcile & Finalize the Slice Plan

The slice's plan must:
- Identify and enumerate changes since the slice's draft plan was written
  (review the drafted slice plan, related in-repo work already completed,
  assigned features/functions, and allocated draft items).
- Evaluate the enumerated output and, if needed, update, approve, reject, or
  adjust the drafted plan so it is complete without being overbuilt.
- Add or adjust User Needs, Requirements, and Acceptance Criteria.
- Write or update the design. Any design additions or changes must be reviewed
  by a **Max-tier** design review subagent.
- Describe implementation using TDD (RED/GREEN) and include a **Pro-tier** code
  review subagent pass.
- Use a **Standard-tier** subagent to test and verify the implementation.
- Write a Slice status record and clean up after itself: while a separate
  worktree or branch should not be necessary for a slice, if a new worktree or
  branch was used, merge it back and clean up the worktree.

### 2. Plan Review Gate (Before Implementation)

Have a **Max-tier** subagent critically review the Slice's updated plan,
providing findings and opportunities for improvement. Implement the changes —
**one `FIX-1` cycle** is allowed, so check thoroughly before sending it back to
the reviewer for re-review. After passing review, commit uncommitted plan work.

### 3. Pragmatic Execution & Implementation

After planning for requirements + acceptance criteria, design, and
implementation has passed review, implement the slice according to the plan:
- Keep ceremony to a minimum and stay focused on the work at hand.
- When resolving a specific finding, do not run full regressions unless the
  changes are comprehensive enough to warrant the overhead. Generally, solve
  for the work outlined in the slice, check for impacts in the blast radius,
  and be pragmatic.
- Spin up needed **Light-tier**, **Standard-tier**, **Pro-tier**, and
  **Max-tier** subagents directly through the active harness's native subagent
  tool (do not route through Steward, Orchestrator, or external orchestration
  MCP tools).
```

---

## Model Tier & Harness Mapping

Map the generic capability tiers above to the active harness:

| Capability Tier | Antigravity (Google / Gemini) | Codex (OpenAI / GPT) | Claude Code (Anthropic / Claude) | Slice Execution Role |
| --- | --- | --- | --- | --- |
| **Max** | Gemini 4 Carbon (`gemini-4-carbon`; subagent `pro`) | GPT-6.2 Astra (`gpt-6.2-astra`) | Claude Fable 5.2 (`claude-fable-5-2`) | Updated slice-plan critical review, design review. |
| **Pro** | Gemini 4 Neon (`gemini-4-neon`; subagent `pro`, or `inherit` if parent >= Pro) | GPT-6.2 Sol (`gpt-6.2-sol`) | Claude Opus 5.5 (`claude-opus-5-5`) | Code review, complex refactoring, design authoring. |
| **Standard** | Gemini 4 Hydrogen (`gemini-4-hydrogen`; subagent `flash`) | GPT-6.1 Terra (`gpt-6.1-terra`) | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | TDD implementation, test & verification execution. |
| **Light** | Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`; subagent `flash_lite`) | GPT-6 Luna (`gpt-6-luna`) | Claude Haiku 5.5 (`claude-haiku-5-5`) | Fast file/log triage, targeted inventory checks. |

*Harness notes:* In Codex, pair **Max**/**Pro** with `reasoning_effort` set to
`xhigh`/`high` (`high`/`medium` for Pro). In Claude Code, `opus`/`sonnet`/
`haiku` map to Pro/Standard/Light, and `claude-opus-5-5` is the Max fallback if
a seat lacks `Fable 5.2` access.
