import {
  EDITOR_BASE_URL,
  editorExampleUrl,
  editorMermaidEntryUrl,
} from '../data/links.js';

export function initSiteLinks() {
  document.querySelectorAll('a[data-editor-example]').forEach((anchor) => {
    const id = anchor.dataset.editorExample;
    if (id) {
      anchor.href = editorExampleUrl(id);
    }
  });

  document.querySelectorAll('a[data-editor-entry]').forEach((anchor) => {
    if (anchor.dataset.editorEntry === 'mermaid-paste') {
      anchor.href = editorMermaidEntryUrl(anchor.dataset.editorSample || undefined);
    }
  });

  document.querySelectorAll('a[data-editor-root]').forEach((anchor) => {
    anchor.href = EDITOR_BASE_URL;
  });
}
