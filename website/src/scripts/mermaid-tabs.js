import { MERMAID_SAMPLES } from '../data/samples.js';

export function initMermaidTabs() {
  const inEl = document.getElementById('mmd-in');
  const outEl = document.getElementById('mmd-out');
  const buttons = document.querySelectorAll('[data-mmd]');
  if (!inEl || !outEl || buttons.length === 0) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const sample = MERMAID_SAMPLES[btn.dataset.mmd];
      if (!sample) return;
      inEl.textContent = sample.input;
      outEl.textContent = sample.output;
    });
  });
}
