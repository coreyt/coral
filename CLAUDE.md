# Coral Contributor Guidance

Documentation changes follow the durable
[Coral documentation authoring style](dev/documentation-style.md).

Use [requirements](dev/requirements.md), [architecture](dev/ARCHITECTURE.md),
the [roadmap](dev/ROADMAP.md), and the [active plan](PLAN.md) as the current
project authorities. `PLAN.md` names the active release and links its release
plan.

Coral **0.2.20 is the latest published baseline**
([closure record](dev/releases/0.2.20/closure.md), immutable tag `v0.2.20`,
building on `0.2.18`'s immutable
[closure record](dev/releases/0.2.18/closure.md)). Active pre-candidate
development for **0.2.21** (Core Diagram Craft & Anti-Forking release, Tracks
1 and 2) runs on `dev/0.2.21` in `/mnt/data/worktrees/dev-0.2.21`
([0.2.21 release plan](dev/releases/0.2.21/plan.md)), ahead of **0.2.22** (see
[ROADMAP.md](dev/ROADMAP.md) and [PLAN.md](PLAN.md)); browser payload
measurement and code-splitting sit in **0.2.22** while `0.2.20` retains the
owner-approved `900 KiB` (`921,600 B`, `2026-12-03` exemption for
`elkjs@0.12.1`) browser IIFE gzip-9 ceiling. Package version `0.2.20`
identifies the released baseline and is independent of Language Specification
1.3.0 (proposing `1.4.0` under `0.2.21`) and saved-source editions `0.2.8`,
`0.2.9`, `0.2.14`, and `0.2.17` (plus frozen catalogs and the proposed `0.2.21`
additive edition).

Published releases are immutable. Coral uses a two-stage release branch flow:
pre-candidate development runs on `dev/<version>` in
`/mnt/data/worktrees/dev-<version>`, and candidate hardening promotes/aligns
`release/<version>` (`refs/heads/release/<version>`) for exact-SHA final CI.
Keep work off `main`, and verify the active branch with
`git branch --show-current`.

The release toolchain is exactly Node.js 26.8.2 and npm 12.0.2. Run
`npm run check:toolchain` before release validation, then use `npm run verify`
and the additional gates in the active plan. Published packages retain
Node.js 24.19.0 as their minimum runtime; their exact Node 26-built artifacts
are tested separately under Node 24. TypeScript stays at 6.0.3 and public Node
types stay on 24.x for the 0.2.x line. TypeScript 7 and Node 26 types remain
0.3.0 work.

Changes to Coral source notation require a before/after review with a human
in the loop (HITL) before implementation. Source notation means the syntax and
spellings people read and write, and the canonical text the printer and
editor produce. The review shows representative source before and after the
change, the printed canonical output, and the affected diagnostics. An agent
review does not satisfy this gate.

Coral owns diagram authoring, format conversion, layout, rendering, and the
editor. Repository discovery, workspace ownership, and codebase-specific tools
are outside Coral; preserve that boundary in requirements and public APIs.

## AI tooling directories

- `skills/` and `agents/` hold Coral's public agent skills and agent
  definitions (also exposed through `.claude-plugin/`).
- `.claude/` holds optional Claude Code workspace settings, hooks, and
  project-local skills.
- `skills/` and `.claude/skills/` are independent tooling surfaces; neither is
  canonical for the other, and changes are not implicitly synchronized between
  them.
