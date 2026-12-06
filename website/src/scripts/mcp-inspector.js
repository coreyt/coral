import '../styles/fonts.js';
import '../styles/tokens.css';
import '../styles/layout.css';
import '../styles/components.css';

import stage3Svg from '../assets/diagrams/mcp-order-idempotency.svg';
import { MCP_TOOLS } from '../data/mcp-tools.js';
import { initSiteLinks } from './site-links.js';

initSiteLinks();

const stage3Img = document.getElementById('mcp-stage3-svg');
if (stage3Img) {
  stage3Img.src = stage3Svg;
}

const toolButtons = document.querySelectorAll('[data-mcp-tool]');
const reqEl = document.getElementById('mcp-tool-request');
const resEl = document.getElementById('mcp-tool-response');
const summaryEl = document.getElementById('mcp-tool-summary');
const noteEl = document.getElementById('mcp-tool-note');

function renderTool(toolName) {
  const entry = MCP_TOOLS[toolName];
  if (!entry || !reqEl || !resEl) return;
  reqEl.textContent = JSON.stringify(entry.request, null, 2);
  resEl.textContent = JSON.stringify(entry.response, null, 2);
  if (summaryEl) summaryEl.textContent = entry.summary;
  if (noteEl) noteEl.textContent = entry.note;
}

toolButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    toolButtons.forEach((other) => {
      other.classList.remove('active');
      other.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    renderTool(btn.dataset.mcpTool);
  });
});

renderTool('coral_validate');

document.querySelectorAll('[data-copy-target]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const target = document.getElementById(btn.dataset.copyTarget);
    if (!target) return;
    const original = btn.textContent;
    try {
      await navigator.clipboard.writeText(target.textContent);
      btn.textContent = 'Copied';
      setTimeout(() => {
        btn.textContent = original;
      }, 1400);
    } catch {
      btn.textContent = 'Copy manually';
      setTimeout(() => {
        btn.textContent = original;
      }, 1400);
    }
  });
});
