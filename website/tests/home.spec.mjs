import assert from 'node:assert/strict';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, '..', 'dist');

if (!existsSync(join(distDir, 'index.html'))) {
  throw new Error(`Missing built site at ${distDir}. Run "npm run build" first.`);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

function startStaticServer(root) {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const abs = normalize(join(root, rel));
      if (!abs.startsWith(root) || !existsSync(abs) || statSync(abs).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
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

const { server, url } = await startStaticServer(distDir);
const browser = await chromium.launch();

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(200);

  // 1. Verify all 3 generated SVG assets load cleanly (status 200 & naturalWidth > 0)
  const archImgOk = await page.locator('#surface-render img').evaluate((img) => img.complete && img.naturalWidth > 0);
  assert.equal(archImgOk, true, 'Architecture Anemone SVG should load');

  await page.click('[data-surface="sequence"]');
  await page.waitForTimeout(150);
  const seqImgOk = await page.locator('#surface-render img').evaluate((img) => img.complete && img.naturalWidth > 0);
  assert.equal(seqImgOk, true, 'UML Sequence hifi SVG should load');

  await page.click('[data-surface="flowchart"]');
  await page.waitForTimeout(150);
  const flowImgOk = await page.locator('#surface-render img').evaluate((img) => img.complete && img.naturalWidth > 0);
  assert.equal(flowImgOk, true, 'Flowchart lowfi SVG should load');

  await page.click('[data-surface="ascii"]');
  const asciiTxt = await page.locator('#surface-render .ascii-preview').textContent();
  assert.ok(asciiTxt.includes('Orders API'), 'Code-Comment ASCII tab should render');

  // 2. Zero vertical jump when clicking "+ Add dead-letter queue"
  await page.evaluate(() => window.scrollTo(0, 0));
  const hBefore = (await page.locator('.paper-sheet').boundingBox()).height;
  await page.click('#demo-toggle-btn');
  await page.waitForTimeout(200);
  const hAfter = (await page.locator('.paper-sheet').boundingBox()).height;
  assert.equal(hBefore, hAfter, 'Hero editor height must not jump when adding dead-letter queue');
  await page.click('#demo-toggle-btn');
  await page.waitForTimeout(150);

  // 3. Mouse drag + strict canvas boundary clamping on Web App
  const box1 = await page.locator('#node-client').boundingBox();
  await page.mouse.move(box1.x + box1.width / 2, box1.y + box1.height / 2);
  await page.mouse.down();
  await page.mouse.move(box1.x - 400, box1.y - 400, { steps: 4 });
  await page.mouse.up();
  assert.equal((await page.locator('[data-pin-edit="client"]').textContent()).trim(), '@ (8, 8) pinned');

  // 4. Keyboard arrow nudging on Orders API
  await page.locator('#node-api').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  assert.equal((await page.locator('[data-pin-edit="api"]').textContent()).trim(), '@ (186, 82) pinned');

  // 5. Delete (x, y) on Worker without deleting row -> unpinned Worker moves on reflow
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

  // 6. Sliding split-pane dividers (Hero & Section 01)
  const heroW0 = (await page.locator('.split-grid .code-pane').boundingBox()).width;
  const heroH = await page.locator('#hero-split-handle').boundingBox();
  await page.mouse.move(heroH.x + heroH.width / 2, heroH.y + heroH.height / 2);
  await page.mouse.down();
  await page.mouse.move(heroH.x + heroH.width / 2 + 80, heroH.y + heroH.height / 2, { steps: 5 });
  await page.mouse.up();
  assert.ok((await page.locator('.split-grid .code-pane').boundingBox()).width > heroW0 + 60);

  await page.locator('#surfaces').scrollIntoViewIfNeeded();
  const surfW0 = (await page.locator('#surface-code').boundingBox()).width;
  const surfH = await page.locator('#surface-split-handle').boundingBox();
  await page.mouse.move(surfH.x + surfH.width / 2, surfH.y + surfH.height / 2);
  await page.mouse.down();
  await page.mouse.move(surfH.x + surfH.width / 2 + 80, surfH.y + surfH.height / 2, { steps: 5 });
  await page.mouse.up();
  assert.ok((await page.locator('#surface-code').boundingBox()).width > surfW0 + 60);

  // 7. Mermaid comparison tabs show headerless .coral
  for (const key of ['flowchart', 'sequence', 'erd', 'state']) {
    await page.click(`[data-mmd="${key}"]`);
    const out = await page.locator('#mmd-out').textContent();
    assert.equal(/@coralVersion|@diagram/.test(out), false, `Mermaid tab ${key} must omit Coral headers`);
  }

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  console.log('website/dist smoke test passed (all 7 checks green).');
} finally {
  await browser.close();
  server.close();
}
