import { describe, expect, it, vi } from 'vitest';
import {
  buildCliRenderCommand,
  deriveCoralFilename,
  saveCoralSourceFile,
  type CoralFileHandle,
  type CoralSaveHostBridge,
} from '../src/fileSave0220';

describe('Workstream A: fileSave0220 pure helpers', () => {
  describe('deriveCoralFilename', () => {
    it('preserves sanitized opened .coral basename when not synthetic Untitled Diagram.coral', () => {
      expect(deriveCoralFilename('Ignored Name', 'orders-api.coral')).toBe('orders-api.coral');
      expect(deriveCoralFilename('Ignored Name', '/tmp/sub/My_Service.CORAL')).toBe('My_Service.coral');
      expect(deriveCoralFilename('Ignored Name', 'C:\\repo\\sub\\flow\u0007.coral')).toBe('flow.coral');
    });

    it('ignores synthetic Untitled Diagram.coral and non-.coral opened filenames', () => {
      expect(deriveCoralFilename('Payments Flow', 'Untitled Diagram.coral')).toBe('payments-flow.coral');
      expect(deriveCoralFilename('Payments Flow', 'legacy.coral.json')).toBe('payments-flow.coral');
      expect(deriveCoralFilename('Payments Flow', 'imported.mmd')).toBe('payments-flow.coral');
      expect(deriveCoralFilename('', null)).toBe('diagram.coral');
    });

    it.each(['con', 'PRN', 'aux', 'NUL', 'com1', 'COM9', 'lpt1', 'LPT9'])(
      'guards Windows reserved device stem "%s"',
      (stem) => {
        expect(deriveCoralFilename(stem)).toBe(`diagram-${stem.toLowerCase()}.coral`);
      },
    );
  });

  describe('saveCoralSourceFile', () => {
    function createHandle(name = 'arch.coral') {
      const writes: string[] = [];
      let closed = 0;
      const handle: CoralFileHandle = {
        name,
        async createWritable() {
          return {
            async write(text: string) {
              writes.push(text);
            },
            async close() {
              closed += 1;
            },
          };
        },
      };
      return { handle, writes, getClosed: () => closed };
    }

    it('reuses activeFileHandle directly without opening picker when !forcePicker', async () => {
      const { handle, writes, getClosed } = createHandle('service.coral');
      const showSaveFilePicker = vi.fn();
      const downloadBlob = vi.fn();
      const bridge: CoralSaveHostBridge = {
        showSaveFilePicker,
        isWebDriver: () => false,
        downloadBlob,
      };

      const outcome = await saveCoralSourceFile('@diagram architecture\n', 'service.coral', {
        activeFileHandle: handle,
        forcePicker: false,
        bridge,
      });

      expect(outcome).toEqual({
        saved: true,
        method: 'fs-write',
        handle,
        filename: 'service.coral',
      });
      expect(writes).toEqual(['@diagram architecture\n']);
      expect(getClosed()).toBe(1);
      expect(showSaveFilePicker).not.toHaveBeenCalled();
      expect(downloadBlob).not.toHaveBeenCalled();
    });

    it('cancels cleanly on AbortError from existing handle without Blob fallback', async () => {
      const abortErr = new DOMException('Aborted', 'AbortError');
      const handle: CoralFileHandle = {
        name: 'service.coral',
        async createWritable() {
          throw abortErr;
        },
      };
      const downloadBlob = vi.fn();
      const outcome = await saveCoralSourceFile('@diagram architecture\n', 'service.coral', {
        activeFileHandle: handle,
        bridge: { isWebDriver: () => false, downloadBlob },
      });

      expect(outcome).toEqual({
        saved: false,
        cancelled: true,
        handle,
      });
      expect(downloadBlob).not.toHaveBeenCalled();
    });

    it('falls back to .coral Blob and clears stale handle on NotAllowedError/SecurityError', async () => {
      const secErr = new DOMException('Permission denied', 'NotAllowedError');
      const staleHandle: CoralFileHandle = {
        name: 'stale.coral',
        async createWritable() {
          throw secErr;
        },
      };
      const downloadBlob = vi.fn();
      const outcome = await saveCoralSourceFile('@diagram architecture\n', 'stale.coral', {
        activeFileHandle: staleHandle,
        bridge: { isWebDriver: () => false, downloadBlob },
      });

      expect(outcome).toEqual({
        saved: true,
        method: 'blob-fallback',
        handle: null,
        filename: 'stale.coral',
        fallbackReason: 'handle-error',
      });
      expect(downloadBlob).toHaveBeenCalledWith(
        '@diagram architecture\n',
        'stale.coral',
        'text/plain;charset=utf-8',
      );
    });

    it('uses showSaveFilePicker when eligible and !isWebDriver(), supporting forcePicker and AbortError', async () => {
      const existing = createHandle('old.coral');
      const picked = createHandle('new.coral');
      const downloadBlob = vi.fn();
      const showSaveFilePicker = vi
        .fn()
        .mockRejectedValueOnce(new DOMException('User cancelled', 'AbortError'))
        .mockResolvedValueOnce(picked.handle);

      const bridge: CoralSaveHostBridge = {
        showSaveFilePicker,
        isWebDriver: () => false,
        downloadBlob,
      };

      const cancelled = await saveCoralSourceFile('draft', 'old.coral', {
        activeFileHandle: existing.handle,
        forcePicker: true,
        bridge,
      });
      expect(cancelled).toEqual({
        saved: false,
        cancelled: true,
        handle: existing.handle,
      });
      expect(downloadBlob).not.toHaveBeenCalled();

      const saved = await saveCoralSourceFile('draft', 'new.coral', {
        activeFileHandle: existing.handle,
        forcePicker: true,
        bridge,
      });
      expect(saved).toEqual({
        saved: true,
        method: 'fs-picker',
        handle: picked.handle,
        filename: 'new.coral',
      });
      expect(showSaveFilePicker).toHaveBeenLastCalledWith({
        suggestedName: 'new.coral',
        types: [{ description: 'Coral Source', accept: { 'text/plain': ['.coral'] } }],
      });
      expect(picked.writes).toEqual(['draft']);
      expect(picked.getClosed()).toBe(1);
    });

    it('falls back to .coral Blob on picker SecurityError and under navigator.webdriver', async () => {
      const downloadBlob = vi.fn();
      const secPicker = vi.fn().mockRejectedValue(new DOMException('Blocked', 'SecurityError'));
      const secOutcome = await saveCoralSourceFile('src', 'arch.coral', {
        bridge: {
          showSaveFilePicker: secPicker,
          isWebDriver: () => false,
          downloadBlob,
        },
      });
      expect(secOutcome).toEqual({
        saved: true,
        method: 'blob-fallback',
        handle: null,
        filename: 'arch.coral',
        fallbackReason: 'picker-error',
      });

      const wdPicker = vi.fn();
      const wdOutcome = await saveCoralSourceFile('src', 'arch.coral', {
        bridge: {
          showSaveFilePicker: wdPicker,
          isWebDriver: () => true,
          downloadBlob,
        },
      });
      expect(wdPicker).not.toHaveBeenCalled();
      expect(wdOutcome).toEqual({
        saved: true,
        method: 'blob',
        handle: null,
        filename: 'arch.coral',
      });
      expect(downloadBlob).toHaveBeenLastCalledWith('src', 'arch.coral', 'text/plain;charset=utf-8');
    });

    it('aborts opened writable stream when write rejects and falls back to Blob download', async () => {
      const abort = vi.fn().mockResolvedValue(undefined);
      const downloadBlob = vi.fn();
      const handle: CoralFileHandle = {
        name: 'broken.coral',
        async createWritable() {
          return {
            async write() {
              throw new Error('disk full');
            },
            async close() {},
            abort,
          };
        },
      };
      const outcome = await saveCoralSourceFile('src', 'broken.coral', {
        activeFileHandle: handle,
        bridge: { downloadBlob },
      });
      expect(abort).toHaveBeenCalledTimes(1);
      expect(outcome).toEqual({
        saved: true,
        method: 'blob-fallback',
        handle: null,
        filename: 'broken.coral',
        fallbackReason: 'handle-error',
      });
    });
  });

  describe('buildCliRenderCommand', () => {
    it('emits valid cliMain.ts flags, normalizes .coral, strips control chars, and single-quotes safely', () => {
      expect(
        buildCliRenderCommand({
          filename: "team's\narch",
          style: 'anemone',
          theme: 'dark',
          direction: 'RIGHT',
        }),
      ).toBe(
        "coral render --format svg --style anemone --theme dark --direction RIGHT 'team'\\''sarch.coral' > 'team'\\''sarch.svg'",
      );

      expect(
        buildCliRenderCommand({
          filename: 'orders.coral.json',
          style: 'lowfi',
          theme: 'light',
        }),
      ).toBe("coral render --format svg --style lowfi --theme light 'orders.coral' > 'orders.svg'");

      expect(
        buildCliRenderCommand({
          filename: '.coral',
          style: 'lowfi',
          theme: 'light',
        }),
      ).toBe("coral render --format svg --style lowfi --theme light 'diagram.coral' > 'diagram.svg'");

      expect(
        buildCliRenderCommand({
          filename: '.coral.json',
          style: 'lowfi',
          theme: 'light',
        }),
      ).toBe("coral render --format svg --style lowfi --theme light 'diagram.coral' > 'diagram.svg'");
    });
  });
});
