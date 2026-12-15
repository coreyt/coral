import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const requirementsDir = join(root, 'dev/requirements');

// P5-02: live verification ledger mapping every active REQ-* in
// dev/requirements/system-requirements.md to existing test and/or Spec-as-AC paths.
const REQ_VERIFICATION_LEDGER = Object.freeze({
  'REQ-A1': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'packages/language/test/header028.test.ts',
    'packages/language/test/document028.test.ts',
  ],
  'REQ-A2': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'packages/language/test/roundtrip.test.ts',
    'packages/diagram-editor/test/sourceOwnedEdits028.test.ts',
  ],
  'REQ-A3': [
    'packages/language/test/diagnostics.test.ts',
    'packages/diagram-editor/test/autoRecovery.test.ts',
  ],
  'REQ-A4': [
    'packages/diagram-editor/test/deepLink.test.ts',
    'packages/diagram-editor/test/components/DeepLinkCue.test.tsx',
    'e2e/slice40-deep-links.spec.ts',
  ],
  'REQ-B1': [
    'dev/requirements/specs/independent-symbol-caption.md',
    'dev/requirements/specs/budgets-and-ceilings.md',
    'e2e/renderer028-stencil-scaling.spec.ts',
  ],
  'REQ-B2': [
    'e2e/renderer028-fonts.spec.ts',
    'e2e/acceptance028-surface-matrix.spec.ts',
  ],
  'REQ-B3': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'packages/diagram-editor/test/editorRouteRetry0210.test.ts',
    'e2e/renderer028-source-route.spec.ts',
  ],
  'REQ-B4': [
    'packages/diagram-editor/test/sourceOwnedReflow028.test.tsx',
    'e2e/acceptance028-source-reflow.spec.ts',
  ],
  'REQ-B5': [
    'dev/requirements/specs/diagram-rendering-quality.md',
    'e2e/spatial-quality029.spec.ts',
  ],
  'REQ-C1': [
    'packages/diagram-editor/test/useEditorController.test.tsx',
    'packages/diagram-editor/test/editorRevision.test.ts',
  ],
  'REQ-C2': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'packages/diagram-editor/test/editorInteractionRegression.test.tsx',
    'e2e/acceptance028-canvas-port-creation.spec.ts',
  ],
  'REQ-C3': [
    'e2e/acceptance028-keyboard-authoring.spec.ts',
    'e2e/acceptance028-visual-accessibility.spec.ts',
  ],
  'REQ-WS1': [
    'packages/diagram-editor/test/workspacePreferences.test.tsx',
    'packages/diagram-editor/test/BottomPanel.test.tsx',
    'packages/diagram-editor/test/components/CanvasPane.test.tsx',
    'e2e/slice30-layout-overhaul.spec.ts',
  ],
  'REQ-D1': [
    'dev/requirements/specs/supported-diagram-types.md',
    'packages/language/test/uml-sequence.test.ts',
    'packages/diagram-editor/test/exampleCatalog.test.ts',
  ],
  'REQ-D2': [
    'packages/language/test/symbolDefinitions029.test.ts',
    'packages/diagram-editor/test/starterPacks.test.ts',
    'e2e/my-icons029.spec.ts',
    'e2e/my-icons-starter-packs029.spec.ts',
  ],
  'REQ-D3': [
    'dev/requirements/specs/migration-conversion.md',
    'packages/language/test/mermaidTranspile.test.ts',
    'packages/language/test/dot.test.ts',
    'packages/language/test/plantuml.test.ts',
  ],
  'REQ-E1': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'packages/render/test/catalogGeometrySmoke028.test.ts',
  ],
  'REQ-E2': [
    'dev/requirements/specs/supported-diagram-types.md',
    'packages/render/test/character028.test.ts',
    'e2e/text-export0217.spec.ts',
  ],
  'REQ-E3': [
    'dev/requirements/specs/independent-symbol-caption.md',
    'dev/requirements/specs/migration-conversion.md',
    'packages/language/test/json.test.ts',
  ],
  'REQ-F1': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'packages/browser/test/standaloneSchema.test.ts',
    'e2e/slice80-browser-package.spec.ts',
  ],
  'REQ-F2': [
    'scripts/api-compat.test.mjs',
    'scripts/consumer-smoke.mjs',
  ],
  'REQ-F3': [
    'packages/mcp-server/test/acceptance028.integration.test.ts',
    'packages/language/test/grammar028TreeSitter.test.ts',
  ],
  'REQ-F4': [
    'packages/render/test/cli.test.ts',
    'packages/diagram-editor/test/useEditorController.test.tsx',
  ],
  'REQ-F5': [
    'dev/requirements/specs/diagram-rendering-quality.md',
    'packages/render/test/cli.test.ts',
    'packages/render/test/svg.test.ts',
  ],
  'REQ-G1': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'packages/diagram-editor/test/aiDeferral029.test.ts',
  ],
  'REQ-G2': [
    'dev/requirements/specs/budgets-and-ceilings.md',
    'e2e/on-device-spatial.spec.ts',
  ],
  'REQ-H1': [
    'scripts/capability-truth.test.mjs',
    'scripts/offline-retirement.test.mjs',
  ],
});

function splitSections(markdown, headingPattern) {
  const matches = [...markdown.matchAll(headingPattern)];
  return matches.map((match, index) => {
    const start = match.index;
    const end = index + 1 < matches.length ? matches[index + 1].index : markdown.length;
    return { id: match[1], body: markdown.slice(start, end) };
  });
}

function extractRelativeSpecLinks(markdown) {
  return [...markdown.matchAll(/\]\((specs\/[^)#]+)\)/g)].map((match) => match[1]);
}

test('every active UN-* in user-needs.md has VAC-* criteria and live spec links (P5-02)', async () => {
  const userNeedsPath = join(requirementsDir, 'user-needs.md');
  const content = await readFile(userNeedsPath, 'utf8');
  const sections = splitSections(content, /^##\s+(UN-\d+):/gm);
  assert.ok(sections.length >= 12, `expected at least 12 UN-* sections, found ${sections.length}`);

  const seenIds = new Set();
  for (const { id, body } of sections) {
    assert.equal(seenIds.has(id), false, `duplicate ${id}`);
    seenIds.add(id);
    const num = id.slice('UN-'.length);
    const vacPattern = new RegExp(`\\*\\*VAC-${num}\\.\\d+\\b`, 'g');
    const vacs = [...body.matchAll(vacPattern)];
    assert.ok(vacs.length >= 1, `${id} must declare at least one VAC-${num}.* criterion`);

    for (const specRel of extractRelativeSpecLinks(body)) {
      const specPath = resolve(dirname(userNeedsPath), specRel);
      assert.ok(existsSync(specPath), `${id} references missing spec ${specRel}`);
    }
  }
});

test('every active REQ-* in system-requirements.md traces to UN-*, declares VerAC-*, and maps to live verification paths (P5-02)', async () => {
  const userNeedsContent = await readFile(join(requirementsDir, 'user-needs.md'), 'utf8');
  const validUnIds = new Set(
    splitSections(userNeedsContent, /^##\s+(UN-\d+):/gm).map(({ id }) => id),
  );

  const sysReqPath = join(requirementsDir, 'system-requirements.md');
  const sysReqContent = await readFile(sysReqPath, 'utf8');
  const reqSections = splitSections(sysReqContent, /^###\s+(REQ-[A-Z0-9]+):/gm);
  assert.ok(reqSections.length >= 20, `expected at least 20 REQ-* sections, found ${reqSections.length}`);

  const seenReqIds = new Set();
  const tracedUnIds = new Set();

  for (const { id, body } of reqSections) {
    assert.equal(seenReqIds.has(id), false, `duplicate ${id}`);
    seenReqIds.add(id);

    const tracesMatch = /\*\*Traces to:\*\*\s*([^\n|]+)/.exec(body);
    assert.ok(tracesMatch, `${id} must declare a "Traces to:" line`);
    const unRefs = [...tracesMatch[1].matchAll(/\bUN-\d+\b/g)].map((match) => match[0]);
    assert.ok(unRefs.length >= 1, `${id} must trace to at least one UN-*`);
    for (const unId of unRefs) {
      assert.ok(validUnIds.has(unId), `${id} traces to unknown ${unId}`);
      tracedUnIds.add(unId);
    }

    const suffix = id.slice('REQ-'.length);
    const verAcPattern = new RegExp(`\\*\\*VerAC-${suffix}\\.\\d+\\b`, 'g');
    const verAcs = [...body.matchAll(verAcPattern)];
    assert.ok(verAcs.length >= 1, `${id} must declare at least one VerAC-${suffix}.* criterion`);

    for (const specRel of extractRelativeSpecLinks(body)) {
      const specPath = resolve(dirname(sysReqPath), specRel);
      assert.ok(existsSync(specPath), `${id} references missing Spec-as-AC ${specRel}`);
    }

    const ledgerPaths = REQ_VERIFICATION_LEDGER[id];
    assert.ok(
      Array.isArray(ledgerPaths) && ledgerPaths.length >= 1,
      `${id} must be mapped to at least one live verification path in REQ_VERIFICATION_LEDGER`,
    );
    for (const relPath of ledgerPaths) {
      assert.ok(existsSync(join(root, relPath)), `${id} verification path does not exist: ${relPath}`);
    }
  }

  for (const unId of validUnIds) {
    assert.ok(tracedUnIds.has(unId), `${unId} is not traced by any REQ-* in system-requirements.md`);
  }

  for (const ledgerId of Object.keys(REQ_VERIFICATION_LEDGER)) {
    assert.ok(
      seenReqIds.has(ledgerId),
      `stale REQ_VERIFICATION_LEDGER entry ${ledgerId} not found in system-requirements.md`,
    );
  }
});

test('standaloneSchema.test.ts remains mandatory in @coral-viz/browser test:run (P7-03)', async () => {
  assert.ok(existsSync(join(root, 'packages/browser/test/standaloneSchema.test.ts')));
  const browserManifest = JSON.parse(await readFile(join(root, 'packages/browser/package.json'), 'utf8'));
  assert.equal(browserManifest.scripts?.['test:run'], 'vitest run');
});
