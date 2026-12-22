# Coral Contributor Guidance

Documentation changes follow the durable
[Coral documentation authoring style](dev/documentation-style.md).

Use [requirements](dev/requirements.md), [architecture](dev/ARCHITECTURE.md),
the [roadmap](dev/ROADMAP.md), and the [active plan](PLAN.md) as the current
project authorities. `PLAN.md` names the active release and links its release
plan.

Coral **0.2.22 is the latest published baseline**
([closure record](dev/releases/0.2.22/closure.md), immutable tag `v0.2.22`,
building on `0.2.21`'s immutable
[closure record](dev/releases/0.2.21/closure.md)). Next planned release work
targets **0.2.23** (see [ROADMAP.md](dev/ROADMAP.md) and [PLAN.md](PLAN.md));
`0.2.22` retired the `900 KiB` browser exemption via split ESM (eager graph
`<= 280 KiB`), tightened full `./iife` (`<= 855 KiB`), slim `./iife-modern`
(`<= 816 KiB`), and ultra-light `./viewer` (`<= 15 KiB`). Package version
`0.2.22` identifies the released baseline and is independent of Language
Specification 1.4.0 and saved-source editions `0.2.8`, `0.2.9`, `0.2.14`,
`0.2.17`, and `0.2.21` (plus frozen catalogs).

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
