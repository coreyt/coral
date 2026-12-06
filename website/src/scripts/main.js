import '../styles/fonts.js';
import '../styles/tokens.css';
import '../styles/layout.css';
import '../styles/components.css';

import { initHeroWorkbench } from './hero-workbench.js';
import { initSplitPanes } from './split-panes.js';
import { initSurfaceTabs } from './surface-tabs.js';
import { initMermaidTabs } from './mermaid-tabs.js';
import { initSiteLinks } from './site-links.js';

initSiteLinks();
initHeroWorkbench();
initSplitPanes();
initSurfaceTabs();
initMermaidTabs();
