/**
 * Self-contained offline browser workbench assets for `coral serve`.
 * Zero external URLs, zero CDN fetches, zero inline scripts, strict CSP compliant.
 */

export interface WorkbenchHtmlOptions {
  readonly sessionToken: string;
  readonly defaultStyle: 'anemone' | 'parrotfish' | 'hifi' | 'lowfi';
  readonly defaultTheme: 'light' | 'dark';
  readonly mode: 'file' | 'directory';
}

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function renderWorkbenchHtml(options: WorkbenchHtmlOptions): string {
  const token = escapeAttr(options.sessionToken);
  const styleAttr = escapeAttr(options.defaultStyle);
  const themeAttr = escapeAttr(options.defaultTheme);
  const modeAttr = escapeAttr(options.mode);

  return [
    '<!doctype html>',
    `<html lang="en" data-theme="${themeAttr}" data-mode="${modeAttr}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<meta name="coral-session-token" content="${token}">`,
    `<meta name="coral-default-style" content="${styleAttr}">`,
    `<meta name="coral-default-theme" content="${themeAttr}">`,
    '<title>Coral Local Workbench</title>',
    '<link rel="stylesheet" href="/workbench.css">',
    '<style id="coral-workbench-fonts"></style>',
    '</head>',
    '<body>',
    '<header class="wb-header">',
    '  <div class="wb-brand">',
    '    <span class="wb-logo">Coral</span>',
    '    <span class="wb-badge">Local Workbench · Offline</span>',
    '  </div>',
    '  <div class="wb-controls">',
    '    <select id="wb-file-select" class="wb-select" data-testid="workbench-file-select" aria-label="Coral file"></select>',
    '    <select id="wb-style-select" class="wb-select" data-testid="workbench-style-select" aria-label="Diagram style">',
    '      <option value="anemone">Anemone</option>',
    '      <option value="parrotfish">Parrotfish</option>',
    '      <option value="hifi">Hi-Fi</option>',
    '      <option value="lowfi">Low-Fi</option>',
    '    </select>',
    '    <button id="wb-theme-toggle" class="wb-btn" type="button" data-testid="workbench-theme-toggle" aria-label="Toggle theme">Theme: Light</button>',
    '    <span id="wb-dirty-status" class="wb-pill" data-testid="workbench-dirty-status">Saved</span>',
    '    <button id="wb-save-btn" class="wb-btn wb-btn-primary" type="button" data-testid="workbench-save" title="Save (Ctrl/Cmd+S)">Save</button>',
    '    <div class="wb-export-group" role="group" aria-label="Export diagram">',
    '      <button id="wb-export-svg" class="wb-btn" type="button" data-testid="workbench-export-svg">SVG</button>',
    '      <button id="wb-export-html" class="wb-btn" type="button" data-testid="workbench-export-html">HTML</button>',
    '      <button id="wb-export-txt" class="wb-btn" type="button" data-testid="workbench-export-txt">TXT</button>',
    '    </div>',
    '    <span id="wb-sse-status" class="wb-pill wb-pill-live" data-testid="workbench-sse-status">Connecting</span>',
    '  </div>',
    '</header>',
    '<div id="wb-error" class="wb-error" data-testid="workbench-error-banner" role="alert" hidden>',
    '  <span id="wb-error-message" class="wb-error-msg"></span>',
    '  <button id="wb-error-dismiss" class="wb-btn wb-btn-sm" type="button" data-testid="workbench-error-dismiss">Dismiss</button>',
    '</div>',
    '<div id="wb-conflict" class="wb-conflict" data-testid="workbench-conflict-banner" role="alert" hidden>',
    '  <span id="wb-conflict-message" class="wb-conflict-msg">This file changed on disk while you have unsaved edits.</span>',
    '  <div class="wb-conflict-actions">',
    '    <button id="wb-conflict-reload" class="wb-btn" type="button" data-testid="workbench-conflict-reload">Reload from disk</button>',
    '    <button id="wb-conflict-overwrite" class="wb-btn wb-btn-danger" type="button" data-testid="workbench-conflict-overwrite">Overwrite disk</button>',
    '    <button id="wb-conflict-dismiss" class="wb-btn" type="button" data-testid="workbench-conflict-dismiss">Dismiss</button>',
    '  </div>',
    '</div>',
    '<main class="wb-main">',
    '  <section class="wb-editor-pane" aria-label="Source editor">',
    '    <div class="wb-editor-wrap">',
    '      <textarea id="wb-source" class="wb-source" data-testid="workbench-source" aria-label="Coral source editor" spellcheck="false"></textarea>',
    '      <div id="wb-autocomplete" class="wb-autocomplete" data-testid="workbench-autocomplete" role="listbox" aria-label="Completions" hidden></div>',
    '    </div>',
    '    <section id="wb-diagnostics" class="wb-diagnostics" data-testid="workbench-diagnostics" aria-label="Diagnostics">',
    '      <div class="wb-diag-empty">No diagnostics.</div>',
    '    </section>',
    '  </section>',
    '  <section class="wb-preview-pane" aria-label="Diagram preview">',
    '    <div class="wb-preview-toolbar">',
    '      <span id="wb-preview-meta" class="wb-preview-meta">Preview</span>',
    '      <div class="wb-zoom-group" role="group" aria-label="Zoom controls">',
    '        <button id="wb-zoom-out" class="wb-btn wb-btn-sm" type="button" data-testid="workbench-zoom-out" aria-label="Zoom out">-</button>',
    '        <button id="wb-zoom-reset" class="wb-btn wb-btn-sm" type="button" data-testid="workbench-zoom-reset">100%</button>',
    '        <button id="wb-zoom-in" class="wb-btn wb-btn-sm" type="button" data-testid="workbench-zoom-in" aria-label="Zoom in">+</button>',
    '      </div>',
    '    </div>',
    '    <div id="wb-preview" class="wb-preview" data-testid="workbench-preview"></div>',
    '  </section>',
    '</main>',
    '<script src="/workbench.js" defer></script>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

export const WORKBENCH_CSS = `
:root {
  --wb-bg: #f8fafc;
  --wb-panel: #ffffff;
  --wb-panel-muted: #f1f5f9;
  --wb-border: #cbd5e1;
  --wb-text: #0f172a;
  --wb-text-muted: #475569;
  --wb-accent: #0f766e;
  --wb-accent-fg: #ffffff;
  --wb-danger: #b91c1c;
  --wb-warn-bg: #fef3c7;
  --wb-warn-border: #f59e0b;
  --wb-warn-text: #78350f;
  --wb-err-bg: #fee2e2;
  --wb-err-text: #991b1b;
  --wb-ok-bg: #dcfce7;
  --wb-ok-text: #166534;
  --wb-canvas: #ffffff;
  --wb-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --wb-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
html[data-theme="dark"] {
  --wb-bg: #0b1120;
  --wb-panel: #111827;
  --wb-panel-muted: #1e293b;
  --wb-border: #334155;
  --wb-text: #f1f5f9;
  --wb-text-muted: #94a3b8;
  --wb-accent: #14b8a6;
  --wb-accent-fg: #042f2e;
  --wb-danger: #ef4444;
  --wb-warn-bg: #451a03;
  --wb-warn-border: #d97706;
  --wb-warn-text: #fef3c7;
  --wb-err-bg: #450a0a;
  --wb-err-text: #fecaca;
  --wb-ok-bg: #052e16;
  --wb-ok-text: #bbf7d0;
  --wb-canvas: #0f172a;
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--wb-bg);
  color: var(--wb-text);
  font-family: var(--wb-sans);
  font-size: 13px;
}
body {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.wb-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  background: var(--wb-panel);
  border-bottom: 1px solid var(--wb-border);
  flex-wrap: wrap;
}
.wb-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wb-logo {
  font-weight: 700;
  font-size: 15px;
  letter-spacing: -0.02em;
}
.wb-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--wb-panel-muted);
  border: 1px solid var(--wb-border);
  color: var(--wb-text-muted);
}
.wb-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.wb-select, .wb-btn {
  font: inherit;
  height: 28px;
  padding: 0 9px;
  border-radius: 6px;
  border: 1px solid var(--wb-border);
  background: var(--wb-panel);
  color: var(--wb-text);
  cursor: pointer;
}
.wb-select:focus, .wb-btn:focus, .wb-source:focus {
  outline: 2px solid var(--wb-accent);
  outline-offset: 1px;
}
.wb-btn:hover { background: var(--wb-panel-muted); }
.wb-btn:disabled { opacity: 0.55; cursor: default; }
.wb-btn-primary {
  background: var(--wb-accent);
  border-color: var(--wb-accent);
  color: var(--wb-accent-fg);
  font-weight: 600;
}
.wb-btn-primary:hover { filter: brightness(1.06); background: var(--wb-accent); }
.wb-btn-danger {
  background: var(--wb-danger);
  border-color: var(--wb-danger);
  color: #ffffff;
  font-weight: 600;
}
.wb-btn-sm { height: 24px; padding: 0 7px; font-size: 12px; }
.wb-export-group, .wb-zoom-group {
  display: inline-flex;
  gap: 4px;
}
.wb-pill {
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--wb-panel-muted);
  color: var(--wb-text-muted);
  border: 1px solid var(--wb-border);
}
.wb-pill-dirty {
  background: var(--wb-warn-bg);
  color: var(--wb-warn-text);
  border-color: var(--wb-warn-border);
}
.wb-pill-live {
  background: var(--wb-ok-bg);
  color: var(--wb-ok-text);
}
.wb-pill-offline {
  background: var(--wb-err-bg);
  color: var(--wb-err-text);
}
.wb-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 14px;
  background: var(--wb-err-bg);
  color: var(--wb-err-text);
  border-bottom: 1px solid var(--wb-danger);
}
.wb-error[hidden] { display: none; }
.wb-error-msg { font-weight: 600; }
.wb-conflict {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  background: var(--wb-warn-bg);
  color: var(--wb-warn-text);
  border-bottom: 1px solid var(--wb-warn-border);
}
.wb-conflict[hidden] { display: none; }
.wb-conflict-msg { font-weight: 600; }
.wb-conflict-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.wb-main {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(300px, 44%) 1fr;
}
.wb-editor-pane {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--wb-border);
  background: var(--wb-panel);
}
.wb-editor-wrap {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
}
.wb-source {
  width: 100%;
  height: 100%;
  resize: none;
  border: 0;
  padding: 12px;
  margin: 0;
  background: var(--wb-panel);
  color: var(--wb-text);
  font-family: var(--wb-mono);
  font-size: 13px;
  line-height: 1.5;
  tab-size: 2;
}
.wb-autocomplete {
  position: absolute;
  left: 14px;
  bottom: 12px;
  z-index: 20;
  max-height: 190px;
  min-width: 210px;
  max-width: 340px;
  overflow-y: auto;
  background: var(--wb-panel);
  border: 1px solid var(--wb-border);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.18);
  padding: 4px;
}
.wb-autocomplete[hidden] { display: none; }
.wb-ac-item {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 8px;
  border-radius: 5px;
  cursor: pointer;
  font-family: var(--wb-mono);
  font-size: 12px;
}
.wb-ac-item[aria-selected="true"], .wb-ac-item:hover {
  background: var(--wb-accent);
  color: var(--wb-accent-fg);
}
.wb-ac-kind { opacity: 0.75; font-size: 11px; }
.wb-diagnostics {
  flex: 0 0 auto;
  max-height: 170px;
  overflow-y: auto;
  border-top: 1px solid var(--wb-border);
  background: var(--wb-panel-muted);
  padding: 6px 10px;
  font-size: 12px;
}
.wb-diag-empty { color: var(--wb-text-muted); padding: 2px 0; }
.wb-diag-item {
  padding: 5px 7px;
  margin-bottom: 4px;
  border-radius: 6px;
  border: 1px solid var(--wb-border);
  background: var(--wb-panel);
  cursor: pointer;
}
.wb-diag-item:last-child { margin-bottom: 0; }
.wb-diag-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.wb-diag-sev {
  font-weight: 700;
  font-size: 10px;
  text-transform: uppercase;
  padding: 1px 5px;
  border-radius: 4px;
}
.wb-diag-sev-error { background: var(--wb-err-bg); color: var(--wb-err-text); }
.wb-diag-sev-warning { background: var(--wb-warn-bg); color: var(--wb-warn-text); }
.wb-diag-sev-info { background: var(--wb-panel-muted); color: var(--wb-text-muted); }
.wb-diag-code { font-family: var(--wb-mono); color: var(--wb-text-muted); font-size: 11px; }
.wb-diag-loc { font-family: var(--wb-mono); color: var(--wb-text-muted); font-size: 11px; }
.wb-diag-msg { margin-top: 2px; }
.wb-diag-hint { margin-top: 3px; color: var(--wb-accent); font-weight: 500; }
.wb-preview-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--wb-canvas);
}
.wb-preview-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  border-bottom: 1px solid var(--wb-border);
  background: var(--wb-panel-muted);
}
.wb-preview-meta { font-size: 12px; color: var(--wb-text-muted); }
.wb-preview {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 20px;
  background: var(--wb-canvas);
}
@media (max-width: 820px) {
  .wb-main { grid-template-columns: 1fr; grid-template-rows: 50% 50%; }
  .wb-editor-pane { border-right: 0; border-bottom: 1px solid var(--wb-border); }
}
`;

export const WORKBENCH_JS = `(() => {
  'use strict';

  const tokenMeta = document.querySelector('meta[name="coral-session-token"]');
  const defaultStyleMeta = document.querySelector('meta[name="coral-default-style"]');
  const defaultThemeMeta = document.querySelector('meta[name="coral-default-theme"]');
  const sessionToken = tokenMeta ? tokenMeta.getAttribute('content') || '' : '';

  const fileSelect = document.getElementById('wb-file-select');
  const styleSelect = document.getElementById('wb-style-select');
  const themeToggle = document.getElementById('wb-theme-toggle');
  const dirtyStatus = document.getElementById('wb-dirty-status');
  const saveBtn = document.getElementById('wb-save-btn');
  const exportSvgBtn = document.getElementById('wb-export-svg');
  const exportHtmlBtn = document.getElementById('wb-export-html');
  const exportTxtBtn = document.getElementById('wb-export-txt');
  const sseStatus = document.getElementById('wb-sse-status');
  const errorBanner = document.getElementById('wb-error');
  const errorMessage = document.getElementById('wb-error-message');
  const errorDismissBtn = document.getElementById('wb-error-dismiss');
  const conflictBanner = document.getElementById('wb-conflict');
  const conflictMessage = document.getElementById('wb-conflict-message');
  const conflictReloadBtn = document.getElementById('wb-conflict-reload');
  const conflictOverwriteBtn = document.getElementById('wb-conflict-overwrite');
  const conflictDismissBtn = document.getElementById('wb-conflict-dismiss');
  const sourceEl = document.getElementById('wb-source');
  const acEl = document.getElementById('wb-autocomplete');
  const diagEl = document.getElementById('wb-diagnostics');
  const previewMeta = document.getElementById('wb-preview-meta');
  const previewHost = document.getElementById('wb-preview');
  const zoomOutBtn = document.getElementById('wb-zoom-out');
  const zoomResetBtn = document.getElementById('wb-zoom-reset');
  const zoomInBtn = document.getElementById('wb-zoom-in');
  const fontStyleEl = document.getElementById('coral-workbench-fonts');

  const previewShadow = previewHost.attachShadow({ mode: 'open' });

  const state = {
    mode: document.documentElement.getAttribute('data-mode') || 'file',
    files: [],
    activePath: null,
    savedContent: '',
    fileEol: '\\n',
    etag: '',
    style: (defaultStyleMeta && defaultStyleMeta.getAttribute('content')) || 'anemone',
    theme: (defaultThemeMeta && defaultThemeMeta.getAttribute('content')) || 'light',
    zoom: 1,
    lastSvg: '',
    lastSurfaceCss: '',
    loadSeq: 0,
    renderSeq: 0,
    conflictSeq: 0,
    saving: false,
    pendingDisk: null,
    acItems: [],
    acIndex: 0,
    acReplaceStart: 0,
    acReplaceEnd: 0,
    vocabCache: new Map(),
  };

  let renderTimer = null;
  let sse = null;

  function normalizeEol(text) {
    return String(text || '').replace(/\\r\\n?/g, '\\n');
  }

  function detectEol(text) {
    return /\\r\\n/.test(String(text || '')) ? '\\r\\n' : '\\n';
  }

  function applyEol(text, eol) {
    const lf = normalizeEol(text);
    return eol === '\\r\\n' ? lf.replace(/\\n/g, '\\r\\n') : lf;
  }

  function isDirty() {
    return normalizeEol(sourceEl.value) !== state.savedContent;
  }

  function updateDirtyUi() {
    const dirty = isDirty();
    dirtyStatus.textContent = state.saving ? 'Saving...' : (dirty ? 'Unsaved' : 'Saved');
    dirtyStatus.classList.toggle('wb-pill-dirty', dirty && !state.saving);
    saveBtn.disabled = !state.activePath || state.saving;
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    themeToggle.textContent = state.theme === 'dark' ? 'Theme: Dark' : 'Theme: Light';
  }

  function updateZoomUi() {
    zoomResetBtn.textContent = Math.round(state.zoom * 100) + '%';
    const stage = previewShadow.querySelector('.wb-stage');
    if (stage) {
      stage.style.transform = 'scale(' + state.zoom + ')';
    }
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorBanner.hidden = false;
  }

  function hideError() {
    errorBanner.hidden = true;
    errorMessage.textContent = '';
  }

  function showConflict(message, diskContent, diskEtag) {
    state.conflictSeq += 1;
    state.pendingDisk = { content: diskContent, etag: diskEtag };
    conflictMessage.textContent = message;
    conflictBanner.hidden = false;
  }

  function hideConflict() {
    state.pendingDisk = null;
    conflictBanner.hidden = true;
  }

  async function apiFetch(url, options) {
    const opts = Object.assign({ headers: {} }, options || {});
    const headers = Object.assign({}, opts.headers);
    headers['X-Coral-Token'] = sessionToken;
    if (opts.method === 'POST' || opts.method === 'PUT') {
      if (!headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
    }
    opts.headers = headers;
    return fetch(url, opts);
  }

  function renderShadowSvg(svgText, surfaceCss, fontCss) {
    state.lastSvg = svgText || '';
    state.lastSurfaceCss = surfaceCss || '';
    if (typeof fontCss === 'string' && fontStyleEl) {
      fontStyleEl.textContent = fontCss;
    }

    while (previewShadow.firstChild) {
      previewShadow.removeChild(previewShadow.firstChild);
    }

    const styleNode = document.createElement('style');
    styleNode.textContent =
      (surfaceCss || '') +
      '.wb-stage{display:inline-block;transform-origin:top left;}svg{display:block;max-width:none;}';
    previewShadow.appendChild(styleNode);

    if (!svgText) return;

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const svgRoot = doc.documentElement;
    if (
      !svgRoot ||
      svgRoot.namespaceURI !== 'http://www.w3.org/2000/svg' ||
      svgRoot.localName !== 'svg'
    ) {
      return;
    }

    const stage = document.createElement('div');
    stage.className = 'wb-stage';
    stage.style.transform = 'scale(' + state.zoom + ')';
    stage.appendChild(document.importNode(svgRoot, true));
    previewShadow.appendChild(stage);
  }

  function jumpToLine(line, column) {
    const lines = sourceEl.value.split('\\n');
    const targetLine = Math.max(1, Math.min(line, lines.length));
    let offset = 0;
    for (let i = 0; i < targetLine - 1; i += 1) {
      offset += lines[i].length + 1;
    }
    if (typeof column === 'number' && column > 1) {
      offset += Math.min(column - 1, lines[targetLine - 1].length);
    }
    sourceEl.focus();
    sourceEl.setSelectionRange(offset, offset);
  }

  function renderDiagnostics(diagnostics, notices) {
    const items = [];
    if (Array.isArray(diagnostics)) items.push(...diagnostics);
    if (Array.isArray(notices)) items.push(...notices);

    while (diagEl.firstChild) {
      diagEl.removeChild(diagEl.firstChild);
    }

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wb-diag-empty';
      empty.textContent = 'No diagnostics.';
      diagEl.appendChild(empty);
      return;
    }

    for (const d of items) {
      const card = document.createElement('div');
      card.className = 'wb-diag-item';
      const head = document.createElement('div');
      head.className = 'wb-diag-head';

      const sev = document.createElement('span');
      const severity =
        d.severity === 'error' || d.severity === 'warning' || d.severity === 'info'
          ? d.severity
          : 'error';
      sev.className = 'wb-diag-sev wb-diag-sev-' + severity;
      sev.textContent = severity;
      head.appendChild(sev);

      if (d.code) {
        const code = document.createElement('span');
        code.className = 'wb-diag-code';
        code.textContent = '[' + d.code + ']';
        head.appendChild(code);
      }
      if (typeof d.line === 'number') {
        const loc = document.createElement('span');
        loc.className = 'wb-diag-loc';
        loc.textContent = d.line + (typeof d.column === 'number' ? ':' + d.column : '');
        head.appendChild(loc);
        card.addEventListener('click', () => jumpToLine(d.line, d.column));
      }

      const msg = document.createElement('div');
      msg.className = 'wb-diag-msg';
      msg.textContent = d.message || '';
      card.appendChild(head);
      card.appendChild(msg);

      if (d.hint) {
        const hint = document.createElement('div');
        hint.className = 'wb-diag-hint';
        hint.textContent = 'Hint: ' + d.hint;
        card.appendChild(hint);
      }

      diagEl.appendChild(card);
    }
  }

  function populateFileSelect(files, activePath) {
    state.files = Array.isArray(files) ? files : [];
    while (fileSelect.firstChild) {
      fileSelect.removeChild(fileSelect.firstChild);
    }
    if (state.files.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '(no .coral files)';
      fileSelect.appendChild(opt);
      fileSelect.disabled = true;
      return;
    }
    for (const rel of state.files) {
      const opt = document.createElement('option');
      opt.value = rel;
      opt.textContent = rel;
      fileSelect.appendChild(opt);
    }
    fileSelect.disabled = state.mode === 'file' && state.files.length <= 1;
    if (activePath) {
      fileSelect.value = activePath;
    }
  }

  function applyRenderResult(render) {
    if (!render) return;
    if (render.ok && render.svg) {
      renderShadowSvg(render.svg, render.surfaceCss, render.fontCss);
      previewMeta.textContent =
        (state.activePath || 'Buffer') + ' · ' + state.style + ' · ' + state.theme;
    } else {
      previewMeta.textContent =
        (state.activePath || 'Buffer') + ' · render error (showing diagnostics)';
    }
    renderDiagnostics(render.diagnostics || [], render.notices || []);
  }

  async function requestRender() {
    const seq = ++state.renderSeq;
    try {
      const res = await apiFetch('/api/render', {
        method: 'POST',
        body: JSON.stringify({
          source: sourceEl.value,
          style: state.style,
          theme: state.theme,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (seq !== state.renderSeq) return;
      applyRenderResult(data);
    } catch {
      // Keep last good preview if transient local error occurs
    }
  }

  function scheduleRender() {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      renderTimer = null;
      void requestRender();
    }, 150);
  }

  function closeAutocomplete() {
    state.acItems = [];
    acEl.hidden = true;
    while (acEl.firstChild) acEl.removeChild(acEl.firstChild);
  }

  async function loadState(relPath) {
    const seq = ++state.loadSeq;
    if (renderTimer) {
      clearTimeout(renderTimer);
      renderTimer = null;
    }
    state.renderSeq += 1;
    closeAutocomplete();

    const query = new URLSearchParams();
    if (relPath) query.set('path', relPath);
    query.set('style', state.style);
    query.set('theme', state.theme);

    let res;
    let data = {};
    try {
      res = await apiFetch('/api/state?' + query.toString());
      data = await res.json().catch(() => ({}));
    } catch {
      if (seq !== state.loadSeq) return;
      if (state.activePath) fileSelect.value = state.activePath;
      showError('Failed to load file from local workbench server.');
      return;
    }

    if (seq !== state.loadSeq) return;
    if (!res.ok) {
      if (state.activePath) fileSelect.value = state.activePath;
      showError(data.error || ('Failed to load file (' + res.status + ').'));
      return;
    }

    const rawContent = typeof data.content === 'string' ? data.content : '';
    state.mode = data.mode || state.mode;
    state.activePath = data.activePath || null;
    state.fileEol = detectEol(rawContent);
    state.savedContent = normalizeEol(rawContent);
    state.etag = data.etag || '';
    if (data.style) {
      state.style = data.style;
      styleSelect.value = state.style;
    }
    if (data.theme) {
      applyTheme(data.theme);
    }
    populateFileSelect(data.files || [], state.activePath);
    sourceEl.value = state.savedContent;
    hideError();
    hideConflict();
    updateDirtyUi();
    applyRenderResult(data.render);
  }

  async function saveFile(force) {
    if (!state.activePath || state.saving) return;
    const savedPath = state.activePath;
    const savedNormalized = normalizeEol(sourceEl.value);
    const contentToWrite = applyEol(savedNormalized, state.fileEol);
    const conflictSeqAtStart = state.conflictSeq;

    state.saving = true;
    updateDirtyUi();
    try {
      const res = await apiFetch('/api/file', {
        method: 'PUT',
        body: JSON.stringify({
          path: savedPath,
          content: contentToWrite,
          expectedEtag: state.etag,
          force: Boolean(force),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (state.activePath !== savedPath) return;
      if (res.status === 409 && data.conflict) {
        showConflict(
          'File changed on disk before save. Choose Reload from disk or Overwrite disk.',
          data.diskContent,
          data.diskEtag,
        );
        return;
      }
      if (res.ok && data.ok) {
        state.savedContent = savedNormalized;
        state.etag = data.etag;
        hideError();
        if (state.conflictSeq === conflictSeqAtStart) {
          hideConflict();
        }
        return;
      }
      showError(data.error || ('Failed to save file (' + res.status + ').'));
    } catch {
      showError('Failed to save file due to a local connection error.');
    } finally {
      state.saving = false;
      updateDirtyUi();
    }
  }

  async function exportDiagram(format) {
    const res = await apiFetch('/api/export', {
      method: 'POST',
      body: JSON.stringify({
        source: sourceEl.value,
        format,
        style: state.style,
        theme: state.theme,
        filename: state.activePath || 'diagram.coral',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      if (data.diagnostics) renderDiagnostics(data.diagnostics, []);
      else showError(data.error || 'Failed to export diagram.');
      return;
    }
    const blob = new Blob([data.content], { type: data.mimeType || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = data.filename || ('diagram.' + format);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function parseHeaderMeta(src) {
    const diagMatch = src.match(/^@diagram\\s+([a-z0-9-]+)/m);
    const edMatch = src.match(/^@coralVersion\\s+"([^"]+)"/m);
    return {
      notation: diagMatch ? diagMatch[1] : 'architecture',
      edition: edMatch ? edMatch[1] : '0.2.21',
    };
  }

  async function fetchVocabulary(notation, edition) {
    const key = notation + '@' + edition;
    if (state.vocabCache.has(key)) return state.vocabCache.get(key);
    const query = new URLSearchParams({ notation, edition });
    const res = await apiFetch('/api/completions?' + query.toString());
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.ok) return null;
    state.vocabCache.set(key, data);
    return data;
  }

  function renderAutocomplete() {
    while (acEl.firstChild) acEl.removeChild(acEl.firstChild);
    if (state.acItems.length === 0) {
      acEl.hidden = true;
      return;
    }
    state.acItems.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'wb-ac-item';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', idx === state.acIndex ? 'true' : 'false');
      const label = document.createElement('span');
      label.textContent = item.label;
      const kind = document.createElement('span');
      kind.className = 'wb-ac-kind';
      kind.textContent = item.kind;
      row.appendChild(label);
      row.appendChild(kind);
      row.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        applyAutocomplete(idx);
      });
      acEl.appendChild(row);
    });
    acEl.hidden = false;
  }

  function applyAutocomplete(index) {
    const item = state.acItems[index];
    if (!item) return;
    const before = sourceEl.value.slice(0, state.acReplaceStart);
    const after = sourceEl.value.slice(state.acReplaceEnd);
    sourceEl.value = before + item.insertText + after;
    const nextPos = before.length + item.insertText.length;
    sourceEl.setSelectionRange(nextPos, nextPos);
    closeAutocomplete();
    updateDirtyUi();
    scheduleRender();
  }

  async function triggerAutocomplete(explicit) {
    const snapValue = sourceEl.value;
    const snapPos = sourceEl.selectionStart;
    const beforeCursor = snapValue.slice(0, snapPos);
    const lineStart = beforeCursor.lastIndexOf('\\n') + 1;
    const linePrefix = beforeCursor.slice(lineStart);
    const { notation, edition } = parseHeaderMeta(snapValue);
    const vocab = await fetchVocabulary(notation, edition);
    if (sourceEl.value !== snapValue || sourceEl.selectionStart !== snapPos) {
      return;
    }
    if (!vocab) {
      closeAutocomplete();
      return;
    }

    const items = [];
    let replaceStart = snapPos;

    const symMatch = linePrefix.match(/symbol:\\s*"?([a-zA-Z0-9_-]*)$/);
    const bracketMatch = linePrefix.match(/\\[\\s*([a-zA-Z0-9_-]*)$/);
    if (symMatch) {
      const prefix = symMatch[1].toLowerCase();
      replaceStart = snapPos - symMatch[1].length;
      const hasQuote = /symbol:\\s*"[^"]*$/.test(linePrefix);
      for (const sym of vocab.symbols || []) {
        if (!prefix || sym.toLowerCase().includes(prefix)) {
          items.push({
            label: sym,
            kind: 'symbol',
            insertText: hasQuote ? sym : '"' + sym + '"',
          });
        }
      }
    } else if (bracketMatch) {
      const prefix = bracketMatch[1].toLowerCase();
      replaceStart = snapPos - bracketMatch[1].length;
      const isEdgeLine = linePrefix.includes('->') || linePrefix.includes('--');
      const pool = isEdgeLine
        ? (vocab.relations || []).map((r) => ({ label: r, kind: 'relation', insertText: r }))
        : [
            { label: 'symbol:', kind: 'prop', insertText: 'symbol: "' },
            { label: 'variant:', kind: 'prop', insertText: 'variant: "' },
            { label: 'technology:', kind: 'prop', insertText: 'technology: "' },
            ...(vocab.relations || []).map((r) => ({ label: r, kind: 'relation', insertText: r })),
          ];
      for (const entry of pool) {
        if (!prefix || entry.label.toLowerCase().startsWith(prefix)) {
          items.push(entry);
        }
      }
    } else if (explicit) {
      const wordMatch = linePrefix.match(/([a-zA-Z0-9_-]*)$/);
      const prefix = (wordMatch ? wordMatch[1] : '').toLowerCase();
      replaceStart = snapPos - prefix.length;
      for (const nt of vocab.nodeTypes || []) {
        if (!prefix || nt.toLowerCase().startsWith(prefix)) {
          items.push({ label: nt, kind: 'node', insertText: nt });
        }
      }
      for (const ct of vocab.containerTypes || []) {
        if (!prefix || ct.toLowerCase().startsWith(prefix)) {
          items.push({ label: ct, kind: 'container', insertText: ct });
        }
      }
      for (const rel of vocab.relations || []) {
        if (!prefix || rel.toLowerCase().startsWith(prefix)) {
          items.push({ label: rel, kind: 'relation', insertText: rel });
        }
      }
    }

    state.acItems = items.slice(0, 24);
    state.acIndex = 0;
    state.acReplaceStart = replaceStart;
    state.acReplaceEnd = snapPos;
    renderAutocomplete();
  }

  function connectEvents() {
    if (sse) sse.close();
    sse = new EventSource('/api/events?token=' + encodeURIComponent(sessionToken));
    sse.addEventListener('open', () => {
      sseStatus.textContent = 'Live';
      sseStatus.classList.add('wb-pill-live');
      sseStatus.classList.remove('wb-pill-offline');
    });
    sse.addEventListener('error', () => {
      sseStatus.textContent = 'Reconnecting';
      sseStatus.classList.remove('wb-pill-live');
      sseStatus.classList.add('wb-pill-offline');
    });
    sse.addEventListener('file-changed', (event) => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!payload || payload.path !== state.activePath) return;
      const incomingNorm = normalizeEol(payload.content);
      if (payload.etag === state.etag && incomingNorm === state.savedContent) return;

      if (!isDirty()) {
        state.fileEol = detectEol(payload.content);
        state.savedContent = incomingNorm;
        state.etag = payload.etag;
        sourceEl.value = incomingNorm;
        closeAutocomplete();
        hideConflict();
        updateDirtyUi();
        void requestRender();
      } else {
        showConflict(
          'This file changed on disk while you have unsaved edits.',
          payload.content,
          payload.etag,
        );
      }
    });
    sse.addEventListener('files-updated', (event) => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      if (payload && Array.isArray(payload.files)) {
        populateFileSelect(payload.files, state.activePath);
      }
    });
  }

  sourceEl.addEventListener('input', () => {
    updateDirtyUi();
    scheduleRender();
    const pos = sourceEl.selectionStart;
    const linePrefix = sourceEl.value.slice(sourceEl.value.lastIndexOf('\\n', pos - 1) + 1, pos);
    if (/\\[\\s*[a-zA-Z0-9_-]*$/.test(linePrefix) || /symbol:\\s*"?[a-zA-Z0-9_-]*$/.test(linePrefix)) {
      void triggerAutocomplete(false);
    } else if (!acEl.hidden) {
      closeAutocomplete();
    }
  });

  sourceEl.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      void saveFile(false);
      return;
    }
    if (ev.ctrlKey && ev.code === 'Space') {
      ev.preventDefault();
      void triggerAutocomplete(true);
      return;
    }
    if (!acEl.hidden && state.acItems.length > 0) {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        state.acIndex = (state.acIndex + 1) % state.acItems.length;
        renderAutocomplete();
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        state.acIndex = (state.acIndex - 1 + state.acItems.length) % state.acItems.length;
        renderAutocomplete();
      } else if (ev.key === 'Enter' || ev.key === 'Tab') {
        ev.preventDefault();
        applyAutocomplete(state.acIndex);
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeAutocomplete();
      }
    }
  });

  window.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      void saveFile(false);
    }
  });

  window.addEventListener('beforeunload', (ev) => {
    if (isDirty()) {
      ev.preventDefault();
      ev.returnValue = '';
    }
  });

  fileSelect.addEventListener('change', () => {
    const next = fileSelect.value;
    if (!next || next === state.activePath) return;
    if (isDirty() && !window.confirm('You have unsaved changes. Discard them and switch files?')) {
      fileSelect.value = state.activePath || '';
      return;
    }
    void loadState(next);
  });

  styleSelect.addEventListener('change', () => {
    state.style = styleSelect.value;
    void requestRender();
  });

  themeToggle.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    void requestRender();
  });

  saveBtn.addEventListener('click', () => { void saveFile(false); });
  exportSvgBtn.addEventListener('click', () => { void exportDiagram('svg'); });
  exportHtmlBtn.addEventListener('click', () => { void exportDiagram('html'); });
  exportTxtBtn.addEventListener('click', () => { void exportDiagram('txt'); });
  errorDismissBtn.addEventListener('click', () => { hideError(); });

  zoomOutBtn.addEventListener('click', () => {
    state.zoom = Math.max(0.25, Math.round((state.zoom - 0.15) * 100) / 100);
    updateZoomUi();
  });
  zoomResetBtn.addEventListener('click', () => {
    state.zoom = 1;
    updateZoomUi();
  });
  zoomInBtn.addEventListener('click', () => {
    state.zoom = Math.min(3, Math.round((state.zoom + 0.15) * 100) / 100);
    updateZoomUi();
  });

  conflictReloadBtn.addEventListener('click', () => {
    if (state.pendingDisk && typeof state.pendingDisk.content === 'string') {
      state.fileEol = detectEol(state.pendingDisk.content);
      state.savedContent = normalizeEol(state.pendingDisk.content);
      state.etag = state.pendingDisk.etag;
      sourceEl.value = state.savedContent;
      closeAutocomplete();
      hideConflict();
      updateDirtyUi();
      void requestRender();
    } else if (state.activePath) {
      void loadState(state.activePath);
    }
  });
  conflictOverwriteBtn.addEventListener('click', () => {
    void saveFile(true);
  });
  conflictDismissBtn.addEventListener('click', () => {
    hideConflict();
  });

  styleSelect.value = state.style;
  applyTheme(state.theme);
  updateZoomUi();
  connectEvents();
  void loadState(null);
})();
`;
