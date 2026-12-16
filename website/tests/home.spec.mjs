import assert from 'node:assert/strict';
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';
import { ACTIVE_CATALOG_IDS } from '../src/data/generated-catalog.js';
import { GENERATED_MERMAID_SAMPLES } from '../src/data/generated-mermaid-samples.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const websiteRoot = resolve(__dirname, '..');
const distDir = resolve(websiteRoot, 'dist');

if (!existsSync(join(distDir, 'index.html'))) {
  throw new Error(`Missing built site at ${distDir}. Run "npm run build" first.`);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.coral': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json',
};

const EXPECTED_EDITOR_ORIGIN = `${(process.env.VITE_CORAL_EDITOR_ORIGIN || 'https://coreyt.github.io/coral/').trim().replace(/\/+$/, '')}/`;

const ROUTES = [
  { path: '/', label: 'Home' },
  { path: '/embed/mcp/', label: 'MCP & Embed' },
  { path: '/learn/spatial-intent/', label: 'Spatial Intent' },
  { path: '/compare/', label: 'Compare' },
  { path: '/examples/', label: 'Examples' },
];

const FORBIDDEN_ARCH_TERM_RE = new RegExp(`\\b${'C'}4\\b`, 'i');
const FORBIDDEN_LOSS_CLAIM_RE = new RegExp(`\\b(?:0|ze${'ro'})[- ]lo${'ss'}\\b`, 'i');

function walkFiles(dir, extensions) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      out.push(...walkFiles(full, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function startStaticServer(root) {
  const resolvedRoot = resolve(root);
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = reqPath === '/' ? '' : reqPath.replace(/^\/+/, '');
      const abs = normalize(join(resolvedRoot, rel));
      if (abs !== resolvedRoot && !abs.startsWith(resolvedRoot + sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!existsSync(abs)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const st = statSync(abs);
      if (st.isDirectory()) {
        if (!reqPath.endsWith('/')) {
          res.writeHead(301, { Location: `${reqPath}/` });
          res.end();
          return;
        }
        const indexFile = join(abs, 'index.html');
        if (!existsSync(indexFile) || statSync(indexFile).isDirectory()) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        createReadStream(indexFile).pipe(res);
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[extname(abs)] || 'application/octet-stream' });
      createReadStream(abs).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function fetchRaw(url) {
  return new Promise((resolveFetch, rejectFetch) => {
    import('node:http').then(({ get }) => {
      get(url, (res) => {
        res.resume();
        resolveFetch({ status: res.statusCode, headers: res.headers });
      }).on('error', rejectFetch);
    });
  });
}

async function runAuditChecks(page, routeUrl, routeLabel) {
  const badResponses = [];
  const externalRequests = [];
  const pageErrors = [];

  const onRequest = (req) => {
    const reqUrl = req.url();
    if (reqUrl.startsWith('http:') || reqUrl.startsWith('https:')) {
      const host = new URL(reqUrl).hostname;
      if (host !== '127.0.0.1') {
        externalRequests.push(reqUrl);
      }
    }
  };
  const onResponse = (res) => {
    if (res.status() >= 400) {
      badResponses.push(`${res.status()} ${res.url()}`);
    }
  };
  const onPageError = (err) => {
    pageErrors.push(err.message);
  };

  page.on('request', onRequest);
  page.on('response', onResponse);
  page.on('pageerror', onPageError);

  try {
    await page.goto(routeUrl, { waitUntil: 'networkidle' });

    assert.deepEqual(externalRequests, [], `${routeLabel}: external requests detected: ${externalRequests.join(', ')}`);
    assert.deepEqual(badResponses, [], `${routeLabel}: HTTP >=400 responses: ${badResponses.join(', ')}`);
    assert.deepEqual(pageErrors, [], `${routeLabel}: page errors: ${pageErrors.join('; ')}`);

    // Verify self-hosted Variable fonts loaded cleanly
    const fontInfo = await page.evaluate(async () => {
      await document.fonts.ready;
      const loadedFamilies = new Set(
        [...document.fonts]
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family.replace(/['"]/g, '')),
      );
      const brandEl = document.querySelector('.brand-word');
      const h1El = document.querySelector('h1');
      const codeEl = document.querySelector('code, pre, .code-pane, .mono-block, .cmd-line');
      return {
        loaded: [...loadedFamilies],
        logoFont: brandEl ? getComputedStyle(brandEl).fontFamily : '',
        h1Font: h1El ? getComputedStyle(h1El).fontFamily : '',
        bodyFont: getComputedStyle(document.body).fontFamily,
        codeFont: codeEl ? getComputedStyle(codeEl).fontFamily : '',
      };
    });

    for (const family of ['Plus Jakarta Sans Variable', 'Lora Variable', 'Inter Variable', 'JetBrains Mono Variable']) {
      assert.ok(
        fontInfo.loaded.includes(family),
        `${routeLabel}: font family "${family}" must be loaded (loaded: ${fontInfo.loaded.join(', ')})`,
      );
    }
    assert.ok(fontInfo.logoFont.includes('Plus Jakarta Sans Variable'), `${routeLabel}: brand-word font`);
    assert.ok(fontInfo.h1Font.includes('Lora Variable'), `${routeLabel}: h1 font`);
    assert.ok(fontInfo.bodyFont.includes('Inter Variable'), `${routeLabel}: body font`);
    assert.ok(fontInfo.codeFont.includes('JetBrains Mono Variable'), `${routeLabel}: code font`);

    // Verify no forbidden copy on rendered page
    const bodyText = await page.locator('body').innerText();
    assert.equal(FORBIDDEN_ARCH_TERM_RE.test(bodyText), false, `${routeLabel}: forbidden external framework term present`);
    assert.equal(FORBIDDEN_LOSS_CLAIM_RE.test(bodyText), false, `${routeLabel}: forbidden unqualified no-loss claim present`);
    assert.equal(/don't use coral/i.test(bodyText), false, `${routeLabel}: forbidden phrase "don't use Coral"`);
    assert.equal(/is a great fit/i.test(bodyText), false, `${routeLabel}: forbidden phrase "is a great fit"`);

    // Verify internal nav links resolve without 404
    const navHrefs = await page.locator('.nav-links a').evaluateAll((els) =>
      els.map((el) => ({ href: el.getAttribute('href'), resolved: el.href })),
    );
    for (const navItem of navHrefs) {
      if (navItem.resolved.startsWith('http://127.0.0.1')) {
        const res = await fetchRaw(navItem.resolved);
        assert.ok(res.status < 400, `${routeLabel}: nav link ${navItem.href} returned ${res.status}`);
      }
    }

    // Desktop zero horizontal overflow
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(desktopOverflow, false, `${routeLabel}: desktop horizontal overflow detected`);

    // WCAG 2.1 AA axe audit on desktop
    const axeDesktop = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    assert.deepEqual(
      axeDesktop.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      [],
      `${routeLabel}: WCAG 2.1 AA violations on desktop`,
    );

    // Mobile (<800px) zero horizontal overflow & axe check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(80);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(mobileOverflow, false, `${routeLabel}: mobile (390x844) horizontal overflow detected`);

    const axeMobile = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    assert.deepEqual(
      axeMobile.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      [],
      `${routeLabel}: WCAG 2.1 AA violations on mobile`,
    );

    await page.setViewportSize({ width: 1440, height: 960 });
  } finally {
    page.off('request', onRequest);
    page.off('response', onResponse);
    page.off('pageerror', onPageError);
  }
}

// 0. Static build & repository hygiene assertions
assert.equal(existsSync(join(websiteRoot, 'public', 'diagrams')), false, 'Legacy website/public/diagrams must be removed');

for (const route of ROUTES) {
  const htmlPath = route.path === '/'
    ? join(distDir, 'index.html')
    : join(distDir, route.path.replace(/^\/|\/$/g, ''), 'index.html');
  assert.equal(existsSync(htmlPath), true, `Missing built route HTML: ${htmlPath}`);
}

for (const licenseFile of [
  'OFL-Lora.txt',
  'OFL-PlusJakartaSans.txt',
  'OFL-Inter.txt',
  'OFL-JetBrainsMono.txt',
  'fonts-README.md',
]) {
  assert.equal(existsSync(join(distDir, 'licenses', licenseFile)), true, `Missing dist/licenses/${licenseFile}`);
}

const distTextFiles = walkFiles(distDir, ['.html', '.css', '.js']);
for (const file of distTextFiles) {
  const content = readFileSync(file, 'utf8');
  assert.equal(/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(content), false, `Found Google Fonts CDN in ${file}`);
}

const websiteSourceFiles = walkFiles(websiteRoot, ['.html', '.js', '.mjs', '.css', '.md']);
for (const file of websiteSourceFiles) {
  const content = readFileSync(file, 'utf8');
  assert.equal(FORBIDDEN_ARCH_TERM_RE.test(content), false, `Found forbidden architecture framework term in ${file}`);
  assert.equal(FORBIDDEN_LOSS_CLAIM_RE.test(content), false, `Found forbidden unqualified no-loss claim in ${file}`);
  assert.equal(/\.\.\/\.\.\/(packages|dev)\b/.test(content), false, `Found monorepo relative import in ${file}`);
}

const { server, url } = await startStaticServer(distDir);
const browser = await chromium.launch();

try {
  // Check 301 trailing-slash redirects on sub-routes and .woff2/.coral MIME types
  for (const sub of ['/embed/mcp', '/learn/spatial-intent', '/compare', '/examples']) {
    const res = await fetchRaw(`${url}${sub}`);
    assert.equal(res.status, 301, `${sub} without trailing slash must 301 redirect`);
    assert.equal(res.headers.location, `${sub}/`, `${sub} redirect Location header must include trailing slash`);
  }

  const woffFiles = walkFiles(join(distDir, 'assets'), ['.woff2']);
  assert.ok(woffFiles.length >= 4, 'Built dist/assets must include self-hosted .woff2 font files');
  const sampleWoffRel = woffFiles[0].slice(distDir.length).replaceAll(sep, '/');
  const woffRes = await fetchRaw(`${url}${sampleWoffRel}`);
  assert.equal(woffRes.status, 200, '.woff2 asset must return 200');
  assert.equal(woffRes.headers['content-type'], 'font/woff2', '.woff2 MIME type must be font/woff2');

  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await context.newPage();

  // Audit all 5 routes
  for (const route of ROUTES) {
    await runAuditChecks(page, `${url}${route.path}`, route.label);
  }

  // === ROUTE 1: / (Root Home) Functional & Fix Checks ===
  await page.goto(`${url}/`, { waitUntil: 'networkidle' });

  // Nav, Colophon & Editor CTAs
  const navHrefs = await page.locator('.nav-links a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  for (const target of ['./examples/', './learn/spatial-intent/', './embed/mcp/', './compare/']) {
    assert.ok(navHrefs.includes(target), `Root nav must link to ${target}`);
  }
  const editorCtaHrefs = await page.locator('a[data-editor-example="order-service"]').evaluateAll((els) => els.map((e) => e.href));
  assert.ok(editorCtaHrefs.length >= 2, 'Root must have Hero and Footer editor CTAs');
  for (const href of editorCtaHrefs) {
    assert.equal(href, `${EXPECTED_EDITOR_ORIGIN}?example=order-service&catalog=1.0.0`);
  }
  const colophonText = await page.locator('.colophon').innerText();
  assert.ok(colophonText.includes('Coral 0.2.20'), 'Colophon must cite Coral 0.2.20');

  // Hero interactive illustration label + Section 02 Stencil Palette / primary .coral Save copy
  const heroSheetText = await page.locator('.paper-sheet').innerText();
  assert.ok(heroSheetText.includes('Interactive illustration (scripted preview)'), 'Hero must label .paper-sheet as Interactive illustration (scripted preview)');
  const workbenchCtaText = await page.locator('.paper-sheet a[data-editor-example="order-service"]').innerText();
  assert.ok(workbenchCtaText.includes('Open live workbench'), 'Hero .paper-sheet must link to Open live workbench');
  const toolingText = await page.locator('#tooling').innerText();
  assert.ok(toolingText.includes('Stencil Palette') && toolingText.includes('Ctrl/Cmd+S'), 'Section 02 must reference Stencil Palette and primary .coral Save (Ctrl/Cmd+S)');

  // Syntax fix in Hero and Section 02 PR diff
  const homeHtml = await page.content();
  assert.equal(/constraint:\s*node dlq below node worker/.test(homeHtml), false, 'Stale constraint: syntax must be removed');
  const constraintMatches = homeHtml.match(/constraint dlq_below: node dlq below node worker/g) ?? [];
  assert.equal(constraintMatches.length, 2, 'Hero and PR diff must both contain valid constraint dlq_below syntax');

  // Split-handle ARIA attributes
  assert.equal(await page.locator('#hero-split-handle').getAttribute('aria-valuemin'), '24');
  assert.equal(await page.locator('#hero-split-handle').getAttribute('aria-valuemax'), '68');
  assert.equal(await page.locator('#hero-split-handle').getAttribute('aria-valuenow'), '47');
  assert.equal(await page.locator('#surface-split-handle').getAttribute('aria-valuenow'), '46');

  // Existing 7 checks on /
  const archImgOk = await page.locator('#surface-render img').evaluate((img) => img.complete && img.naturalWidth > 0);
  assert.equal(archImgOk, true, 'Architecture Anemone SVG should load');

  await page.click('[data-surface="sequence"]');
  await page.waitForTimeout(100);
  const seqImgOk = await page.locator('#surface-render img').evaluate((img) => img.complete && img.naturalWidth > 0);
  assert.equal(seqImgOk, true, 'UML Sequence hifi SVG should load');

  await page.click('[data-surface="flowchart"]');
  await page.waitForTimeout(100);
  const flowImgOk = await page.locator('#surface-render img').evaluate((img) => img.complete && img.naturalWidth > 0);
  assert.equal(flowImgOk, true, 'Flowchart lowfi SVG should load');

  await page.click('[data-surface="ascii"]');
  const asciiTxt = await page.locator('#surface-render .ascii-preview').textContent();
  assert.ok(asciiTxt.includes('Orders API'), 'Code-Comment ASCII tab should render');

  // Zero vertical jump when adding dead-letter queue
  await page.evaluate(() => window.scrollTo(0, 0));
  const hBefore = (await page.locator('.paper-sheet').boundingBox()).height;
  await page.click('#demo-toggle-btn');
  await page.waitForTimeout(150);
  const hAfter = (await page.locator('.paper-sheet').boundingBox()).height;
  assert.equal(hBefore, hAfter, 'Hero editor height must not jump when adding dead-letter queue');
  await page.click('#demo-toggle-btn');
  await page.waitForTimeout(150);

  // Mouse drag + clamping
  const box1 = await page.locator('#node-client').boundingBox();
  await page.mouse.move(box1.x + box1.width / 2, box1.y + box1.height / 2);
  await page.mouse.down();
  await page.mouse.move(box1.x - 400, box1.y - 400, { steps: 4 });
  await page.mouse.up();
  assert.equal((await page.locator('[data-pin-edit="client"]').textContent()).trim(), '@ (8, 8) pinned');

  // Keyboard arrow nudging on Orders API
  await page.locator('#node-api').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  assert.equal((await page.locator('[data-pin-edit="api"]').textContent()).trim(), '@ (186, 82) pinned');

  // Unpin Worker -> reflow
  const workerEdit = page.locator('[data-pin-edit="worker"]');
  await workerEdit.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  await workerEdit.blur();
  assert.equal(await page.locator('[data-node-row="worker"] .code-decl').textContent(), 'worker service as "Worker"');
  const beforeWorker = await page.locator('#node-worker').getAttribute('transform');
  const beforeApi = await page.locator('#node-api').getAttribute('transform');
  await page.click('#demo-toggle-btn');
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#node-api').getAttribute('transform'), beforeApi, 'Pinned node stays put');
  assert.notEqual(await page.locator('#node-worker').getAttribute('transform'), beforeWorker, 'Unpinned node reflows');

  // Split-pane dividers + live aria-valuenow updates
  const heroW0 = (await page.locator('.split-grid .code-pane').boundingBox()).width;
  const heroH = await page.locator('#hero-split-handle').boundingBox();
  await page.mouse.move(heroH.x + heroH.width / 2, heroH.y + heroH.height / 2);
  await page.mouse.down();
  await page.mouse.move(heroH.x + heroH.width / 2 + 80, heroH.y + heroH.height / 2, { steps: 5 });
  await page.mouse.up();
  assert.ok((await page.locator('.split-grid .code-pane').boundingBox()).width > heroW0 + 60);
  assert.notEqual(await page.locator('#hero-split-handle').getAttribute('aria-valuenow'), '47');

  await page.locator('#surfaces').scrollIntoViewIfNeeded();
  const surfW0 = (await page.locator('#surface-code').boundingBox()).width;
  const surfH = await page.locator('#surface-split-handle').boundingBox();
  await page.mouse.move(surfH.x + surfH.width / 2, surfH.y + surfH.height / 2);
  await page.mouse.down();
  await page.mouse.move(surfH.x + surfH.width / 2 + 80, surfH.y + surfH.height / 2, { steps: 5 });
  await page.mouse.up();
  assert.ok((await page.locator('#surface-code').boundingBox()).width > surfW0 + 60);
  assert.notEqual(await page.locator('#surface-split-handle').getAttribute('aria-valuenow'), '46');

  // Mermaid comparison tabs match CLI-generated .coral outputs and diagnostics
  assert.equal(
    await page.locator('#mmd-in').textContent(),
    GENERATED_MERMAID_SAMPLES.flowchart.input,
    'Initial #mmd-in must match GENERATED_MERMAID_SAMPLES.flowchart.input',
  );
  assert.equal(
    await page.locator('#mmd-out').textContent(),
    GENERATED_MERMAID_SAMPLES.flowchart.output,
    'Initial #mmd-out must match GENERATED_MERMAID_SAMPLES.flowchart.output',
  );
  const initialStatus = await page.locator('#mmd-status').textContent();
  assert.ok(
    initialStatus.includes(GENERATED_MERMAID_SAMPLES.flowchart.targetLabel)
      && initialStatus.includes(GENERATED_MERMAID_SAMPLES.flowchart.diagnosticSummary),
    'Initial #mmd-status must report flowchart CLI target and diagnostic summary',
  );

  for (const key of ['flowchart', 'sequence', 'erd', 'state']) {
    const sample = GENERATED_MERMAID_SAMPLES[key];
    await page.click(`[data-mmd="${key}"]`);
    assert.equal(
      await page.locator('#mmd-in').textContent(),
      sample.input,
      `Mermaid tab ${key} input must match GENERATED_MERMAID_SAMPLES.${key}.input`,
    );
    const out = await page.locator('#mmd-out').textContent();
    assert.equal(out, sample.output, `Mermaid tab ${key} output must match GENERATED_MERMAID_SAMPLES.${key}.output`);
    assert.ok(out.includes('@diagram'), `Mermaid tab ${key} must include @diagram header`);
    assert.ok(out.includes(sample.targetLabel), `Mermaid tab ${key} must include ${sample.targetLabel}`);
    assert.ok(out.trim().split('\n').length >= 4, `Mermaid tab ${key} must render clean multi-line .coral output`);
    const status = await page.locator('#mmd-status').textContent();
    assert.ok(
      status.includes(sample.targetLabel) && status.includes(sample.diagnosticSummary),
      `Mermaid tab ${key} status must match targetLabel and diagnosticSummary`,
    );
  }

  // === ROUTE 2: /embed/mcp/ ===
  await page.goto(`${url}/embed/mcp/`, { waitUntil: 'networkidle' });
  const mcpText = await page.locator('main').innerText();
  assert.ok(mcpText.includes('Apache-2.0') && mcpText.includes('LFM Open License v1.0'), '/embed/mcp/ must separate Apache-2.0 and LFM v1.0');
  assert.ok(mcpText.includes('Order Worker') && mcpText.includes('Idempotency Cache'), '/embed/mcp/ Stage 2 must include all 5 nodes');

  const stage3ImgOk = await page.locator('#mcp-stage3-svg').evaluate((img) => img.complete && img.naturalWidth > 0);
  assert.equal(stage3ImgOk, true, '/embed/mcp/ Stage 3 5-node SVG must load');
  const stage3SvgRes = await page.locator('#mcp-stage3-svg').evaluate(async (img) => {
    const res = await fetch(img.src);
    return res.text();
  });
  for (const label of ['Web App', 'Orders API', 'Orders DB', 'Order', 'Worker', 'Idempotency', 'Cache']) {
    assert.ok(stage3SvgRes.includes(label), `Stage 3 SVG must include "${label}"`);
  }
  const keptRowHasRedBg = await page.locator('[data-mcp-kept-pin]').first().evaluate((el) => {
    const bg = getComputedStyle(el).backgroundColor;
    return bg.includes('255, 235') || bg.includes('254, 226') || el.classList.contains('diff-del');
  });
  assert.equal(keptRowHasRedBg, false, 'Kept pinned lines must NOT use red deletion styling');

  for (const tool of [
    'coral_validate',
    'coral_check_conformance',
    'coral_layout',
    'coral_render',
    'coral_convert',
    'coral_explain',
    'coral_generate',
  ]) {
    await page.click(`[data-mcp-tool="${tool}"]`);
    const payload = await page.locator('#mcp-tool-response').textContent();
    assert.ok(payload.length > 20, `${tool} inspector panel must render`);
    if (tool === 'coral_convert') {
      assert.ok(payload.includes('mcp.coral028.writer.unavailable'), 'coral_convert must document writer refusal code');
      const noteText = await page.locator('#mcp-tool-note').textContent();
      assert.ok(noteText.includes('mermaid.diagram.unsupported'), 'coral_convert must document unsupported Mermaid code');
    }
    if (tool === 'coral_generate') {
      const toolMeta = await page.locator('#mcp-tool-note').textContent();
      assert.ok(/heuristic/i.test(toolMeta), 'coral_generate must note deterministic heuristics');
    }
  }

  // === ROUTE 3: /learn/spatial-intent/ ===
  await page.goto(`${url}/learn/spatial-intent/`, { waitUntil: 'networkidle' });
  const learnText = await page.locator('main').innerText();
  for (const token of [
    '96.91/100',
    '68.80',
    '67.15',
    '34.43',
    '0.2.14',
    'anemone',
    'hifi',
    'libavoided-js',
    'Graphviz DOT',
    'dot -Tsvg',
    'PlantUML 1.2026.10',
    'NormalizedDiagram0211',
    'bm01',
    'bm12',
    'without manual tuning',
    'excludes sequence, class, and state',
  ]) {
    assert.ok(learnText.includes(token), `/learn/spatial-intent/ must include grounded benchmark token "${token}"`);
  }
  assert.ok(learnText.includes('render.capability.route') && learnText.includes('passes through node') && learnText.includes('layout.route.invalid'), 'Penetration refusal diagnostic must be shown');

  const expectedStyles = { architecture: 'anemone', flowchart: 'lowfi', sequence: 'hifi' };
  for (const notation of ['architecture', 'flowchart', 'sequence']) {
    await page.click(`[data-spatial-notation="${notation}"]`);
    await page.click('[data-spatial-mode="svg"]');
    await page.waitForFunction(() => {
      const img = document.querySelector('#spatial-preview img');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    const imgOk = await page.locator('#spatial-preview img').evaluate((img) => img.complete && img.naturalWidth > 0);
    assert.equal(imgOk, true, `/learn/spatial-intent/ SVG mode for ${notation} must load`);
    const cliText = await page.locator('#spatial-cli-cmd').textContent();
    assert.ok(cliText.includes(`--style ${expectedStyles[notation]}`), `CLI readout for ${notation} must match --style ${expectedStyles[notation]}`);

    await page.click('[data-spatial-mode="comment"]');
    const commentTxt = await page.locator('#spatial-preview pre').textContent();
    assert.ok(commentTxt.startsWith('// '), `/learn/spatial-intent/ comment ASCII for ${notation} must render`);

    await page.click('[data-spatial-mode="ascii"]');
    const docTxt = await page.locator('#spatial-preview pre').textContent();
    assert.ok(docTxt.includes('Page 1 of 1'), `/learn/spatial-intent/ document ASCII for ${notation} must render`);
  }

  // === ROUTE 4: /compare/ ===
  await page.goto(`${url}/compare/`, { waitUntil: 'networkidle' });
  const compareText = await page.locator('main').innerText();
  for (const competitor of ['Mermaid', 'D2', 'Excalidraw', 'Eraser', 'LikeC4']) {
    assert.ok(compareText.includes(competitor), `/compare/ must include ${competitor}`);
  }
  for (const token of [
    'Mermaid Chart',
    '0.2.14',
    '96.91/100',
    '68.80',
    '67.15',
    '34.43',
    'Graphviz DOT',
    'dot -Tsvg',
    'PlantUML 1.2026.10',
    'NormalizedDiagram0211',
    'bm01',
    'bm12',
    'without manual tuning',
    'excludes sequence, class, and state',
  ]) {
    assert.ok(compareText.includes(token), `/compare/ must include grounded benchmark/competitor token "${token}"`);
  }
  assert.ok(compareText.includes('Flowchart') && compareText.includes('Sequence'), '/compare/ must describe 0.2.20 Top-5 Mermaid transpilation');
  await page.click('[data-compare-diff="excalidraw"]');
  assert.ok((await page.locator('#compare-diff-body').textContent()).includes('versionNonce'));

  // === ROUTE 5: /examples/ ===
  await page.goto(`${url}/examples/`, { waitUntil: 'networkidle' });
  const examplesMainText = await page.locator('main').innerText();
  assert.ok(examplesMainText.includes('Stencil Palette') && examplesMainText.includes('Ctrl/Cmd+S'), '/examples/ must reference Stencil Palette and primary .coral Save (Ctrl/Cmd+S)');
  const cardCount = await page.locator('[data-example-card]').count();
  assert.equal(cardCount, ACTIVE_CATALOG_IDS.length, `/examples/ must render all ${ACTIVE_CATALOG_IDS.length} active catalog cards`);
  const cardIds = await page.locator('[data-example-card]').evaluateAll((els) => els.map((el) => el.dataset.exampleCard));
  for (const id of ACTIVE_CATALOG_IDS) {
    assert.ok(cardIds.includes(id), `/examples/ missing active catalog ID: ${id}`);
  }
  assert.equal(cardIds.includes('erd'), false, 'Retired erd ID must not appear');

  const cardImgsOk = await page.locator('[data-example-card] img').evaluateAll((imgs) =>
    imgs.every((img) => img.complete && img.naturalWidth > 0),
  );
  assert.equal(cardImgsOk, true, `All ${ACTIVE_CATALOG_IDS.length} catalog card SVGs must load`);

  const orderServiceSvgText = await page.locator('[data-example-card="order-service"] img').evaluate(async (img) => {
    const res = await fetch(img.src);
    return res.text();
  });
  for (const label of ['Web app', 'Orders API', 'Orders', 'Order', 'worker']) {
    assert.ok(orderServiceSvgText.includes(label), `order-service preview SVG must include "${label}"`);
  }

  const orderServiceSource = await page.locator('[data-example-card="order-service"] [data-source-drawer] pre').textContent();
  assert.ok(orderServiceSource.includes('@coralVersion "0.2.14"'), 'order-service copyable source must include @coralVersion "0.2.14"');
  assert.ok(orderServiceSource.includes('// dlq'), 'order-service copyable source must include commented // dlq lines');

  const exampleLinks = await page.locator('[data-example-card] a[data-editor-example]').evaluateAll((els) =>
    els.map((el) => ({ id: el.dataset.editorExample, href: el.href })),
  );
  assert.equal(exampleLinks.length, ACTIVE_CATALOG_IDS.length, `All ${ACTIVE_CATALOG_IDS.length} cards must have Open in Coral links`);
  for (const link of exampleLinks) {
    assert.equal(link.href, `${EXPECTED_EDITOR_ORIGIN}?example=${link.id}&catalog=1.0.0`);
  }

  const mermaidEntryHrefs = await page.locator('a[data-editor-entry="mermaid-paste"]').evaluateAll((els) =>
    els.map((el) => ({ attr: el.getAttribute('href'), resolved: el.href })),
  );
  assert.ok(mermaidEntryHrefs.length >= 1, '/examples/ must include Paste Mermaid CTA');
  for (const item of mermaidEntryHrefs) {
    assert.ok(item.attr.includes('entry=mermaid-paste'), 'Paste Mermaid CTA must include ?entry=mermaid-paste');
    assert.ok(item.resolved.startsWith(`${EXPECTED_EDITOR_ORIGIN}?entry=mermaid-paste`), 'Paste Mermaid CTA must use configured editor origin');
  }

  // Test mobile drawer & desktop Chrome notice on <800px
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(80);
  const mobileNoticeVisible = await page.locator('[data-mobile-workbench-notice]').isVisible();
  assert.equal(mobileNoticeVisible, true, 'Mobile <800px must show desktop Chrome workbench notice');
  const firstDrawerToggle = page.locator('[data-example-card="order-service"] [data-toggle-source]');
  await firstDrawerToggle.click();
  const drawerVisible = await page.locator('[data-example-card="order-service"] [data-source-drawer]').isVisible();
  assert.equal(drawerVisible, true, 'Mobile source drawer must toggle open cleanly');

  console.log('website/dist 5-route MPA, zero-CDN, a11y, and interactive smoke suite passed.');
} finally {
  await browser.close();
  server.close();
}
