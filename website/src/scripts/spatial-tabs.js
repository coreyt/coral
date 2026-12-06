import '../styles/fonts.js';
import '../styles/tokens.css';
import '../styles/layout.css';
import '../styles/components.css';

import archSvg from '../assets/diagrams/architecture-anemone.svg';
import flowchartSvg from '../assets/diagrams/flowchart-lowfi.svg';
import sequenceSvg from '../assets/diagrams/sequence-hifi.svg';
import aimlSvg from '../assets/diagrams/example-aiml.svg';
import { SURFACE_TEXT_SOURCES } from '../data/diagram-sources.js';
import { GENERATED_TEXT_FIXTURES } from '../data/generated-text-fixtures.js';
import { initSiteLinks } from './site-links.js';

initSiteLinks();

const aimlImg = document.getElementById('learn-aiml-svg');
if (aimlImg) {
  aimlImg.src = aimlSvg;
}

const refusalEl = document.getElementById('learn-penetration-cli');
if (refusalEl) {
  refusalEl.textContent = GENERATED_TEXT_FIXTURES.penetrationRefusalOutput;
}

const NOTATIONS = {
  architecture: {
    style: 'anemone',
    svg: archSvg,
    alt: SURFACE_TEXT_SOURCES.arch.alt,
    source: SURFACE_TEXT_SOURCES.arch.code,
    comment: GENERATED_TEXT_FIXTURES.spatialCommentArch,
    ascii: GENERATED_TEXT_FIXTURES.spatialDocArch,
  },
  flowchart: {
    style: 'lowfi',
    svg: flowchartSvg,
    alt: SURFACE_TEXT_SOURCES.flowchart.alt,
    source: SURFACE_TEXT_SOURCES.flowchart.code,
    comment: GENERATED_TEXT_FIXTURES.spatialCommentFlowchart,
    ascii: GENERATED_TEXT_FIXTURES.spatialDocFlowchart,
  },
  sequence: {
    style: 'hifi',
    svg: sequenceSvg,
    alt: SURFACE_TEXT_SOURCES.sequence.alt,
    source: SURFACE_TEXT_SOURCES.sequence.code,
    comment: GENERATED_TEXT_FIXTURES.spatialCommentSequence,
    ascii: GENERATED_TEXT_FIXTURES.spatialDocSequence,
  },
};

function buildCliCommand(notation, mode) {
  if (mode === 'svg') {
    return `npx -y --package=@coral-viz/render -- coral render --format svg --style ${notation.style} diagram.coral`;
  }
  if (mode === 'comment') {
    return 'npx -y --package=@coral-viz/render -- coral render --format ascii --profile comment --comment slash diagram.coral';
  }
  return 'npx -y --package=@coral-viz/render -- coral render --format ascii diagram.coral';
}

let activeNotation = 'architecture';
let activeMode = 'svg';

const previewEl = document.getElementById('spatial-preview');
const sourceEl = document.getElementById('spatial-source');
const cmdEl = document.getElementById('spatial-cli-cmd');

function renderSpatialPreview() {
  const entry = NOTATIONS[activeNotation];
  if (!entry || !previewEl) return;
  if (sourceEl) sourceEl.textContent = entry.source;
  if (cmdEl) cmdEl.textContent = buildCliCommand(entry, activeMode);

  previewEl.replaceChildren();
  if (activeMode === 'svg') {
    const img = document.createElement('img');
    img.src = entry.svg;
    img.alt = entry.alt;
    previewEl.appendChild(img);
  } else {
    const pre = document.createElement('pre');
    pre.className = 'ascii-preview';
    pre.tabIndex = 0;
    pre.textContent = activeMode === 'comment' ? entry.comment : entry.ascii;
    previewEl.appendChild(pre);
  }
}

document.querySelectorAll('[data-spatial-notation]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-spatial-notation]').forEach((other) => {
      other.classList.remove('active');
      other.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    activeNotation = btn.dataset.spatialNotation;
    renderSpatialPreview();
  });
});

document.querySelectorAll('[data-spatial-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-spatial-mode]').forEach((other) => {
      other.classList.remove('active');
      other.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    activeMode = btn.dataset.spatialMode;
    renderSpatialPreview();
  });
});

renderSpatialPreview();
