import { describe, expect, it } from 'vitest';
import { editSourceOwnedNodeLabel028 } from '../../../src/sourceOwnedEdits028';
import { validatePlanResponse } from '../../../src/llm/plan/decode';
import { Refusal, admitCandidate, compilePass, preparePlan } from '../../../src/llm/plan/execute';
import { capturePlanSnapshot } from '../../../src/llm/plan/snapshot';

const SOURCE = '// keep\r\n@diagram flowchart\r\na process as "A"\r\nb process\r\n';

function refusalFor(kind: 'none' | 'outside' | 'no-op' | 'newline'): string {
  const result = capturePlanSnapshot({ source: SOURCE, sourceRevision: 1, requestId: 'r' });
  if (!result.ok) throw new Error(result.refusal.message);
  const plan = validatePlanResponse({ protocol: 'coral-plan/1', snapshot: result.capture.token, kind: 'plan',
    operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'B' }] }, result.capture.view);
  try {
    const prepared = preparePlan(result.capture, plan);
    const steps = prepared.steps.map(step => ({
      ...step,
      write: (draft: string) => {
        const edited = editSourceOwnedNodeLabel028(draft, 'a', 'B');
        if (kind === 'outside') return edited.replace('// keep', '// kept');
        if (kind === 'no-op') return draft;
        if (kind === 'newline') return edited.replace('"B"\r\n', '"B"\n');
        return edited;
      },
    }));
    const compiled = compilePass(result.capture.source, steps);
    admitCandidate(result.capture, compiled, prepared.expected);
    return 'compiled';
  } catch (error) {
    if (error instanceof Refusal) return error.refusal.code;
    throw error;
  }
}

describe('plan executor guards', () => {
  it('refuses an edit outside its declaration, a meaning loss and a mixed newline', () => {
    expect(refusalFor('none')).toBe('compiled');
    expect(refusalFor('outside')).toBe('coral.plan.preservation');
    expect(refusalFor('no-op')).toBe('coral.plan.loss');
    expect(refusalFor('newline')).toBe('coral.plan.newline');
  });
});
