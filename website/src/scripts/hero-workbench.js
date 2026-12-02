// Interactive Pinned-Reflow Hero Workbench
// - Drag or keyboard-arrow Web App, Orders API, Orders DB, Worker (clamped strictly inside canvas)
// - Edit or delete "@ (x, y) pinned" text (or click × / pin dot / press P) without deleting rows
// - 3 trailing empty pad lines swap out on "+ Add dead-letter queue" so editor height never jumps
// - Pinned boxes stay frozen at 0px drift; unpinned boxes visibly reflow

const CANVAS_W = 560;
const CANVAS_H = 300;
const PAD = 8;

function clampNode(node, x, y) {
  return {
    x: Math.max(PAD, Math.min(CANVAS_W - node.w - PAD, Math.round(x))),
    y: Math.max(PAD, Math.min(CANVAS_H - node.h - PAD, Math.round(y))),
  };
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh, margin = 10) {
  return (
    ax < bx + bw + margin &&
    ax + aw + margin > bx &&
    ay < by + bh + margin &&
    ay + ah + margin > by
  );
}

export function initHeroWorkbench() {
  const svg = document.getElementById('hero-canvas-svg');
  const toggleBtn = document.getElementById('demo-toggle-btn');
  if (!svg || !toggleBtn) return;

  const nodes = {
    client: { id: 'client', label: 'Web App', w: 108, h: 52, x: 12, y: 74, pinned: true, base: { x: 12, y: 74 }, reflow: { x: 24, y: 122 } },
    api: { id: 'api', label: 'Orders API', w: 118, h: 52, x: 178, y: 74, pinned: true, base: { x: 178, y: 74 }, reflow: { x: 192, y: 122 } },
    db: { id: 'db', label: 'Orders DB', w: 122, h: 52, x: 376, y: 18, pinned: true, base: { x: 376, y: 18 }, reflow: { x: 398, y: 12 } },
    worker: { id: 'worker', label: 'Worker', w: 122, h: 52, x: 376, y: 118, pinned: true, base: { x: 376, y: 118 }, reflow: { x: 398, y: 104 } },
  };
  const dlqNode = { w: 140, h: 48, x: 367, y: 206 };

  let added = false;
  let selectedId = null;
  let dragState = null;

  const addedRows = document.querySelectorAll('[data-added]');
  const padRows = document.querySelectorAll('[data-pad-row]');
  const dlqEl = document.getElementById('node-dlq');
  const edgeDlqEl = document.getElementById('edge-dlq');
  const stateNote = document.getElementById('demo-state-note');
  const canvasStatus = document.getElementById('canvas-status');
  const lnMap = [
    ['ln-gap', '7', '8'],
    ['ln-e1', '8', '9'],
    ['ln-e2', '9', '10'],
    ['ln-e3', '10', '11'],
    ['ln-e4', '11', '12'],
  ];

  function placeDlq() {
    const w = nodes.worker;
    const x = w.x + (w.w - dlqNode.w) / 2;
    let y = w.y + w.h + 34;
    if (y + dlqNode.h > CANVAS_H - PAD) {
      y = w.y - dlqNode.h - 34;
    }
    const clamped = clampNode(dlqNode, x, y);
    dlqNode.x = clamped.x;
    dlqNode.y = clamped.y;
    dlqEl.setAttribute('transform', `translate(${dlqNode.x}, ${dlqNode.y})`);
  }

  function routeEdge(groupId, src, dst, srcOffsetY = 0) {
    const g = document.getElementById(groupId);
    if (!g) return;
    const line = g.querySelector('.edge-line');
    const head = g.querySelector('.edge-head');

    const scx = src.x + src.w / 2;
    const scy = src.y + src.h / 2 + srcOffsetY;
    const dcx = dst.x + dst.w / 2;
    const dcy = dst.y + dst.h / 2;
    const dx = dcx - scx;
    const dy = dcy - scy;

    let pathD = '';
    let headD = '';

    if (Math.abs(dx) >= Math.abs(dy) * 0.72) {
      const goingRight = dx >= 0;
      const sx = goingRight ? src.x + src.w : src.x;
      const sy = Math.max(src.y + 8, Math.min(src.y + src.h - 8, scy));
      const tx = goingRight ? dst.x - 2 : dst.x + dst.w + 2;
      const ty = dcy;
      const midX = Math.round((sx + tx) / 2);
      pathD = `M ${sx} ${sy} L ${midX} ${sy} L ${midX} ${ty} L ${tx} ${ty}`;
      headD = goingRight
        ? `M ${tx - 6} ${ty - 4} L ${tx} ${ty} L ${tx - 6} ${ty + 4}`
        : `M ${tx + 6} ${ty - 4} L ${tx} ${ty} L ${tx + 6} ${ty + 4}`;
    } else {
      const goingDown = dy >= 0;
      const sx = scx;
      const sy = goingDown ? src.y + src.h : src.y;
      const tx = dcx;
      const ty = goingDown ? dst.y - 2 : dst.y + dst.h + 2;
      const midY = Math.round((sy + ty) / 2);
      pathD = `M ${sx} ${sy} L ${sx} ${midY} L ${tx} ${midY} L ${tx} ${ty}`;
      headD = goingDown
        ? `M ${tx - 4} ${ty - 6} L ${tx} ${ty} L ${tx + 4} ${ty - 6}`
        : `M ${tx - 4} ${ty + 6} L ${tx} ${ty} L ${tx + 4} ${ty + 6}`;
    }

    line.setAttribute('d', pathD);
    head.setAttribute('d', headD);
  }

  function updateAllEdges() {
    routeEdge('edge-client-api', nodes.client, nodes.api, 0);
    routeEdge('edge-api-db', nodes.api, nodes.db, -8);
    routeEdge('edge-api-worker', nodes.api, nodes.worker, 8);
    routeEdge('edge-worker-db', nodes.worker, nodes.db, 0);
    placeDlq();
    routeEdge('edge-dlq', nodes.worker, dlqNode, 0);
  }

  function updatePinCodeUI(id, skipActiveEdit = false) {
    const node = nodes[id];
    const editEl = document.querySelector(`[data-pin-edit="${id}"]`);
    const clearBtn = document.querySelector(`[data-unpin="${id}"]`);
    const repinBtn = document.querySelector(`[data-repin="${id}"]`);
    const nodeEl = document.getElementById(`node-${id}`);

    if (editEl && !(skipActiveEdit && document.activeElement === editEl)) {
      editEl.textContent = node.pinned ? ` @ (${node.x}, ${node.y}) pinned` : '';
    }
    if (clearBtn) clearBtn.classList.toggle('is-hidden', !node.pinned);
    if (repinBtn) repinBtn.classList.toggle('is-hidden', node.pinned);
    if (nodeEl) {
      nodeEl.classList.toggle('is-unpinned', !node.pinned);
      nodeEl.setAttribute(
        'aria-label',
        node.pinned
          ? `${node.label}, pinned at ${node.x}, ${node.y}`
          : `${node.label}, unpinned at ${node.x}, ${node.y}`,
      );
    }
  }

  function updateStatusUI(movedCount = null) {
    const pinnedCount = Object.values(nodes).filter((n) => n.pinned).length;
    const unpinnedCount = 4 - pinnedCount;
    if (!added) {
      canvasStatus.textContent = `Baseline · ${pinnedCount} of 4 pinned`;
      stateNote.textContent = selectedId
        ? `${nodes[selectedId].label} selected · drag, arrow keys, or edit @ (x, y)`
        : 'Drag or use arrow keys · delete @ (x, y) to unpin';
    } else {
      const moved = movedCount !== null ? movedCount : unpinnedCount;
      if (moved === 0) {
        canvasStatus.textContent = `Reflowed · ${pinnedCount} pinned held (0px drift)`;
        stateNote.textContent = '3 lines added · all 4 pinned nodes held at 0px drift';
      } else {
        canvasStatus.textContent = `Reflowed · ${pinnedCount} pinned held · ${moved} unpinned moved`;
        stateNote.textContent = `3 lines added · ${moved} unpinned ${moved === 1 ? 'box' : 'boxes'} reflowed`;
      }
    }
  }

  function renderNodePosition(id, skipActiveEdit = false) {
    const node = nodes[id];
    const el = document.getElementById(`node-${id}`);
    el.setAttribute('transform', `translate(${node.x}, ${node.y})`);
    updatePinCodeUI(id, skipActiveEdit);
    updateAllEdges();
  }

  function selectNode(id) {
    selectedId = id;
    Object.keys(nodes).forEach((k) => {
      document.getElementById(`node-${k}`).classList.toggle('is-selected', k === id);
      document.querySelector(`[data-node-row="${k}"]`).classList.toggle('is-selected', k === id);
    });
    updateStatusUI();
  }

  function setPinned(id, pinned, skipActiveEdit = false) {
    nodes[id].pinned = pinned;
    updatePinCodeUI(id, skipActiveEdit);
    updateStatusUI();
  }

  function moveNode(id, rawX, rawY, autoPin = true) {
    const node = nodes[id];
    const clamped = clampNode(node, rawX, rawY);
    node.x = clamped.x;
    node.y = clamped.y;
    if (autoPin) node.pinned = true;
    renderNodePosition(id);
    updateStatusUI();
  }

  function clientToSvg(clientX, clientY) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
  }

  Object.keys(nodes).forEach((id) => {
    const el = document.getElementById(`node-${id}`);
    const pinDot = el.querySelector('.node-pin-dot');

    pinDot.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      selectNode(id);
      setPinned(id, false);
    });

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      selectNode(id);
      el.focus();
      const startSvg = clientToSvg(e.clientX, e.clientY);
      dragState = {
        id,
        el,
        offsetX: startSvg.x - nodes[id].x,
        offsetY: startSvg.y - nodes[id].y,
      };
      el.classList.add('is-dragging');
    });

    el.addEventListener('focus', () => selectNode(id));

    el.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 20 : 8;
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveNode(id, nodes[id].x - step, nodes[id].y, true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); moveNode(id, nodes[id].x + step, nodes[id].y, true); }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveNode(id, nodes[id].x, nodes[id].y - step, true); }
      if (e.key === 'ArrowDown') { e.preventDefault(); moveNode(id, nodes[id].x, nodes[id].y + step, true); }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setPinned(id, !nodes[id].pinned);
      }
    });
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragState) return;
    const pt = clientToSvg(e.clientX, e.clientY);
    moveNode(dragState.id, pt.x - dragState.offsetX, pt.y - dragState.offsetY, true);
  });

  const endDrag = () => {
    if (!dragState) return;
    dragState.el.classList.remove('is-dragging');
    dragState = null;
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  svg.addEventListener('pointerdown', (e) => {
    if (e.target === svg) selectNode(null);
  });

  Object.keys(nodes).forEach((id) => {
    const editEl = document.querySelector(`[data-pin-edit="${id}"]`);
    const clearBtn = document.querySelector(`[data-unpin="${id}"]`);
    const repinBtn = document.querySelector(`[data-repin="${id}"]`);

    clearBtn.addEventListener('click', () => {
      selectNode(id);
      setPinned(id, false);
    });

    repinBtn.addEventListener('click', () => {
      selectNode(id);
      setPinned(id, true);
    });

    editEl.addEventListener('focus', () => selectNode(id));

    editEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        editEl.blur();
      }
    });

    editEl.addEventListener('input', () => {
      const txt = editEl.textContent.trim();
      if (txt === '') {
        setPinned(id, false, true);
        return;
      }
      const match = txt.match(/(-?\d+)\s*,\s*(-?\d+)/);
      if (match) {
        const clamped = clampNode(nodes[id], parseInt(match[1], 10), parseInt(match[2], 10));
        nodes[id].x = clamped.x;
        nodes[id].y = clamped.y;
        nodes[id].pinned = true;
        renderNodePosition(id, true);
        updateStatusUI();
      }
    });

    editEl.addEventListener('blur', () => {
      const txt = editEl.textContent.trim();
      const match = txt.match(/(-?\d+)\s*,\s*(-?\d+)/);
      if (txt !== '' && match) {
        const clamped = clampNode(nodes[id], parseInt(match[1], 10), parseInt(match[2], 10));
        nodes[id].x = clamped.x;
        nodes[id].y = clamped.y;
        nodes[id].pinned = true;
        renderNodePosition(id, false);
      } else {
        setPinned(id, false, false);
      }
      updateStatusUI();
    });
  });

  toggleBtn.addEventListener('click', () => {
    added = !added;
    toggleBtn.setAttribute('aria-pressed', String(added));
    toggleBtn.textContent = added ? 'Reset' : '+ Add dead-letter queue';
    addedRows.forEach((r) => r.classList.toggle('is-hidden', !added));
    padRows.forEach((r) => r.classList.toggle('is-hidden', added));
    lnMap.forEach(([id, a, b]) => {
      document.getElementById(id).textContent = added ? b : a;
    });

    let movedCount = 0;
    const pinnedList = Object.values(nodes).filter((n) => n.pinned);

    Object.values(nodes).forEach((node) => {
      if (!node.pinned) {
        const target = added ? node.reflow : node.base;
        let cand = clampNode(node, target.x, target.y);
        for (let attempt = 0; attempt < 6; attempt++) {
          const hitsPinned = pinnedList.some((p) =>
            rectsOverlap(cand.x, cand.y, node.w, node.h, p.x, p.y, p.w, p.h),
          );
          if (!hitsPinned) break;
          cand = clampNode(node, cand.x, cand.y + (attempt % 2 === 0 ? 44 : -44));
        }
        if (cand.x !== node.x || cand.y !== node.y) {
          node.x = cand.x;
          node.y = cand.y;
          movedCount++;
        }
        renderNodePosition(node.id);
      }
    });

    updateAllEdges();
    dlqEl.style.opacity = added ? '1' : '0';
    edgeDlqEl.style.opacity = added ? '1' : '0';
    updateStatusUI(movedCount);
  });

  updateAllEdges();
  updateStatusUI();
}
