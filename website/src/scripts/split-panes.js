// Draggable & keyboard-accessible split-pane dividers (Hero & Section 01)

export function initSplitPanes() {
  let activeSplit = null;

  function setSplitPct(container, handle, pct) {
    const clamped = Math.max(24, Math.min(68, pct));
    container.style.setProperty('--split-pct', `${clamped.toFixed(2)}%`);
    handle.setAttribute('aria-valuenow', String(Math.round(clamped)));
  }

  document.querySelectorAll('[data-split-container]').forEach((container) => {
    const handle = container.querySelector('.split-handle');
    if (!handle) return;

    const initialPct = parseFloat(container.style.getPropertyValue('--split-pct')) || 47;
    handle.setAttribute('aria-valuemin', '24');
    handle.setAttribute('aria-valuemax', '68');
    if (!handle.hasAttribute('aria-valuenow')) {
      handle.setAttribute('aria-valuenow', String(Math.round(initialPct)));
    }

    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      activeSplit = { container, handle };
      handle.classList.add('is-resizing');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    handle.addEventListener('keydown', (e) => {
      const cur = parseFloat(getComputedStyle(container).getPropertyValue('--split-pct')) || initialPct;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSplitPct(container, handle, cur - 3);
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSplitPct(container, handle, cur + 3);
      }
    });
  });

  window.addEventListener('pointermove', (e) => {
    if (!activeSplit) return;
    const rect = activeSplit.container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setSplitPct(activeSplit.container, activeSplit.handle, pct);
  });

  const stopResize = () => {
    if (!activeSplit) return;
    activeSplit.handle.classList.remove('is-resizing');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    activeSplit = null;
  };
  window.addEventListener('pointerup', stopResize);
  window.addEventListener('pointercancel', stopResize);
}
