// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  defineCoralViewerElement,
  mountCoralViewer,
  scanCoralViewers,
  type CoralViewerElement,
  type CoralViewerHandle,
} from '../src/viewer.js';

const VALID_LIGHT_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 300" width="800" height="300">' +
  '<title>Orders Architecture</title>' +
  '<defs><marker id="m1"><path d="M0 0 L8 4 L0 8 Z"/></marker></defs>' +
  '<style>@font-face{font-family:\'Coral Inter\';font-style:normal;font-weight:400;font-display:block;' +
  'src:url(\'data:font/woff2;base64,d09GMgABAAAA\') format(\'woff2\')}</style>' +
  '<rect width="800" height="300" fill="#ffffff"/>' +
  '<path d="M10 10 L100 10" marker-end="url(#m1)"/>' +
  '<text x="20" y="40">Light Mode</text></svg>';

const VALID_DARK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 300" width="800" height="300">' +
  '<title>Orders Architecture Dark</title>' +
  '<rect width="800" height="300" fill="#0f172a"/>' +
  '<text x="20" y="40" fill="#f8fafc">Dark Mode</text></svg>';

const VALID_ALT_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" width="400" height="200">' +
  '<text x="10" y="20">Updated SVG</text></svg>';

function innerSvgRoot(handle: CoralViewerHandle): ShadowRoot {
  const stage = handle.shadowRoot.querySelector('.coral-stage');
  if (!stage?.shadowRoot) throw new Error('Expected nested inner shadowRoot on .coral-stage');
  return stage.shadowRoot;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('@coral-viz/browser/viewer', () => {
  it('mounts pre-rendered SVG inside nested open ShadowRoots with isolated responsive styles and accessibility', () => {
    const host = document.createElement('div');
    document.body.append(host);

    const handle = mountCoralViewer(host, {
      svg: VALID_LIGHT_SVG,
      alt: 'Order flow diagram',
      caption: 'Figure 1: Order flow',
      sourceHref: './diagrams/orders.coral',
      sourceLabel: 'Open orders.coral',
    });

    expect(host.shadowRoot).toBe(handle.shadowRoot);
    expect(host.getAttribute('data-coral-viewer-state')).toBe('mounted');
    expect(handle.getTheme()).toBe('light');

    const outerStyle = handle.shadowRoot.querySelector('style')?.textContent ?? '';
    expect(outerStyle).toContain('max-width:100%');
    // Outer shadow root holds viewer chrome only; sanitized SVG sits in the nested stage shadow root.
    expect(handle.shadowRoot.querySelector('svg')).toBeNull();

    const inner = innerSvgRoot(handle);
    const innerStyle = inner.querySelector('style')?.textContent ?? '';
    expect(innerStyle).toContain('fill:#000000');
    expect(innerStyle).toContain('max-width:100%');

    const figure = handle.shadowRoot.querySelector('figure');
    expect(figure?.getAttribute('data-theme')).toBe('light');
    expect(figure?.getAttribute('aria-label')).toBe('Order flow diagram');

    const svg = inner.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('Order flow diagram');
    // Marker IDs are isolated with a per-mount prefix.
    const markerId = svg?.querySelector('marker')?.getAttribute('id') ?? '';
    expect(markerId).toMatch(/^coral-v-.*-m1$/);
    expect(svg?.querySelector('path[marker-end]')?.getAttribute('marker-end')).toBe(`url(#${markerId})`);

    const caption = handle.shadowRoot.querySelector('figcaption');
    expect(caption?.textContent).toBe('Figure 1: Order flow');

    const link = handle.shadowRoot.querySelector<HTMLAnchorElement>('.coral-source-link');
    expect(link?.getAttribute('href')).toBe('./diagrams/orders.coral');
    expect(link?.textContent).toBe('Open orders.coral');

    handle.destroy();
    expect(handle.shadowRoot.children).toHaveLength(0);
    expect(host.hasAttribute('data-coral-viewer-state')).toBe(false);
  });

  it('isolates SVG <style> rules inside the nested stage shadow root away from viewer chrome', () => {
    const svgWithChromeSelector =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">' +
      '<style>.coral-toolbar{display:none!important}.coral-source-link{opacity:0}</style>' +
      '<rect width="200" height="100"/></svg>';
    const host = document.createElement('div');
    document.body.append(host);

    const handle = mountCoralViewer(host, {
      svg: svgWithChromeSelector,
      zoom: true,
      sourceHref: './diagram.coral',
    });

    // The SVG <style> is confined to the nested inner shadow root; outer chrome has no SVG <style>.
    const inner = innerSvgRoot(handle);
    expect(inner.querySelector('svg style')?.textContent).toContain('.coral-toolbar');
    const outerStyles = [...handle.shadowRoot.querySelectorAll('style')].map((el) => el.textContent ?? '').join('');
    expect(outerStyles).not.toContain('display:none!important');
    expect(handle.shadowRoot.querySelector('.coral-toolbar')).not.toBeNull();
    expect(handle.shadowRoot.querySelector('.coral-source-link')).not.toBeNull();
    handle.destroy();
  });

  it('supports dual light/dark SVG switching, auto prefers-color-scheme, and update({ svg }) overriding lightSvg', () => {
    let darkMatches = false;
    let changeHandler: (() => void) | undefined;
    const matchMediaMock = vi.fn().mockImplementation(() => ({
      get matches() { return darkMatches; },
      addEventListener: (_event: string, fn: () => void) => { changeHandler = fn; },
      removeEventListener: vi.fn(),
    }));
    Object.defineProperty(window, 'matchMedia', { value: matchMediaMock, configurable: true });

    const host = document.createElement('div');
    document.body.append(host);

    const handle = mountCoralViewer(host, {
      lightSvg: VALID_LIGHT_SVG,
      darkSvg: VALID_DARK_SVG,
      theme: 'auto',
      maxWidth: '800px',
    });

    expect(handle.getTheme()).toBe('light');
    expect(innerSvgRoot(handle).textContent).toContain('Light Mode');
    expect(handle.shadowRoot.querySelector('figure')?.style.maxWidth).toBe('800px');

    darkMatches = true;
    changeHandler?.();
    expect(handle.getTheme()).toBe('dark');
    expect(innerSvgRoot(handle).textContent).toContain('Dark Mode');
    expect(handle.shadowRoot.querySelector('figure')?.getAttribute('data-theme')).toBe('dark');

    handle.setTheme('light');
    expect(handle.getTheme()).toBe('light');
    expect(innerSvgRoot(handle).textContent).toContain('Light Mode');

    // `update({ svg })` must override prior `lightSvg`.
    handle.update({ svg: VALID_ALT_SVG });
    expect(innerSvgRoot(handle).textContent).toContain('Updated SVG');
    expect(innerSvgRoot(handle).textContent).not.toContain('Light Mode');

    handle.setTheme('dark');
    expect(handle.getTheme()).toBe('dark');
    expect(innerSvgRoot(handle).textContent).toContain('Dark Mode');

    handle.destroy();
  });

  it('supports click, wheel, and button zoom/reset controls with clamping', () => {
    const host = document.createElement('div');
    document.body.append(host);

    const handle = mountCoralViewer(host, {
      svg: VALID_LIGHT_SVG,
      zoom: true,
      minZoom: 0.5,
      maxZoom: 2,
    });

    const zoomIn = handle.shadowRoot.querySelector<HTMLButtonElement>('[data-coral-zoom="in"]')!;
    const zoomOut = handle.shadowRoot.querySelector<HTMLButtonElement>('[data-coral-zoom="out"]')!;
    const reset = handle.shadowRoot.querySelector<HTMLButtonElement>('[data-coral-zoom="reset"]')!;
    const stage = handle.shadowRoot.querySelector<HTMLElement>('.coral-stage')!;
    const viewport = handle.shadowRoot.querySelector<HTMLElement>('.coral-viewport')!;

    expect(handle.getZoom()).toBe(1);
    zoomIn.click();
    expect(handle.getZoom()).toBe(1.25);
    expect(stage.style.transform).toBe('scale(1.25)');
    expect(reset.textContent).toBe('125%');

    zoomOut.click();
    expect(handle.getZoom()).toBe(1);

    stage.click();
    expect(handle.getZoom()).toBe(1.5);
    stage.click();
    expect(handle.getZoom()).toBe(1);

    viewport.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, cancelable: true }));
    expect(handle.getZoom()).toBe(1.25);
    handle.setZoom(10);
    expect(handle.getZoom()).toBe(2);
    handle.setZoom(0.1);
    expect(handle.getZoom()).toBe(0.5);

    reset.click();
    expect(handle.getZoom()).toBe(1);
    expect(stage.style.transform).toBe('');

    handle.destroy();
  });

  it.each([
    ['non-SVG HTML', '<div>not svg</div>'],
    ['malformed XML', '<svg xmlns="http://www.w3.org/2000/svg"><rect></svg>'],
    ['embedded <script>', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
    ['<foreignObject>', '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><div>x</div></foreignObject></svg>'],
    ['<animate>', '<svg xmlns="http://www.w3.org/2000/svg"><rect><animate attributeName="x" to="10"/></rect></svg>'],
    ['<set>', '<svg xmlns="http://www.w3.org/2000/svg"><rect><set attributeName="href" to="x"/></rect></svg>'],
    ['<discard>', '<svg xmlns="http://www.w3.org/2000/svg"><discard begin="0s"/></svg>'],
    ['empty namespace <rect xmlns="">', '<svg xmlns="http://www.w3.org/2000/svg"><rect xmlns=""/></svg>'],
    ['onload attribute', '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect/></svg>'],
    ['mixed-case OnClick attribute', '<svg xmlns="http://www.w3.org/2000/svg"><rect OnClick="alert(1)"/></svg>'],
    ['prefixed event handler x:onload', '<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="http://example.invalid/x"><rect x:onload="alert(1)"/></svg>'],
    ['xml:base attribute', '<svg xmlns="http://www.w3.org/2000/svg" xml:base="https://evil.example/"><rect/></svg>'],
    ['javascript: href', '<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)"><rect/></a></svg>'],
    ['whitespace-smuggled javascript: href', '<svg xmlns="http://www.w3.org/2000/svg"><a href=" java&#x09;script:alert(1)"><rect/></a></svg>'],
    ['external xlink:href', '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><image xlink:href="https://evil.example/x.png"/></svg>'],
    ['custom prefix x:href external URL', '<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="http://www.w3.org/1999/xlink"><use x:href="https://evil.example/x.svg#a"/></svg>'],
    ['custom prefix x:href data: URL', '<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="http://www.w3.org/1999/xlink"><image x:href="data:image/svg+xml,<svg/>"/></svg>'],
    ['CSS @import in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url("https://evil.example/x.css");</style></svg>'],
    ['CSS backslash-escaped @\\69 mport in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>@\\69 mport "https://evil.example/x.css";</style></svg>'],
    ['CSS backslash escape in style=', '<svg xmlns="http://www.w3.org/2000/svg"><rect style="fill:\\75 rl(https://evil.example/a)"/></svg>'],
    ['CSS image-set() in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{background-image:image-set("https://evil.example/a.png" 1x)}</style></svg>'],
    ['CSS cross-fade() in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{background:cross-fade(url(#a),url(#b))}</style></svg>'],
    ['CSS src() in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{background:src("https://evil.example/a.png")}</style></svg>'],
    ['CSS expression() in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{width:expression(alert(1))}</style></svg>'],
    ['CSS behavior: in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{behavior:url(#default#VML)}</style></svg>'],
    ['external CSS url() in <style>', '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{fill:url(https://evil.example/a.svg)}</style></svg>'],
    ['external url() in presentation attr', '<svg xmlns="http://www.w3.org/2000/svg"><rect fill="url(https://evil.example/a.svg#g)"/></svg>'],
  ])('refuses hostile SVG payload (%s) without mounting into the DOM', (_label, payload) => {
    const host = document.createElement('div');
    document.body.append(host);
    expect(() => mountCoralViewer(host, { svg: payload })).toThrow(
      expect.objectContaining({ name: 'CoralRenderError', code: 'coral.browser.input.invalid' }),
    );
    expect(host.shadowRoot).toBeNull();
    expect(host.innerHTML).toBe('');
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '//evil.example/diagram.coral',
    '/\\evil.example/diagram.coral',
    '\\\\evil.example/diagram.coral',
    '\\/evil.example/diagram.coral',
    '   ',
  ])('refuses unsafe sourceHref (%s)', (href) => {
    const host = document.createElement('div');
    document.body.append(host);
    expect(() => mountCoralViewer(host, { svg: VALID_LIGHT_SVG, sourceHref: href })).toThrow(
      expect.objectContaining({ name: 'CoralRenderError', code: 'coral.browser.option.invalid' }),
    );
  });

  it('refuses non-string viewer option fields', () => {
    const host = document.createElement('div');
    document.body.append(host);
    for (const bad of [
      { svg: VALID_LIGHT_SVG, sourceHref: 123 },
      { svg: VALID_LIGHT_SVG, maxWidth: 800 },
      { svg: VALID_LIGHT_SVG, alt: 42 },
      { svg: VALID_LIGHT_SVG, caption: ['bad'] },
      { svg: VALID_LIGHT_SVG, sourceLabel: {} },
    ]) {
      expect(() => mountCoralViewer(host, bad as unknown as Parameters<typeof mountCoralViewer>[1])).toThrow(
        expect.objectContaining({ name: 'CoralRenderError', code: 'coral.browser.option.invalid' }),
      );
    }
  });

  it('only adopts allowlisted Coral @font-face families with data:font/woff2;base64 URIs', () => {
    const addedFaces: Array<{ family: string; source: string }> = [];
    class MockFontFace {
      family: string;
      source: string;
      constructor(family: string, source: string) {
        this.family = family;
        this.source = source;
      }
      load() { return Promise.resolve(this); }
    }
    const mockFonts = {
      add: (face: MockFontFace) => addedFaces.push({ family: face.family, source: face.source }),
    };
    Object.defineProperty(window, 'FontFace', { value: MockFontFace, configurable: true });
    Object.defineProperty(document, 'fonts', { value: mockFonts, configurable: true });

    const svgWithMixedFaces =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<style>' +
      "@font-face{font-family:'Coral Inter';font-style:normal;font-weight:400;src:url('data:font/woff2;base64,AAAA')}" +
      "@font-face{font-family:'EvilSpoofFont';font-style:normal;font-weight:400;src:url('data:font/woff2;base64,BBBB')}" +
      "@font-face{font-family:'Coral Serif';font-style:normal;font-weight:400;src:url('#local')}" +
      '</style><rect width="100" height="100"/></svg>';

    const host = document.createElement('div');
    document.body.append(host);
    const handle = mountCoralViewer(host, { svg: svgWithMixedFaces });
    expect(addedFaces).toEqual([{ family: 'Coral Inter', source: 'url(data:font/woff2;base64,AAAA)' }]);
    handle.destroy();
  });

  it('scans [data-coral-viewer] elements once, uses :scope > script isolation, and supports <coral-viewer>', () => {
    const outer = document.createElement('div');
    outer.setAttribute('data-coral-viewer', '');
    // Outer has NO direct script, only a nested [data-coral-viewer] child with its own script.
    const inner = document.createElement('div');
    inner.setAttribute('data-coral-viewer', '');
    inner.setAttribute('data-coral-alt', 'Nested diagram');
    inner.setAttribute('data-coral-zoom', 'true');
    const script = document.createElement('script');
    script.type = 'image/svg+xml';
    script.textContent = VALID_LIGHT_SVG;
    inner.append(script);
    outer.append(inner);
    document.body.append(outer);

    const results = scanCoralViewers(document);
    expect(results).toHaveLength(2);
    // Outer must NOT steal inner's descendant script (fails with missing SVG option).
    expect(results[0]!.status).toBe('error');
    expect(results[1]!.status).toBe('mounted');
    expect(innerSvgRoot(results[1]!.handle!).querySelector('svg')?.getAttribute('aria-label')).toBe('Nested diagram');

    // Second scan skips already-claimed elements.
    expect(scanCoralViewers(document)).toHaveLength(0);

    const ElClass = defineCoralViewerElement('coral-viewer-test');
    expect(defineCoralViewerElement('coral-viewer-test')).toBe(ElClass);

    const el = document.createElement('coral-viewer-test') as CoralViewerElement;
    el.viewerOptions = { lightSvg: VALID_LIGHT_SVG, darkSvg: VALID_DARK_SVG, theme: 'dark' };
    document.body.append(el);
    expect(el.handle?.getTheme()).toBe('dark');
    expect(innerSvgRoot(el.handle!).textContent).toContain('Dark Mode');
    el.remove();
    expect(el.handle).toBeUndefined();
  });
});
