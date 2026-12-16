import { MERMAID_SAMPLES } from '../data/samples.js';

function formatStatus(sample) {
  return `CLI target: ${sample.targetLabel} · ${sample.diagnosticSummary}`;
}

export function initMermaidTabs() {
  const inEl = document.getElementById('mmd-in');
  const outEl = document.getElementById('mmd-out');
  const statusEl = document.getElementById('mmd-status');
  const buttons = document.querySelectorAll('[data-mmd]');
  if (!inEl || !outEl || buttons.length === 0) return;

  function applySample(key) {
    const sample = MERMAID_SAMPLES[key];
    if (!sample) return;
    inEl.textContent = sample.input;
    outEl.textContent = sample.output;
    if (statusEl) {
      statusEl.textContent = formatStatus(sample);
    }
  }

  const initialBtn = document.querySelector('[data-mmd].active') ?? buttons[0];
  if (initialBtn?.dataset.mmd) {
    applySample(initialBtn.dataset.mmd);
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      applySample(btn.dataset.mmd);
    });
  });
}
