import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderCompactChoices } from '../../src/onDeviceModel/translator';

/**
 * Restated choices must be byte-identical to the experiment's renderer
 * (`training/v3/generate.py` `render_choices` and `baseline/compact.mjs`
 * `renderCompactChoices`), both without arrows (`restated`) and with arrows
 * (`restated-arrows`), on legacy and inline-parent snapshots.
 * `CORALSMOL_CHOICES_CASES` optionally runs the full 9,893-case parity file.
 */
interface ParityCase {
  diag: string;
  diagInline?: string;
  ask: string;
  js: string | null;
  jsArrows?: string | null;
}

const load = (path: string) =>
  readFileSync(path, 'utf8').trim().split('\n').map(line => JSON.parse(line) as ParityCase);

describe('restated choices', () => {
  it('matches the training renderer on the parity sample (plain, arrows, and inline-parent snapshots)', () => {
    const cases = load(join(import.meta.dirname, 'fixtures/choices-parity-sample.jsonl'));
    expect(cases.length).toBeGreaterThan(30);
    for (const c of cases) {
      expect(renderCompactChoices(c.diag, c.ask)).toBe(c.js);
      if (c.diagInline) expect(renderCompactChoices(c.diagInline, c.ask)).toBe(c.js);
      if (c.jsArrows !== undefined) {
        expect(renderCompactChoices(c.diag, c.ask, { arrows: true })).toBe(c.jsArrows);
        if (c.diagInline) expect(renderCompactChoices(c.diagInline, c.ask, { arrows: true })).toBe(c.jsArrows);
      }
    }
  });

  it('handles self-loops, ports, edge labels, non-arrow directions, multi-handle groups, and edge choices', () => {
    const diag = [
      'snapshot s1 flowchart flowchart-plan-v1',
      'coverage nodes=complete relations=complete hierarchy=complete details=complete',
      'selected none',
      'nodes:',
      'n1 group "Team A" root id a',
      'n2 process "Review" in n1 "Team A" id r1',
      'n3 decision "Paid?" root ports yes,no id d1',
      'n4 process "Ship" root id s1',
      'n5 process "Isolated" root id i1',
      'relations:',
      'e1 flow n3.yes -> n2 "Yes"',
      'e2 flow n2 -> n2',
      'e3 flow n2 -> n4 "Done"',
      'e4 flow n4 <- n5',
    ].join('\n');
    expect(renderCompactChoices(diag, 'ask ambiguous n2 n5 | n4 | n2', { arrows: true })).toBe([
      'choices:',
      'n2 process "Review" in n1 "Team A"; arrows: from n3 "Paid?", to n2 "Review", to n4 "Ship"',
      'n5 process "Isolated" root',
      'n4 process "Ship" root; arrows: from n2 "Review"',
    ].join('\n'));
    expect(renderCompactChoices(diag, 'ask ambiguous e1 | e4', { arrows: true })).toBe([
      'choices:',
      'e1 flow n3.yes -> n2 "Yes"',
      'e4 flow n4 <- n5',
    ].join('\n'));
  });

  it.runIf(Boolean(process.env.CORALSMOL_CHOICES_CASES && existsSync(process.env.CORALSMOL_CHOICES_CASES)))('matches on every parity case', () => {
    const cases = load(process.env.CORALSMOL_CHOICES_CASES!);
    const differ = cases.filter(c => renderCompactChoices(c.diag, c.ask) !== c.js);
    expect({ cases: cases.length, differ: differ.length }).toEqual({ cases: cases.length, differ: 0 });
  });
});
