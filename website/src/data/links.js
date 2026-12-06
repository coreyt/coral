const DEFAULT_EDITOR_ORIGIN = 'https://coreyt.github.io/coral/';
const DEFAULT_DOCS_ORIGIN = 'https://coreyt.github.io/coral/docs/';

export function normalizeOrigin(raw, fallback = DEFAULT_EDITOR_ORIGIN) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  const target = trimmed || fallback;
  return `${target.replace(/\/+$/, '')}/`;
}

export const EDITOR_BASE_URL = normalizeOrigin(
  import.meta.env.VITE_CORAL_EDITOR_ORIGIN,
  DEFAULT_EDITOR_ORIGIN,
);

export const DOCS_BASE_URL = DEFAULT_DOCS_ORIGIN;
export const CATALOG_VERSION = '1.0.0';

export const LANGUAGE_SPEC_URL = `${DOCS_BASE_URL}embed/reference/language-specification-1.3.0.html`;
export const CAPABILITIES_URL = `${DOCS_BASE_URL}use/reference/capabilities.html`;
export const NOTATIONS_URL = `${DOCS_BASE_URL}use/reference/notations.html`;
export const MCP_DOCS_URL = `${DOCS_BASE_URL}embed/reference/mcp-server.html`;
export const CONVERSION_DOCS_URL = `${DOCS_BASE_URL}use/reference/conversion-support.html`;
export const GITHUB_REPO_URL = 'https://github.com/coreyt/coral';

export const ACTIVE_CATALOG_IDS = [
  'order-service',
  'aiml',
  'uml-sequence',
  'user-symbol',
  'architecture',
  'infrastructure',
  'crows-foot-erd',
  'flowchart',
  'data-engineering',
  'bpmn',
  'code',
  'block',
  'sketch',
  'uml-class',
  'uml-state',
];

export function editorExampleUrl(exampleId) {
  const params = new URLSearchParams({
    example: exampleId,
    catalog: CATALOG_VERSION,
  });
  return `${EDITOR_BASE_URL}?${params.toString()}`;
}

export function editorMermaidEntryUrl(sample) {
  const params = new URLSearchParams({
    entry: 'mermaid-paste',
  });
  if (sample) {
    params.set('sample', sample);
  }
  return `${EDITOR_BASE_URL}?${params.toString()}`;
}
