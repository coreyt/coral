# Coral 0.2.22 Tier 1 Validation Evidence Recording Sheets

Status: **Pending execution against `0.2.22` candidate.** No human usability
sessions have been executed yet. Do not pre-fill pass outcomes or substitute
Tier 2 automated test runs; populate each slot only after an observed uncoached
session completes, following
[user-needs.md](../../../requirements/user-needs.md#validation-evidence-record-template).

## Field guide (exact schema from `user-needs.md`)

Every participant slot uses the seven mandatory fields from
`dev/requirements/user-needs.md`:

- **VAC ID:** Exact `VAC-*` identifiers exercised in the session.
- **Candidate Commit:** Exact 40-character git SHA of the tested `0.2.22`
  candidate.
- **Validator / Author:** Participant handle or role (distinct from the
  implementer where possible) plus host OS / browser / shell.
- **Artifacts:** Links or paths to saved `.coral`, exported `.svg`, terminal
  transcripts, screenshots, or PR URLs.
- **Workarounds Required:** `0`, or an explicit itemized list (any workaround
  disqualifies a `Pass`).
- **Outcome:** `Pass | Fail | Deferred (with owner decision)` — initialized as
  `Pending execution against 0.2.22 candidate`.
- **Follow-Up:** Target release (`0.2.23`–`0.2.26`), new `VAC`/`REQ`, or issue
  link if any gap or friction was uncovered.

## Participant slot P1 — V1 (Cold-Start Authoring / Mermaid) and V2 (POSIX CLI)

### P1 · V1 Session

- **VAC ID:** VAC-01.1, VAC-01.2, VAC-01.3, VAC-01.4, VAC-06.1
- **Candidate Commit:** Pending execution against 0.2.22 candidate
- **Validator / Author:** P1 (unfamiliar engineer; Linux/macOS + Chrome desktop)
- **Artifacts:** Pending (saved `.coral`, exported `.svg`, capability and
  import comprehension notes)
- **Workarounds Required:** Pending execution against 0.2.22 candidate
- **Outcome:** Pending execution against 0.2.22 candidate
- **Follow-Up:** Pending execution against 0.2.22 candidate

### P1 · V2 Session (POSIX)

- **VAC ID:** VAC-09.1, VAC-13.1
- **Candidate Commit:** Pending execution against 0.2.22 candidate
- **Validator / Author:** P1 (unfamiliar engineer; Linux/macOS +
  Node >= 24.19.0)
- **Artifacts:** Pending (terminal transcript, exit codes, rendered `.svg` and
  `.txt`, `.coral.json` refusal log)
- **Workarounds Required:** Pending execution against 0.2.22 candidate
- **Outcome:** Pending execution against 0.2.22 candidate
- **Follow-Up:** Pending execution against 0.2.22 candidate

## Participant slot P2 — V1 (Mermaid Paste) and V2 (Mandatory Windows Host)

### P2 · V1 Session (Mermaid Paste Path)

- **VAC ID:** VAC-01.1, VAC-01.2, VAC-01.3, VAC-01.4, VAC-06.1
- **Candidate Commit:** Pending execution against 0.2.22 candidate
- **Validator / Author:** P2 (unfamiliar engineer; Windows + Chrome desktop)
- **Artifacts:** Pending (converted `.coral` from
  `fixtures/v1-grouped-mermaid.mmd`, exported `.svg`, disclosure and authority
  answers)
- **Workarounds Required:** Pending execution against 0.2.22 candidate
- **Outcome:** Pending execution against 0.2.22 candidate
- **Follow-Up:** Pending execution against 0.2.22 candidate

### P2 · V2 Session (Windows Host)

- **VAC ID:** VAC-09.1, VAC-13.1
- **Candidate Commit:** Pending execution against 0.2.22 candidate
- **Validator / Author:** P2 (unfamiliar engineer; Windows PowerShell/cmd +
  Node >= 24.19.0)
- **Artifacts:** Pending (Windows terminal transcript, spaced-path check, exit
  codes `0`/`1`/`2`, `.coral.json` refusal log)
- **Workarounds Required:** Pending execution against 0.2.22 candidate
- **Outcome:** Pending execution against 0.2.22 candidate
- **Follow-Up:** Pending execution against 0.2.22 candidate

## Participant slot P3 — V4 Engineer A (Author and Publish PR)

- **VAC ID:** VAC-13.1, VAC-14.1
- **Candidate Commit:** Pending execution against 0.2.22 candidate
- **Validator / Author:** P3 (unfamiliar engineer, Engineer A; desktop Chrome
  and CLI)
- **Artifacts:** Pending (PR URL, `.coral` source, committed `.svg`, manifest,
  Markdown doc with alt text and source link)
- **Workarounds Required:** Pending execution against 0.2.22 candidate
- **Outcome:** Pending execution against 0.2.22 candidate
- **Follow-Up:** Pending execution against 0.2.22 candidate

## Participant slot P4 — V4 Engineer B (Cold PR Review and Follow-Up Edit)

- **VAC ID:** VAC-13.1, VAC-14.1
- **Candidate Commit:** Pending execution against 0.2.22 candidate
- **Validator / Author:** P4 (unfamiliar engineer, Engineer B; cold reviewer,
  zero Coral install at review start)
- **Artifacts:** Pending (measured review time `<= 60 s`, path summary,
  stale-SVG refusal transcript, follow-up commit and diff explanation)
- **Workarounds Required:** Pending execution against 0.2.22 candidate
- **Outcome:** Pending execution against 0.2.22 candidate
- **Follow-Up:** Pending execution against 0.2.22 candidate

## Participant slot P5 — Additional V1 / V4 Verification Pass

- **VAC ID:** VAC-01.1, VAC-06.1, VAC-13.1, VAC-14.1
- **Candidate Commit:** Pending execution against 0.2.22 candidate
- **Validator / Author:** P5 (unfamiliar engineer; assigned OS/role based on
  P1–P4 signal)
- **Artifacts:** Pending (session artifacts matching assigned V1 or V4 brief)
- **Workarounds Required:** Pending execution against 0.2.22 candidate
- **Outcome:** Pending execution against 0.2.22 candidate
- **Follow-Up:** Pending execution against 0.2.22 candidate
