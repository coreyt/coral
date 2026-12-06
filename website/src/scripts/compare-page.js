import '../styles/fonts.js';
import '../styles/tokens.css';
import '../styles/layout.css';
import '../styles/components.css';

import { initSiteLinks } from './site-links.js';

initSiteLinks();

const DIFF_VIEWS = {
  coral: {
    label: 'order-service.coral (+3 lines)',
    body: `  worker service as "Order Worker"
+ dlq queue as "Dead-Letter Queue"
  worker -> orders [data] as "updates"
+ worker -> dlq as "max retries"
+ constraint dlq_below: node dlq below node worker`,
  },
  excalidraw: {
    label: 'order-service.excalidraw (+418 / -392 JSON churn)',
    body: `- "version": 42, "versionNonce": 1938471203, "updated": 1733501204118,
+ "version": 43, "versionNonce": 884120934,  "updated": 1733501298401,
- "x": 178.42, "y": 74.18, "boundElements": [{"id": "e2", "type": "arrow"}],
+ "x": 218.00, "y": 74.18, "boundElements": [{"id": "e2", "type": "arrow"}, {"id": "e5", "type": "arrow"}],
  // ... +414 lines of canvas element ids, seeds, and point arrays`,
  },
};

const diffLabel = document.getElementById('compare-diff-label');
const diffBody = document.getElementById('compare-diff-body');

document.querySelectorAll('[data-compare-diff]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-compare-diff]').forEach((other) => {
      other.classList.remove('active');
      other.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    const view = DIFF_VIEWS[btn.dataset.compareDiff];
    if (view && diffLabel && diffBody) {
      diffLabel.textContent = view.label;
      diffBody.textContent = view.body;
    }
  });
});
