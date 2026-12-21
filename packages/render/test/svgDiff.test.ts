import { describe, expect, it } from 'vitest';
import { SaxesParser } from 'saxes';
import {
  renderSvg,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
  successorSourceDisplay028,
  successorSourceDisplayWithSemanticPorts028,
} from '../src/index.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';
import {
  SvgDiffParseError,
  diffCoralSvg,
  extractSvgAnchors,
  formatDiffSummaryMarkdown,
  renderAlignedDiffOverlaySvg,
} from '../src/diff/index.js';

async function renderCoralSourceToSvg(
  source: string,
  options: {
    theme?: 'light' | 'dark';
    style?: 'lowfi' | 'hifi';
    renderStyle?: 'lowfi' | 'hifi' | 'anemone';
    domIdNamespace?: string;
  } = {},
): Promise<string> {
  const doc = parseInstalledDocument028(source);
  const projection = projectInstalledSourceToSuccessor028(source);
  if (!projection.graph) {
    throw new Error(`Failed to project Coral source: ${JSON.stringify(projection.diagnostics)}`);
  }
  const successor = projection.graph;
  const svgOptions = {
    theme: options.theme ?? 'light',
    style: options.style ?? 'hifi',
    renderStyle: options.renderStyle ?? 'anemone',
    domIdNamespace: options.domIdNamespace,
    notation: doc.header.header?.diagramType,
  } as const;

  if (successor.interaction) {
    const display = successorSourceDisplay028(successor);
    return renderSvg(display, {
      ...svgOptions,
      semanticGraph: display,
      successorSource: successor,
    });
  }

  const { display, semanticInterpretations } = successorSourceDisplayWithSemanticPorts028(successor);
  const laidOut = await layoutGraphForSvg(display, {
    direction: doc.syntax.layoutOptions028?.direction ?? 'RIGHT',
    svgOptions,
    semanticInterpretations,
  });
  return renderSvg(laidOut, {
    ...svgOptions,
    edgeRoutes: laidOut.edgeRoutes,
    semanticGraph: display,
    successorSource: successor,
  });
}

function assertValidStrictXmlAndUniqueIds(svgText: string): { ids: Set<string>; tags: string[] } {
  const parser = new SaxesParser({ xmlns: false });
  const ids = new Set<string>();
  const tags: string[] = [];
  let error: Error | undefined;
  parser.on('error', (err) => {
    error = err;
  });
  parser.on('opentag', (tag) => {
    tags.push(tag.name);
    const id = tag.attributes.id;
    if (typeof id === 'string' && id.length > 0) {
      expect(ids.has(id), `Duplicate SVG id="${id}"`).toBe(false);
      ids.add(id);
    }
  });
  parser.write(svgText).close();
  expect(error).toBeUndefined();
  expect(tags[0]).toBe('svg');
  return { ids, tags };
}

function translateSimpleSvg(dx: number, dy: number, extraNode = ''): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${300 + dx}" height="${160 + dy}" viewBox="0 0 ${300 + dx} ${160 + dy}">`,
    '<defs><marker id="coral-instance-73-74-coral-marker-1" viewBox="0 0 16 16" refX="14" refY="8" markerWidth="8" markerHeight="8"><path d="M 0 0 L 14 8 L 0 16 Z" fill="#334155"/></marker></defs>',
    `<rect width="${300 + dx}" height="${160 + dy}" fill="#ffffff"/>`,
    '<g data-coral-edge="e1">',
    `<path data-coral-part-id="edge:e1:route" d="M ${120 + dx} ${50 + dy} L ${180 + dx} ${50 + dy}" fill="none" stroke="#334155" stroke-width="1.5" marker-end="url(#coral-instance-73-74-coral-marker-1)"/>`,
    `<g data-coral-part-id="edge:e1:marker" data-coral-marker-contact="${180 + dx},${50 + dy}" aria-hidden="true"/>`,
    '</g>',
    '<g data-coral-node="api">',
    `<g transform="translate(${20 + dx},${20 + dy}) scale(1)"><path data-coral-part-id="node:api:shape" d="M 0 0 H 100 V 60 H 0 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/></g>`,
    `<text data-coral-part-id="node:api:label" x="${70 + dx}" y="${54 + dy}" text-anchor="middle" fill="#0f172a">API</text>`,
    '</g>',
    '<g data-coral-node="db">',
    `<g transform="translate(${180 + dx},${20 + dy}) scale(1)"><path data-coral-part-id="node:db:shape" d="M 0 0 H 100 V 60 H 0 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/></g>`,
    `<text data-coral-part-id="node:db:label" x="${230 + dx}" y="${54 + dy}" text-anchor="middle" fill="#0f172a">Database</text>`,
    '</g>',
    '<g data-coral-edge-label-owner="e1" data-coral-edge-layer="labels">',
    `<rect data-coral-label-background="edge:e1:label" x="${132 + dx}" y="${32 + dy}" width="36" height="16" fill="#ffffff"/>`,
    `<text data-coral-part-id="edge:e1:label" x="${150 + dx}" y="${44 + dy}" text-anchor="middle" fill="#0f172a">reads</text>`,
    '</g>',
    extraNode,
    '</svg>',
  ].join('\n');
}

describe('Pure-XML anchor-aligned SVG diff engine (@coral-viz/render/diff)', () => {
  it('fails clearly with SvgDiffParseError on invalid XML, non-SVG root, and DOCTYPE', () => {
    expect(() => extractSvgAnchors('')).toThrow(SvgDiffParseError);
    expect(() => extractSvgAnchors('<svg><g></svg>')).toThrow(SvgDiffParseError);
    expect(() => extractSvgAnchors('<html><body>not svg</body></html>')).toThrow(SvgDiffParseError);
    expect(() =>
      extractSvgAnchors('<!DOCTYPE svg [<!ENTITY x "boom">]><svg xmlns="http://www.w3.org/2000/svg"/>'),
    ).toThrow(SvgDiffParseError);
  });

  it('normalizes ephemeral instance DOM IDs so identical renders with different namespaces produce zero diff', async () => {
    const source = [
      '@diagram architecture',
      'api service as "API"',
      'db database as "Database"',
      'api -> db [reads]',
      '',
    ].join('\n');

    const beforeSvg = await renderCoralSourceToSvg(source, { domIdNamespace: 'render-pass-alpha' });
    const afterSvg = await renderCoralSourceToSvg(source, { domIdNamespace: 'render-pass-beta' });
    expect(beforeSvg).not.toBe(afterSvg);

    const diff = diffCoralSvg(beforeSvg, afterSvg);
    expect(diff.status).toBe('identical');
    expect(diff.frameShift).toEqual({
      dx: 0,
      dy: 0,
      alignedAnchors: 2,
      totalCommonAnchors: 2,
    });
    expect(diff.nodes.added).toEqual([]);
    expect(diff.nodes.removed).toEqual([]);
    expect(diff.nodes.moved).toEqual([]);
    expect(diff.nodes.relabeled).toEqual([]);
    expect(diff.nodes.styledOrResized).toEqual([]);
    expect(diff.nodes.unchanged).toHaveLength(2);
    expect(diff.edges.added).toEqual([]);
    expect(diff.edges.removed).toEqual([]);
    expect(diff.edges.changed).toEqual([]);
    expect(diff.edges.unchanged).toHaveLength(1);
  });

  it('reports frame-shift-only with zero node or edge changes on pure uniform frame translation', () => {
    const beforeSvg = translateSimpleSvg(0, 0);
    const afterSvg = translateSimpleSvg(48, 24);

    const diff = diffCoralSvg(beforeSvg, afterSvg);
    expect(diff.status).toBe('frame-shift-only');
    expect(diff.frameShift).toEqual({
      dx: 48,
      dy: 24,
      alignedAnchors: 2,
      totalCommonAnchors: 2,
    });
    expect(diff.viewBoxChanged).toBe(true);
    expect(diff.nodes.added).toEqual([]);
    expect(diff.nodes.removed).toEqual([]);
    expect(diff.nodes.moved).toEqual([]);
    expect(diff.nodes.relabeled).toEqual([]);
    expect(diff.nodes.styledOrResized).toEqual([]);
    expect(diff.nodes.unchanged.map((n) => n.id)).toEqual(['api', 'db']);
    expect(diff.edges.added).toEqual([]);
    expect(diff.edges.removed).toEqual([]);
    expect(diff.edges.changed).toEqual([]);
    expect(diff.edges.unchanged.map((e) => e.id)).toEqual(['e1']);

    const md = formatDiffSummaryMarkdown(diff);
    expect(md).toContain('frame-shift');
    expect(md).toContain('48');
    expect(md).toContain('24');
  });

  it('aligns consensus anchors on real Coral architecture render when an upstream node shifts the entire diagram', async () => {
    const beforeSource = [
      '@diagram architecture',
      'api service as "API"',
      'worker service as "Worker"',
      'db database as "Database"',
      'e_enq = api -> worker as "enqueues"',
      'e_wrt = worker -> db as "writes"',
      '',
    ].join('\n');
    const afterSource = [
      '@diagram architecture',
      'edge gateway as "Edge Gateway"',
      'api service as "API"',
      'worker service as "Worker"',
      'db database as "Database"',
      'e_rte = edge -> api as "routes"',
      'e_enq = api -> worker as "enqueues"',
      'e_wrt = worker -> db as "writes"',
      '',
    ].join('\n');

    const beforeSvg = await renderCoralSourceToSvg(beforeSource);
    const afterSvg = await renderCoralSourceToSvg(afterSource);

    const diff = diffCoralSvg(beforeSvg, afterSvg);
    expect(diff.status).toBe('changed');
    expect(diff.frameShift.totalCommonAnchors).toBe(3);
    expect(diff.frameShift.alignedAnchors).toBe(3);
    expect(diff.frameShift.dx).toBeGreaterThan(20);
    expect(diff.nodes.added.map((n) => n.id)).toEqual(['edge']);
    expect(diff.nodes.removed).toEqual([]);
    expect(diff.nodes.moved).toEqual([]);
    expect(diff.nodes.unchanged.map((n) => n.id)).toEqual(['api', 'db', 'worker']);
    expect(diff.edges.added.map((e) => e.id)).toEqual(['e_rte']);
    expect(diff.edges.removed).toEqual([]);
    expect(diff.edges.changed).toEqual([]);
    expect(diff.edges.unchanged.map((e) => e.id)).toEqual(['e_enq', 'e_wrt']);
  });

  it('classifies independent node move, relabel, style/resize, edge label change, and tolerancePx accurately', () => {
    const beforeSvg = translateSimpleSvg(0, 0);

    // Move only `db` by (+30, -15) while `api` and an extra anchor shift uniformly by (+40, +10)
    const beforeWithThird = translateSimpleSvg(
      0,
      0,
      '<g data-coral-node="cache"><rect x="20" y="100" width="80" height="40" fill="#f8fafc" stroke="#334155"/><text x="60" y="124">Cache</text></g>',
    );
    const afterMovedAndRelabeled = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220" viewBox="0 0 420 220">',
      '<defs><marker id="coral-instance-99-coral-marker-1" viewBox="0 0 16 16" refX="14" refY="8" markerWidth="8" markerHeight="8"><path d="M 0 0 L 14 8 L 0 16 Z" fill="#334155"/></marker></defs>',
      '<rect width="420" height="220" fill="#ffffff"/>',
      '<g data-coral-edge="e1">',
      '<path data-coral-part-id="edge:e1:route" d="M 160 60 L 250 45" fill="none" stroke="#334155" stroke-width="1.5" marker-end="url(#coral-instance-99-coral-marker-1)"/>',
      '<g data-coral-part-id="edge:e1:marker" data-coral-marker-contact="250,45" aria-hidden="true"/>',
      '</g>',
      '<g data-coral-node="api">',
      '<g transform="translate(60,30) scale(1)"><path data-coral-part-id="node:api:shape" d="M 0 0 H 100 V 60 H 0 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/></g>',
      '<text data-coral-part-id="node:api:label" x="110" y="64" text-anchor="middle" fill="#0f172a">Public API</text>',
      '</g>',
      '<g data-coral-node="db">',
      '<g transform="translate(250,15) scale(1)"><path data-coral-part-id="node:db:shape" d="M 0 0 H 100 V 60 H 0 Z" fill="#fef2f2" stroke="#dc2626" stroke-width="1.5"/></g>',
      '<text data-coral-part-id="node:db:label" x="300" y="49" text-anchor="middle" fill="#0f172a">Database</text>',
      '</g>',
      '<g data-coral-node="cache"><rect x="60" y="110" width="80" height="40" fill="#f8fafc" stroke="#334155"/><text x="100" y="134">Cache</text></g>',
      '<g data-coral-edge-label-owner="e1" data-coral-edge-layer="labels">',
      '<rect data-coral-label-background="edge:e1:label" x="172" y="42" width="36" height="16" fill="#ffffff"/>',
      '<text data-coral-part-id="edge:e1:label" x="190" y="54" text-anchor="middle" fill="#0f172a">queries</text>',
      '</g>',
      '</svg>',
    ].join('\n');

    const diff = diffCoralSvg(beforeWithThird, afterMovedAndRelabeled);
    expect(diff.status).toBe('changed');
    expect(diff.frameShift).toEqual({
      dx: 40,
      dy: 10,
      alignedAnchors: 2,
      totalCommonAnchors: 3,
    });
    expect(diff.nodes.relabeled).toEqual([
      expect.objectContaining({ id: 'api', beforeLabel: 'API', afterLabel: 'Public API' }),
    ]);
    expect(diff.nodes.moved).toEqual([
      expect.objectContaining({ id: 'db', label: 'Database', netDx: 30, netDy: -15 }),
    ]);
    expect(diff.nodes.styledOrResized.map((n) => n.id)).toContain('db');
    expect(diff.nodes.unchanged.map((n) => n.id)).toEqual(['cache']);
    expect(diff.edges.changed).toHaveLength(1);
    expect(diff.edges.changed[0]?.id).toBe('e1');

    // Tolerance check: sub-tolerance jitter (0.3px) is ignored at default 0.5px, flagged at 0.1px
    const jittered = translateSimpleSvg(0.3, 0);
    const withinTol = diffCoralSvg(beforeSvg, jittered, { tolerancePx: 0.5 });
    expect(withinTol.nodes.moved).toEqual([]);
    expect(withinTol.status).toBe('identical');

    const strictTol = diffCoralSvg(beforeSvg, jittered, { tolerancePx: 0.1 });
    expect(strictTol.status).toBe('frame-shift-only');
  });

  it('extracts and diffs real Coral sequence diagrams (participants, messages, fragments)', async () => {
    const beforeSeq = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'alice participant as "Alice"',
      'bob participant as "Bob"',
      'opt "ready" {',
      '  m_ping = alice -> bob as "Ping"',
      '}',
      '',
    ].join('\n');
    const afterSeq = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'alice participant as "Alice"',
      'bob participant as "Bob"',
      'db participant as "DB"',
      'opt "ready" {',
      '  m_ping = alice -> bob as "Ping"',
      '  m_load = bob -> db as "Load"',
      '}',
      '',
    ].join('\n');

    const beforeSvg = await renderCoralSourceToSvg(beforeSeq);
    const afterSvg = await renderCoralSourceToSvg(afterSeq);

    const extractedAfter = extractSvgAnchors(afterSvg);
    expect(extractedAfter.diagramKind).toBe('sequence');
    expect(extractedAfter.nodes.some((n) => n.kind === 'participant' && n.id === 'alice')).toBe(true);
    expect(extractedAfter.nodes.some((n) => n.kind === 'participant' && n.id === 'db')).toBe(true);
    expect(extractedAfter.nodes.some((n) => n.kind === 'fragment')).toBe(true);
    expect(extractedAfter.edges.length).toBe(2);

    const diff = diffCoralSvg(beforeSvg, afterSvg);
    expect(diff.status).toBe('changed');
    expect(diff.nodes.added.some((n) => n.id === 'db' && n.kind === 'participant')).toBe(true);
    expect(diff.nodes.unchanged.some((n) => n.id === 'alice')).toBe(true);
    expect(diff.nodes.unchanged.some((n) => n.id === 'bob')).toBe(true);
    expect(diff.edges.added.map((e) => e.id)).toEqual(['m_load']);
    expect(diff.edges.added[0]?.label).toContain('Load');
  });

  it('handles zero common anchors and deterministic consensus tie-breaking', () => {
    const beforeDisjoint = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">',
      '<g data-coral-node="alpha"><rect x="10" y="10" width="50" height="30"/><text x="35" y="28">Alpha</text></g>',
      '</svg>',
    ].join('');
    const afterDisjoint = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">',
      '<g data-coral-node="beta"><rect x="80" y="10" width="50" height="30"/><text x="105" y="28">Beta</text></g>',
      '</svg>',
    ].join('');
    const disjoint = diffCoralSvg(beforeDisjoint, afterDisjoint);
    expect(disjoint.frameShift).toEqual({
      dx: 0,
      dy: 0,
      alignedAnchors: 0,
      totalCommonAnchors: 0,
    });
    expect(disjoint.nodes.added.map((n) => n.id)).toEqual(['beta']);
    expect(disjoint.nodes.removed.map((n) => n.id)).toEqual(['alpha']);

    // Tie-break between equal cluster sizes: smallest |dx| + |dy| wins
    const beforeTie = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100">',
      '<g data-coral-node="a"><rect x="10" y="10" width="40" height="30"/></g>',
      '<g data-coral-node="b"><rect x="100" y="10" width="40" height="30"/></g>',
      '</svg>',
    ].join('');
    const afterTie = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100">',
      '<g data-coral-node="a"><rect x="60" y="10" width="40" height="30"/></g>',
      '<g data-coral-node="b"><rect x="110" y="10" width="40" height="30"/></g>',
      '</svg>',
    ].join('');
    const tieDiff = diffCoralSvg(beforeTie, afterTie);
    // `b` shifted (+10, 0) while `a` shifted (+50, 0) -> smaller |dx|+|dy| (+10, 0) wins
    expect(tieDiff.frameShift).toEqual({
      dx: 10,
      dy: 0,
      alignedAnchors: 1,
      totalCommonAnchors: 2,
    });
  });

  it('renders a self-contained, saxes-valid aligned visual overlay SVG with scoped defs, accessible legend, and zero scripts', async () => {
    const beforeSource = [
      '@diagram architecture',
      'api service as "API"',
      'legacy service as "Legacy"',
      'db database as "Database"',
      'api -> legacy [calls]',
      'api -> db [reads]',
      '',
    ].join('\n');
    const afterSource = [
      '@diagram architecture',
      'edge gateway as "Edge"',
      'api service as "API v2"',
      'db database as "Database"',
      'edge -> api [routes]',
      'api -> db [reads]',
      '',
    ].join('\n');

    const beforeSvg = await renderCoralSourceToSvg(beforeSource);
    const afterSvg = await renderCoralSourceToSvg(afterSource);
    const diff = diffCoralSvg(beforeSvg, afterSvg);
    const overlay = renderAlignedDiffOverlaySvg(beforeSvg, afterSvg, diff);

    const { tags } = assertValidStrictXmlAndUniqueIds(overlay);
    expect(tags).not.toContain('script');
    const withoutXmlns = overlay.replaceAll('http://www.w3.org/2000/svg', '');
    expect(withoutXmlns).not.toMatch(/https?:\/\//i);
    expect(overlay).toContain('data-coral-diff-layer="before"');
    expect(overlay).toContain('opacity="0.28"');
    expect(overlay).toContain('data-coral-diff-layer="after"');
    expect(overlay).toContain('data-coral-diff-layer="annotations"');
    expect(overlay).toContain('+ Added');
    expect(overlay).toContain('- Removed');
    expect(overlay).toContain('~ Changed');
    expect(overlay).toContain('Frame shift:');

    const markdown = formatDiffSummaryMarkdown(diff);
    expect(markdown).toContain('Edge');
    expect(markdown).toContain('Legacy');
    expect(markdown).toContain('API v2');
  });

  it('sanitizes hostile elements, hrefs, event handlers, and CSS while scoping before/after styles and url(#id)', () => {
    const hostileBefore = [
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="200" height="100" viewBox="0 0 200 100">',
      '<defs>',
      '<style>',
      '@import url("https://evil.example/a.css");',
      '@font-face { font-family: "Coral Inter"; src: url("data:font/woff2;base64,AAAA") format("woff2"); }',
      '.node-box { fill: #ff0000; background: expression(alert(1)); behavior: url(https://evil.example/x.htc); -moz-binding: url(//evil.example/b.xml); }',
      '.bad-fn { background-image: image-set(url("https://evil.example/i.png") 1x); list-style-image: cross-fade(url("https://evil.example/c.png")); content: src("https://evil.example/s"); }',
      '.esc { \\69 mport: "bad"; fill: url("javascript:alert(1)"); }',
      '#grad1 { stop-color: #111; }',
      '.fill-ref { fill: url(\'#grad1\'); }',
      '</style>',
      '<linearGradient id="grad1"><stop offset="0%" stop-color="#fff"/></linearGradient>',
      '<symbol id="sym1"><rect width="10" height="10"/></symbol>',
      '</defs>',
      '<script>alert(1)</script>',
      '<foreignObject width="50" height="50"><div>injected</div></foreignObject>',
      '<animate attributeName="x" from="0" to="10"/>',
      '<set attributeName="fill" to="red"/>',
      '<animateTransform attributeName="transform" type="rotate"/>',
      '<animateMotion path="M 0 0 L 10 10"/>',
      '<discard begin="0s"/>',
      '<g data-coral-node="a" onclick="alert(2)" svg:onload="alert(3)" style="fill: url(\'#grad1\'); background: expression(alert(4));">',
      '<rect x="10" y="10" width="50" height="30" class="node-box fill-ref"/>',
      '<use href="#sym1" x="12" y="12"/>',
      '<a href="javascript:alert(5)" xlink:href="data:text/html,&lt;script&gt;1&lt;/script&gt;"><text x="35" y="28">A</text></a>',
      '<a href="data:image/svg+xml,&lt;svg/&gt;" xlink:href="//evil.example/x"><text x="35" y="38">B</text></a>',
      '<a href="file:///etc/passwd" xlink:href="\\\\evil\\share"><text x="35" y="48">C</text></a>',
      '</g>',
      '</svg>',
    ].join('');
    const cleanAfter = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">',
      '<defs><style>.node-box { fill: #00ff00; }</style><linearGradient id="grad1"><stop offset="0%" stop-color="#000"/></linearGradient></defs>',
      '<g data-coral-node="a"><rect x="10" y="10" width="50" height="30" class="node-box" fill="url(&quot;#grad1&quot;)"/><text x="35" y="28">A2</text></g>',
      '</svg>',
    ].join('');

    const diff = diffCoralSvg(hostileBefore, cleanAfter);
    const overlay = renderAlignedDiffOverlaySvg(hostileBefore, cleanAfter, diff);
    const { tags } = assertValidStrictXmlAndUniqueIds(overlay);

    // Blocked elements removed
    for (const blocked of ['script', 'foreignObject', 'animate', 'set', 'animateTransform', 'animateMotion', 'discard']) {
      expect(tags).not.toContain(blocked);
    }
    // Hostile attrs / schemes / CSS stripped
    expect(overlay).not.toContain('onclick');
    expect(overlay).not.toContain('onload');
    expect(overlay).not.toContain('javascript:');
    expect(overlay).not.toContain('data:text/html');
    expect(overlay).not.toContain('data:image/svg+xml');
    expect(overlay).not.toContain('file:///');
    expect(overlay).not.toContain('evil.example');
    expect(overlay).not.toContain('@import');
    expect(overlay).not.toContain('expression(');
    expect(overlay).not.toContain('behavior:');
    expect(overlay).not.toContain('-moz-binding');
    expect(overlay).not.toContain('image-set(');
    expect(overlay).not.toContain('cross-fade(');
    expect(overlay).not.toContain('src(');

    // Legitimate WOFF2 font-face and local fragment references preserved & scoped
    expect(overlay).toContain('data:font/woff2;base64,AAAA');
    expect(overlay).toContain('href="#before-sym1"');
    expect(overlay).toContain('[data-coral-diff-layer="before"] .node-box { fill: #ff0000 }');
    expect(overlay).toContain('[data-coral-diff-layer="after"] .node-box { fill: #00ff00 }');
    expect(overlay).toContain('[data-coral-diff-layer="before"] #before-grad1');
    expect(overlay).toContain('url(#before-grad1)');
    expect(overlay).toContain('url(#after-grad1)');
  });

  it('strips expanded blocked overlay elements and dangerous URL/base attributes regardless of namespace prefix', () => {
    const blockedElements = [
      'iframe',
      'object',
      'embed',
      'applet',
      'audio',
      'video',
      'canvas',
      'link',
      'meta',
      'base',
      'form',
      'input',
      'button',
      'textarea',
      'select',
      'handler',
      'listener',
    ];
    const hostileBefore = [
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:ev="http://www.w3.org/2001/xml-events" width="200" height="100" viewBox="0 0 200 100" xml:base="https://evil.example/base/">',
      '<iframe src="https://evil.example/frame"/>',
      '<xhtml:object data="https://evil.example/obj"/>',
      '<embed src="https://evil.example/embed"/>',
      '<applet code="Evil.class"/>',
      '<audio src="https://evil.example/a.mp3"/>',
      '<video poster="https://evil.example/p.png"/>',
      '<canvas width="10" height="10"/>',
      '<link rel="stylesheet" href="https://evil.example/s.css"/>',
      '<meta http-equiv="refresh" content="0;url=https://evil.example"/>',
      '<base href="https://evil.example/"/>',
      '<form action="https://evil.example/post"><input name="x"/><button formaction="https://evil.example/btn">Go</button><textarea>t</textarea><select><option>o</option></select></form>',
      '<handler ev:event="load">alert(1)</handler>',
      '<ev:listener event="load" handler="#h"/>',
      '<g data-coral-node="a" xml:base="https://evil.example/g/" xhtml:src="https://evil.example/s" src="https://evil.example/s2" action="https://evil.example/act" formaction="https://evil.example/fa" poster="https://evil.example/post.jpg" background="https://evil.example/bg.png" custom:base="https://evil.example/b">',
      '<rect x="10" y="10" width="50" height="30" fill="#fff" stroke="#000"/>',
      '<text x="35" y="28">Safe</text>',
      '</g>',
      '</svg>',
    ].join('');

    const cleanAfter = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">',
      '<g data-coral-node="a"><rect x="10" y="10" width="50" height="30" fill="#fff" stroke="#000"/><text x="35" y="28">Safe</text></g>',
      '</svg>',
    ].join('');

    const diff = diffCoralSvg(hostileBefore, cleanAfter);
    const overlay = renderAlignedDiffOverlaySvg(hostileBefore, cleanAfter, diff);
    const { tags } = assertValidStrictXmlAndUniqueIds(overlay);

    const localTags = tags.map((t) => {
      const idx = t.indexOf(':');
      return (idx >= 0 ? t.slice(idx + 1) : t).toLowerCase();
    });
    for (const blocked of blockedElements) {
      expect(localTags).not.toContain(blocked);
    }

    expect(overlay).not.toContain('evil.example');
    expect(overlay).not.toMatch(/\b(?:[a-z0-9_-]+:)?base=/i);
    expect(overlay).not.toMatch(/\b(?:[a-z0-9_-]+:)?src=/i);
    expect(overlay).not.toMatch(/\b(?:[a-z0-9_-]+:)?action=/i);
    expect(overlay).not.toMatch(/\b(?:[a-z0-9_-]+:)?formaction=/i);
    expect(overlay).not.toMatch(/\b(?:[a-z0-9_-]+:)?poster=/i);
    expect(overlay).not.toMatch(/\b(?:[a-z0-9_-]+:)?background=/i);
    expect(overlay).toContain('Safe');
  });

  it('discovers and isolates nested container anchors even inside intermediate wrapper groups', () => {
    const mkNested = (childLabel: string, childFill: string) => [
      '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200">',
      '<g data-coral-node="parent">',
      '<rect x="10" y="10" width="200" height="140" fill="#f8fafc" stroke="#334155"/>',
      '<text x="20" y="30">Parent Group</text>',
      '<g class="wrap">',
      '<g data-coral-node="child">',
      `<rect x="40" y="50" width="80" height="40" fill="${childFill}" stroke="#334155"/>`,
      `<text x="80" y="74">${childLabel}</text>`,
      '</g>',
      '</g>',
      '</g>',
      '</svg>',
    ].join('');

    const beforeDoc = extractSvgAnchors(mkNested('Child v1', '#ffffff'));
    expect(beforeDoc.nodes.map((n) => n.id)).toEqual(['child', 'parent']);
    const parentAnchor = beforeDoc.nodes.find((n) => n.id === 'parent')!;
    expect(parentAnchor.label).toBe('Parent Group');

    const diff = diffCoralSvg(mkNested('Child v1', '#ffffff'), mkNested('Child v2', '#fef2f2'));
    expect(diff.nodes.unchanged.map((n) => n.id)).toEqual(['parent']);
    expect(diff.nodes.relabeled.map((n) => n.id)).toEqual(['child']);
  });

  it('avoids transform+coord double-subtraction and handles scale() before translate()', () => {
    const mk = (dx: number, dy: number) => [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${300 + dx}" height="${160 + dy}" viewBox="0 0 ${300 + dx} ${160 + dy}">`,
      '<g data-coral-node="self-tx">',
      `<path transform="translate(${20 + dx},${30 + dy})" d="M 0 0 H 60 V 40 H 0 Z" fill="#fff" stroke="#000"/>`,
      '</g>',
      '<g data-coral-node="scaled-tx">',
      `<g transform="scale(2) translate(${(120 + dx) / 2},${(30 + dy) / 2})"><rect x="0" y="0" width="30" height="20" fill="#fff" stroke="#000"/></g>`,
      '</g>',
      '</svg>',
    ].join('');

    const diff = diffCoralSvg(mk(0, 0), mk(50, 20));
    expect(diff.status).toBe('frame-shift-only');
    expect(diff.frameShift).toEqual({ dx: 50, dy: 20, alignedAnchors: 2, totalCommonAnchors: 2 });
    expect(diff.nodes.moved).toEqual([]);
    expect(diff.nodes.styledOrResized).toEqual([]);
    expect(diff.nodes.unchanged.map((n) => n.id)).toEqual(['scaled-tx', 'self-tx']);
  });

  it('validates tolerancePx, enforces XML depth limits, and escapes Markdown summaries against injection', () => {
    const simple = translateSimpleSvg(0, 0);
    expect(() => diffCoralSvg(simple, simple, { tolerancePx: -1 })).toThrow(RangeError);
    expect(() => diffCoralSvg(simple, simple, { tolerancePx: Number.NaN })).toThrow(RangeError);
    expect(() => diffCoralSvg(simple, simple, { tolerancePx: Number.POSITIVE_INFINITY })).toThrow(RangeError);

    // Depth limit > 128 rejected cleanly
    const deepSvg = `<svg xmlns="http://www.w3.org/2000/svg">${'<g>'.repeat(135)}${'</g>'.repeat(135)}</svg>`;
    expect(() => extractSvgAnchors(deepSvg)).toThrow(SvgDiffParseError);

    // Markdown escaping against newlines, backticks, and HTML tags
    const beforeInj = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"></svg>';
    const afterInj = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">',
      '<g data-coral-node="n`1"><rect x="10" y="10" width="50" height="30"/><text x="35" y="28">&lt;img src=x onerror=alert(1)&gt;</text></g>',
      '</svg>',
    ].join('');
    const diff = diffCoralSvg(beforeInj, afterInj);
    const md = formatDiffSummaryMarkdown(diff, { heading: 'file\n## <script>alert(1)</script>' });
    expect(md).not.toContain('<script>');
    expect(md).not.toContain('<img ');
    expect(md).toContain('&lt;script&gt;');
    expect(md).toContain('``n`1``');
    expect(md.split('\n')[0]).toMatch(/^### file /);
  });
});
