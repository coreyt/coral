import { SURFACE_SOURCES } from '../data/samples.js';

export function initSurfaceTabs() {
  const codeEl = document.getElementById('surface-code');
  const renderEl = document.getElementById('surface-render');
  const buttons = document.querySelectorAll('[data-surface]');
  if (!codeEl || !renderEl || buttons.length === 0) return;

  function renderSample(key) {
    const sample = SURFACE_SOURCES[key];
    if (!sample) return;
    codeEl.textContent = sample.code;
    renderEl.replaceChildren();
    if (sample.image) {
      const img = document.createElement('img');
      img.src = sample.image;
      img.alt = sample.alt;
      renderEl.appendChild(img);
    } else if (sample.ascii) {
      const pre = document.createElement('div');
      pre.className = 'ascii-preview';
      pre.tabIndex = 0;
      pre.textContent = sample.ascii;
      renderEl.appendChild(pre);
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      renderSample(btn.dataset.surface);
    });
  });
}
