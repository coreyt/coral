import '../styles/fonts.js';
import '../styles/tokens.css';
import '../styles/layout.css';
import '../styles/components.css';

import { EXAMPLE_CARDS } from '../data/examples-data.js';
import { editorExampleUrl } from '../data/links.js';
import { initSiteLinks } from './site-links.js';

const gridEl = document.getElementById('examples-grid');

function createCard(item) {
  const card = document.createElement('article');
  card.className = 'example-card';
  card.dataset.exampleCard = item.id;

  const head = document.createElement('div');
  head.className = 'example-card-head';

  const title = document.createElement('h3');
  title.textContent = item.name;

  const meta = document.createElement('span');
  meta.className = 'example-meta';
  meta.textContent = `${item.notation} · ${item.edition}`;

  head.append(title, meta);

  const desc = document.createElement('p');
  desc.className = 'prose-block';
  desc.textContent = item.description;

  const frame = document.createElement('div');
  frame.className = 'svg-frame';
  const img = document.createElement('img');
  img.src = item.image;
  img.alt = `${item.name} (${item.notation} diagram preview)`;
  frame.appendChild(img);

  const actions = document.createElement('div');
  actions.className = 'example-actions';

  const openLink = document.createElement('a');
  openLink.className = 'btn-primary-paper';
  openLink.href = editorExampleUrl(item.id);
  openLink.dataset.editorExample = item.id;
  openLink.textContent = 'Open in Coral';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'btn-secondary';
  toggleBtn.dataset.toggleSource = item.id;
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.textContent = 'Inspect .coral';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn-secondary';
  copyBtn.textContent = 'Copy .coral';

  actions.append(openLink, toggleBtn, copyBtn);

  const drawer = document.createElement('div');
  drawer.className = 'source-drawer';
  drawer.dataset.sourceDrawer = item.id;
  drawer.hidden = true;

  const pre = document.createElement('pre');
  pre.className = 'mono-block';
  pre.tabIndex = 0;
  pre.textContent = item.code;
  drawer.appendChild(pre);

  toggleBtn.addEventListener('click', () => {
    const isHidden = drawer.hidden;
    drawer.hidden = !isHidden;
    toggleBtn.setAttribute('aria-expanded', String(isHidden));
    toggleBtn.textContent = isHidden ? 'Hide .coral' : 'Inspect .coral';
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(item.code);
      copyBtn.textContent = 'Copied';
      setTimeout(() => {
        copyBtn.textContent = 'Copy .coral';
      }, 1400);
    } catch {
      copyBtn.textContent = 'Copy manually';
      setTimeout(() => {
        copyBtn.textContent = 'Copy .coral';
      }, 1400);
    }
  });

  card.append(head, desc, frame, actions, drawer);
  return card;
}

if (gridEl) {
  for (const item of EXAMPLE_CARDS) {
    gridEl.appendChild(createCard(item));
  }
}

initSiteLinks();
