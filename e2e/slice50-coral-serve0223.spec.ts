import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const cliEntry = resolve('packages/render/dist/cli.js');

const INITIAL_CORAL = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'api service as "API"',
  'db database as "Database"',
  'api -> db [reads]',
  '',
].join('\n');

interface SpawnedWorkbench {
  readonly url: string;
  readonly port: number;
  readonly stop: () => Promise<void>;
}

async function startCoralServe(targetPath: string): Promise<SpawnedWorkbench> {
  const child: ChildProcess = spawn(
    process.execPath,
    [cliEntry, 'serve', '--no-open', '--port', '0', targetPath],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env },
    },
  );

  let stdout = '';
  let stderr = '';

  const stop = async (): Promise<void> => {
    if (child.exitCode !== null || child.killed) return;
    await new Promise<void>((resolveStop) => {
      const killer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
        resolveStop();
      }, 3000);
      child.once('exit', () => {
        clearTimeout(killer);
        resolveStop();
      });
      try {
        child.kill('SIGTERM');
      } catch {
        clearTimeout(killer);
        resolveStop();
      }
    });
  };

  try {
    const match = await new Promise<RegExpMatchArray>((resolveStart, rejectStart) => {
      const timer = setTimeout(() => {
        rejectStart(new Error(`Timed out starting coral serve.\nstdout: ${stdout}\nstderr: ${stderr}`));
      }, 15_000);

      const onData = (chunk: Buffer) => {
        stdout += chunk.toString('utf8');
        const found = stdout.match(/http:\/\/127\.0\.0\.1:(\d+)\//);
        if (found) {
          clearTimeout(timer);
          child.stdout?.off('data', onData);
          resolveStart(found);
        }
      };

      child.stdout?.on('data', onData);
      child.stderr?.on('data', (chunk: Buffer) => {
        stderr += chunk.toString('utf8');
      });
      child.once('exit', (code) => {
        clearTimeout(timer);
        rejectStart(new Error(`coral serve exited early (${code}).\nstdout: ${stdout}\nstderr: ${stderr}`));
      });
    });

    const port = Number(match[1]);
    return {
      url: `http://127.0.0.1:${port}/`,
      port,
      stop,
    };
  } catch (error) {
    await stop();
    throw error;
  }
}

test.describe('Slice 50 coral serve local offline workbench', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('renders offline with zero external requests, live-reloads disk edits, saves back, and resolves conflicts safely', async ({ page }) => {
    const tmpDir = await mkdtemp(join(tmpdir(), 'coral-serve-e2e-'));
    const tmpFile = join(tmpDir, 'diagram.coral');
    await writeFile(tmpFile, INITIAL_CORAL, 'utf8');

    const workbench = await startCoralServe(tmpFile);
    const requestUrls: string[] = [];
    page.on('request', (req) => {
      requestUrls.push(req.url());
    });

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(workbench.url);

      const source = page.getByTestId('workbench-source');
      const preview = page.getByTestId('workbench-preview');
      const dirtyStatus = page.getByTestId('workbench-dirty-status');
      const sseStatus = page.getByTestId('workbench-sse-status');
      const conflictBanner = page.getByTestId('workbench-conflict-banner');

      // 1. Initial load: editor matches file, SSE is live, ShadowRoot contains rendered SVG
      await expect(source).toHaveValue(INITIAL_CORAL);
      await expect(sseStatus).toHaveText('Live');
      await expect(dirtyStatus).toHaveText('Saved');
      await expect.poll(async () =>
        preview.evaluate((host) =>
          (host.shadowRoot?.querySelector('svg')?.textContent ?? '').replace(/\s+/g, ' '),
        ),
      ).toContain('Database');

      // 2. External disk edit -> live reload updates editor text and ShadowRoot SVG automatically
      const externalUpdate = INITIAL_CORAL.replace('"Database"', '"Primary Store"');
      await writeFile(tmpFile, externalUpdate, 'utf8');
      await expect(source).toHaveValue(externalUpdate, { timeout: 5000 });
      await expect.poll(async () =>
        preview.evaluate((host) =>
          (host.shadowRoot?.querySelector('svg')?.textContent ?? '').replace(/\s+/g, ' '),
        ),
      ).toContain('Primary Store');

      // 3. Edit in browser and save via Ctrl+S -> disk file equals new source
      const browserEdited = externalUpdate.replace('"API"', '"Orders API"');
      await source.fill(browserEdited);
      await expect(dirtyStatus).toHaveText('Unsaved');
      await source.press('Control+s');
      await expect(dirtyStatus).toHaveText('Saved', { timeout: 5000 });
      expect(await readFile(tmpFile, 'utf8')).toBe(browserEdited);
      await expect.poll(async () =>
        preview.evaluate((host) =>
          (host.shadowRoot?.querySelector('svg')?.textContent ?? '').replace(/\s+/g, ' '),
        ),
      ).toContain('Orders API');

      // 4. Conflict scenario A (Reload from disk): unsaved browser edit + external disk edit
      const unsavedEditA = browserEdited.replace('"Orders API"', '"Unsaved Local Draft"');
      await source.fill(unsavedEditA);
      await expect(dirtyStatus).toHaveText('Unsaved');

      const externalConflictA = browserEdited.replace('"Primary Store"', '"External Disk Edit"');
      await writeFile(tmpFile, externalConflictA, 'utf8');

      await expect(conflictBanner).toBeVisible({ timeout: 5000 });
      // Must NOT silently clobber user's unsaved edit
      await expect(source).toHaveValue(unsavedEditA);

      await page.getByTestId('workbench-conflict-reload').click();
      await expect(conflictBanner).toBeHidden();
      await expect(source).toHaveValue(externalConflictA);
      await expect(dirtyStatus).toHaveText('Saved');
      await expect.poll(async () =>
        preview.evaluate((host) =>
          (host.shadowRoot?.querySelector('svg')?.textContent ?? '').replace(/\s+/g, ' '),
        ),
      ).toContain('External Disk Edit');

      // 5. Conflict scenario B (Overwrite disk): unsaved browser edit + external disk edit -> Overwrite
      const unsavedEditB = externalConflictA.replace('"Orders API"', '"Browser Wins API"');
      await source.fill(unsavedEditB);
      await expect(dirtyStatus).toHaveText('Unsaved');

      const externalConflictB = externalConflictA.replace('"External Disk Edit"', '"Stale Disk Edit"');
      await writeFile(tmpFile, externalConflictB, 'utf8');

      await expect(conflictBanner).toBeVisible({ timeout: 5000 });
      await expect(source).toHaveValue(unsavedEditB);

      await page.getByTestId('workbench-conflict-overwrite').click();
      await expect(conflictBanner).toBeHidden();
      await expect(dirtyStatus).toHaveText('Saved');
      expect(await readFile(tmpFile, 'utf8')).toBe(unsavedEditB);

      // 6. Diagnostics hint & local autocomplete check
      const typoSource = unsavedEditB.replace('api service', 'api servce');
      await source.fill(typoSource);
      await expect(page.getByTestId('workbench-diagnostics')).toContainText('service', { timeout: 5000 });

      await source.click();
      await source.press('Control+Space');
      await expect(page.getByTestId('workbench-autocomplete')).toBeVisible({ timeout: 5000 });
      await source.press('Escape');
      await expect(page.getByTestId('workbench-autocomplete')).toBeHidden();

      // 7. Verify ZERO external network requests (strictly loopback origin or data:)
      const originPrefix = `http://127.0.0.1:${workbench.port}/`;
      expect(requestUrls.length).toBeGreaterThan(0);
      for (const reqUrl of requestUrls) {
        const isLocal = reqUrl.startsWith(originPrefix) || reqUrl.startsWith('data:');
        expect(isLocal, `Unexpected external request: ${reqUrl}`).toBe(true);
      }
    } finally {
      await workbench.stop();
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test('opens CRLF .coral files as Saved, live-reloads external CRLF edits cleanly, and preserves CRLF on save', async ({ page }) => {
    const tmpDir = await mkdtemp(join(tmpdir(), 'coral-serve-crlf-e2e-'));
    const tmpFile = join(tmpDir, 'windows.coral');
    const crlfInitial = INITIAL_CORAL.replace(/\n/g, '\r\n');
    await writeFile(tmpFile, crlfInitial, 'utf8');

    const workbench = await startCoralServe(tmpFile);
    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(workbench.url);

      const source = page.getByTestId('workbench-source');
      const dirtyStatus = page.getByTestId('workbench-dirty-status');
      const sseStatus = page.getByTestId('workbench-sse-status');
      const conflictBanner = page.getByTestId('workbench-conflict-banner');
      const preview = page.getByTestId('workbench-preview');

      // 1. CRLF file MUST open as Saved (not false-dirty Unsaved!)
      await expect(source).toHaveValue(INITIAL_CORAL);
      await expect(sseStatus).toHaveText('Live');
      await expect(dirtyStatus).toHaveText('Saved');
      await expect(conflictBanner).toBeHidden();

      // 2. External CRLF disk edit MUST live-reload cleanly without conflict banner
      const crlfExternal = INITIAL_CORAL.replace('"Database"', '"Windows DB"').replace(/\n/g, '\r\n');
      await writeFile(tmpFile, crlfExternal, 'utf8');
      await expect(source).toHaveValue(INITIAL_CORAL.replace('"Database"', '"Windows DB"'), { timeout: 5000 });
      await expect(dirtyStatus).toHaveText('Saved');
      await expect(conflictBanner).toBeHidden();
      await expect.poll(async () =>
        preview.evaluate((host) =>
          (host.shadowRoot?.querySelector('svg')?.textContent ?? '').replace(/\s+/g, ' '),
        ),
      ).toContain('Windows DB');

      // 3. Edit in browser and save -> MUST preserve CRLF line endings on disk
      const editedLf = INITIAL_CORAL
        .replace('"API"', '"Win API"')
        .replace('"Database"', '"Windows DB"');
      await source.fill(editedLf);
      await expect(dirtyStatus).toHaveText('Unsaved');
      await source.press('Control+s');
      await expect(dirtyStatus).toHaveText('Saved', { timeout: 5000 });

      const diskBytes = await readFile(tmpFile, 'utf8');
      expect(diskBytes).toBe(editedLf.replace(/\n/g, '\r\n'));
      expect(diskBytes).toContain('\r\n');
      expect(diskBytes.replace(/\r\n/g, '')).not.toContain('\n');
    } finally {
      await workbench.stop();
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
