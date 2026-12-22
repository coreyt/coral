import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CoralMarkdownRenderError,
  formatCoralFigureHtml,
  parseCoralFenceMeta,
  renderCoralMarkdownBlock,
  resolveExternalCoralSource,
  scopeSvgDomIds,
  validateCoralSourceHref,
} from '../src/markdown/core.js';
import { remarkCoral, type RemarkAstNode } from '../src/markdown/remark.js';
import {
  coralVitePressPlugin,
  coralVitePressVitePlugin,
  withCoralVitePress,
  type MarkdownItLike,
  type MarkdownItToken,
} from '../src/markdown/vitepress.js';
import { coralAstroIntegration } from '../src/markdown/astro.js';

const ORDER_FLOW_CORAL = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'gateway gateway as "API Gateway"',
  'orders service as "Order Service"',
  'ledger database as "Order Ledger"',
  'gateway -> orders [calls] as "routes"',
  'orders -> ledger [writes] as "persists"',
  '',
].join('\n');

const SECOND_CORAL = [
  '@diagram flowchart',
  '@coralVersion "0.2.21"',
  'start terminal [variant: "start"] as "Receive"',
  'validate process as "Validate"',
  'done terminal [variant: "end"] as "Done"',
  'start -> validate',
  'validate -> done',
  '',
].join('\n');

const MUSTACHE_LABEL_CORAL = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'tmpl service as "Render {{ user.name }}"',
  'store database as "Templates {{ v1 }}"',
  'tmpl -> store [reads] as "loads {{ key }}"',
  '',
].join('\n');

const MALFORMED_CORAL = [
  'not valid coral <script>alert("xss")</script>',
  '<img src=x onerror="alert(1)">',
].join('\n');

function extractAllSvgIds(html: string): string[] {
  const ids: string[] = [];
  for (const match of html.matchAll(/(?<=\s)id="([^"]+)"/g)) {
    ids.push(match[1]!);
  }
  return ids;
}

describe('Markdown/Docs Plugins (@coral-viz/render/{remark,vitepress,astro})', () => {
  describe('core rendering, framing, scoping, and security', () => {
    it('renders dual-theme accessible figure HTML with 800px default max-width, zero scripts, and zero remote fetches', async () => {
      const result = await renderCoralMarkdownBlock(ORDER_FLOW_CORAL, {
        title: 'Order Flow',
        alt: 'Order processing pipeline from API Gateway to Order Ledger',
        caption: 'Order processing pipeline.',
        sourceHref: './order-flow.coral',
      });

      expect(result.ok).toBe(true);
      expect(result.lightSvg).toContain('<svg');
      expect(result.darkSvg).toContain('<svg');
      expect(result.html).toContain('<figure class="coral-markdown-figure"');
      expect(result.html).toContain('max-width: 800px');
      expect(result.html).toContain('width: 100%');
      expect(result.html).toContain('prefers-color-scheme: dark');
      expect(result.html).toContain('.dark');
      expect(result.html).toContain('[data-theme="dark"]');
      expect(result.html).toContain('role="img"');
      expect(result.html).toContain(
        'aria-label="Order processing pipeline from API Gateway to Order Ledger"',
      );
      expect(result.html).toContain('<title');
      expect(result.html).toContain('<desc');
      expect(result.html).toContain('<figcaption');
      expect(result.html).toContain('Order processing pipeline.');
      expect(result.html).toContain('href="./order-flow.coral"');
      expect(result.html).not.toMatch(/<script\b/i);
      expect(result.html).not.toMatch(/https?:\/\/(?!www\.w3\.org\/)/i);
    });

    it('derives sensible non-empty alt text when omitted', async () => {
      const result = await renderCoralMarkdownBlock(ORDER_FLOW_CORAL);
      expect(result.ok).toBe(true);
      expect(result.alt.trim().length).toBeGreaterThan(5);
      expect(result.html).toContain(`aria-label="${result.alt}"`);
    });

    it('scopes DOM IDs across light/dark variants and across multiple diagrams on one page while preserving data-coral-part-id', async () => {
      const first = await renderCoralMarkdownBlock(ORDER_FLOW_CORAL, {
        idPrefix: 'diag-1',
      });
      const second = await renderCoralMarkdownBlock(SECOND_CORAL, {
        idPrefix: 'diag-2',
      });

      const combined = `${first.html}\n${second.html}`;
      const ids = extractAllSvgIds(combined);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);

      // Verify data-coral-part-id is never rewritten by scopeSvgDomIds and CSS #id replacement is single-pass.
      const sampleSvg =
        '<svg xmlns="http://www.w3.org/2000/svg">' +
        '<style>#a { fill: red; } #a-b { fill: blue; }</style>' +
        '<defs><marker id="a"></marker><marker id="a-b"></marker></defs>' +
        '<g data-coral-part-id="a" id="a"><path marker-end="url(#a-b)"/></g>' +
        '</svg>';
      const scoped = scopeSvgDomIds(sampleSvg, 'p1');
      expect(scoped).toContain('data-coral-part-id="a"');
      expect(scoped).not.toContain('data-coral-part-p1-');
      expect(scoped).toContain('id="p1-a"');
      expect(scoped).toContain('id="p1-a-b"');
      expect(scoped).toContain('#p1-a { fill: red; }');
      expect(scoped).toContain('#p1-a-b { fill: blue; }');
      expect(scoped).not.toContain('#p1-p1-');
    });

    it('parses fence meta attributes cleanly and strictly validates maxWidth', () => {
      const meta = parseCoralFenceMeta(
        'title="Order Flow" alt="Order pipeline" source="./order-flow.coral" style="anemone" theme="both" maxWidth="640" caption=\'Service topology\'',
      );
      expect(meta).toEqual({
        title: 'Order Flow',
        alt: 'Order pipeline',
        source: './order-flow.coral',
        style: 'anemone',
        theme: 'both',
        maxWidthPx: 640,
        caption: 'Service topology',
      });

      // Malformed maxWidth with trailing CSS/junk must be ignored.
      expect(parseCoralFenceMeta('maxWidth="640px;color:red"').maxWidthPx).toBeUndefined();
      expect(parseCoralFenceMeta('maxWidth="640px"').maxWidthPx).toBe(640);
    });

    it('rejects hostile sourceHref values including malformed http:/https: without //', () => {
      const hostileUrls = [
        'javascript:alert(1)',
        '  JaVaScRiPt:alert(1)',
        'java\tscript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        '//evil.example/payload.coral',
        '/\\evil.example/payload.coral',
        '\\\\evil.example\\payload.coral',
        '\\evil.example\\payload.coral',
        'http:relative.coral',
        'https:relative.coral',
      ];
      for (const href of hostileUrls) {
        expect(() => validateCoralSourceHref(href), `should reject ${href}`).toThrow();
        expect(
          () =>
            formatCoralFigureHtml({
              lightSvg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
              alt: 'Test',
              sourceHref: href,
            }),
          `formatCoralFigureHtml should reject ${href}`,
        ).toThrow();
      }
      expect(validateCoralSourceHref('./order-flow.coral')).toBe('./order-flow.coral');
      expect(validateCoralSourceHref('../diagrams/order-flow.coral')).toBe('../diagrams/order-flow.coral');
      expect(validateCoralSourceHref('https://example.com/order-flow.coral')).toBe(
        'https://example.com/order-flow.coral',
      );
    });

    it('confines resolveExternalCoralSource to baseDir, rejects .. traversal, symlinks, non-.coral, absolute, and URL paths', async () => {
      const outer = await mkdtemp(join(tmpdir(), 'coral-confine-outer-'));
      try {
        const baseDir = join(outer, 'docs');
        await mkdir(baseDir, { recursive: true });
        const outsideCoral = join(outer, 'secret.coral');
        const insideCoral = join(baseDir, 'inside.coral');
        const insideTxt = join(baseDir, 'notes.txt');
        const symlinkEscape = join(baseDir, 'escape.coral');

        await writeFile(outsideCoral, ORDER_FLOW_CORAL, 'utf8');
        await writeFile(insideCoral, ORDER_FLOW_CORAL, 'utf8');
        await writeFile(insideTxt, 'plain text', 'utf8');
        await symlink(outsideCoral, symlinkEscape);

        // Allowed: inside baseDir with .coral extension
        const loaded = await resolveExternalCoralSource('./inside.coral', { baseDir });
        expect(loaded).toContain('API Gateway');

        // Rejected: .. escape outside baseDir
        await expect(
          resolveExternalCoralSource('../secret.coral', { baseDir }),
        ).rejects.toThrow(/confinement root/i);

        // Rejected: symlink escaping baseDir
        await expect(
          resolveExternalCoralSource('./escape.coral', { baseDir }),
        ).rejects.toThrow(/confinement root/i);

        // Rejected: non-.coral extension
        await expect(
          resolveExternalCoralSource('./notes.txt', { baseDir }),
        ).rejects.toThrow(/only \.coral/i);

        // Rejected: absolute paths (native OS, POSIX, and Windows drive-letter)
        await expect(
          resolveExternalCoralSource(insideCoral, { baseDir }),
        ).rejects.toThrow(/absolute/i);
        await expect(
          resolveExternalCoralSource('/etc/coral/inside.coral', { baseDir }),
        ).rejects.toThrow(/absolute/i);
        await expect(
          resolveExternalCoralSource('C:\\Windows\\Temp\\inside.coral', { baseDir }),
        ).rejects.toThrow(/absolute/i);

        // Rejected: remote URL
        await expect(
          resolveExternalCoralSource('https://example.com/a.coral', { baseDir }),
        ).rejects.toThrow(/remote URLs/i);
      } finally {
        await rm(outer, { recursive: true, force: true });
      }
    });

    it('throws CoralMarkdownRenderError by default on malformed .coral and emits escaped alert callout when onError="callout"', async () => {
      await expect(renderCoralMarkdownBlock(MALFORMED_CORAL)).rejects.toThrow(
        CoralMarkdownRenderError,
      );

      const callout = await renderCoralMarkdownBlock(MALFORMED_CORAL, {
        onError: 'callout',
        title: 'Broken <script>alert(1)</script>',
      });
      expect(callout.ok).toBe(false);
      expect(callout.diagnostics.length).toBeGreaterThan(0);
      expect(callout.html).toContain('role="alert"');
      expect(callout.html).not.toMatch(/<script\b/i);
      expect(callout.html).not.toMatch(/<img\b/i);
    });
  });

  describe('@coral-viz/render/remark', () => {
    it('transforms coral code nodes into accessible dual-theme HTML figures and ensures cross-file DOM ID uniqueness', async () => {
      const treeA: RemarkAstNode = {
        type: 'root',
        children: [
          { type: 'code', lang: 'ts', value: 'const x = 1;' },
          {
            type: 'code',
            lang: 'coral',
            meta: 'title="Order Flow" alt="Order pipeline" source="./order-flow.coral"',
            value: ORDER_FLOW_CORAL,
          },
          {
            type: 'code',
            lang: 'coral',
            meta: 'alt="Second flow"',
            value: SECOND_CORAL,
          },
        ],
      };
      const treeB: RemarkAstNode = {
        type: 'root',
        children: [
          {
            type: 'code',
            lang: 'coral',
            meta: 'alt="Other page order flow"',
            value: ORDER_FLOW_CORAL,
          },
        ],
      };

      const transform = remarkCoral();
      await transform(treeA, { path: '/repo/docs/page-a.md' });
      await transform(treeB, { path: '/repo/docs/page-b.md' });

      expect(treeA.children![0]).toEqual({ type: 'code', lang: 'ts', value: 'const x = 1;' });
      const firstHtml = treeA.children![1]!;
      const secondHtml = treeA.children![2]!;
      const otherFileHtml = treeB.children![0]!;
      expect(firstHtml.type).toBe('html');
      expect(secondHtml.type).toBe('html');
      expect(otherFileHtml.type).toBe('html');
      expect(String(firstHtml.value)).toContain('<figure class="coral-markdown-figure"');
      expect(String(firstHtml.value)).toContain('href="./order-flow.coral"');
      expect(String(firstHtml.value)).toContain('max-width: 800px');
      expect(String(firstHtml.value)).toContain('prefers-color-scheme: dark');

      const allIds = extractAllSvgIds(
        `${String(firstHtml.value)}\n${String(secondHtml.value)}\n${String(otherFileHtml.value)}`,
      );
      expect(allIds.length).toBeGreaterThan(0);
      expect(new Set(allIds).size).toBe(allIds.length);
    });

    it('validates hostile sourceHref BEFORE resolveSource and honors explicit baseDir confinement over file.dirname', async () => {
      const outer = await mkdtemp(join(tmpdir(), 'coral-remark-ext-'));
      try {
        const subDir = join(outer, 'docs', 'nested');
        await mkdir(subDir, { recursive: true });
        await writeFile(join(subDir, 'order-flow.coral'), ORDER_FLOW_CORAL, 'utf8');
        await writeFile(join(outer, 'outside.coral'), ORDER_FLOW_CORAL, 'utf8');

        let resolverCalled = false;
        const hostileTree: RemarkAstNode = {
          type: 'root',
          children: [
            {
              type: 'code',
              lang: 'coral',
              meta: 'source="javascript:alert(1)"',
              value: '',
            },
          ],
        };
        await expect(
          remarkCoral({
            resolveSource: () => {
              resolverCalled = true;
              return ORDER_FLOW_CORAL;
            },
          })(hostileTree),
        ).rejects.toThrow(/Unsafe Coral sourceHref/);
        expect(resolverCalled).toBe(false);

        // Explicit baseDir confines even when file.dirname is provided.
        const escapeTree: RemarkAstNode = {
          type: 'root',
          children: [
            {
              type: 'code',
              lang: 'coral',
              meta: 'source="../../outside.coral"',
              value: '',
            },
          ],
        };
        await expect(
          remarkCoral({ baseDir: join(outer, 'docs') })(escapeTree, {
            path: join(subDir, 'page.md'),
            dirname: subDir,
          }),
        ).rejects.toThrow(/confinement root/i);

        // Legitimate file inside baseDir resolves cleanly.
        const okTree: RemarkAstNode = {
          type: 'root',
          children: [
            {
              type: 'code',
              lang: 'coral',
              meta: 'source="./order-flow.coral" alt="External order flow"',
              value: '',
            },
          ],
        };
        await remarkCoral({ baseDir: join(outer, 'docs') })(okTree, {
          path: join(subDir, 'page.md'),
          dirname: subDir,
        });
        const node = okTree.children![0]!;
        expect(node.type).toBe('html');
        expect(String(node.value)).toContain('API Gateway');
        expect(String(node.value)).toContain('href="./order-flow.coral"');
        expect(String(node.value)).toContain('aria-label="External order flow"');
      } finally {
        await rm(outer, { recursive: true, force: true });
      }
    });
  });

  describe('@coral-viz/render/vitepress', () => {
    it('compiles transformed .md cleanly through @vue/compiler-sfc with 0 warnings/errors, intact light/dark CSS, preserved embedded fonts, and mustache-safe v-pre', async () => {
      const plugin = coralVitePressVitePlugin();
      expect(plugin.name).toBe('@coral-viz/render/vitepress');

      // Non-markdown files pass through untouched.
      expect(await plugin.transform('const a = 1;', '/repo/src/app.ts')).toBeNull();

      // Include CRLF, CommonMark §4.5 backtick-in-info prose, nested markdown example, and {{ }} labels!
      const md = [
        '# Architecture',
        '',
        '```coral `not-a-fence`',
        'ordinary prose line',
        '',
        '```coral title="Order Flow" alt="Order pipeline {{ v1 }}" caption="Pipeline {{ env }}" source="./order-flow.coral"',
        MUSTACHE_LABEL_CORAL.trimEnd(),
        '```',
        '',
        '```ts',
        'export const untouched = true;',
        '```',
        '',
        '````markdown',
        '```coral',
        'this nested example should remain literal',
        '```',
        '````',
        '',
      ].join('\r\n');

      const transformed = await plugin.transform(md, '/repo/docs/arch.md');
      expect(transformed).not.toBeNull();
      const output = transformed!.code;

      expect(output).toContain('# Architecture');
      expect(output).toContain('```coral `not-a-fence`');
      expect(output).toContain('<figure class="coral-markdown-figure"');
      expect(output).toContain('v-pre');
      expect(output).toContain('data:image/svg+xml;base64,');
      expect(output).toContain('coral-markdown-img--light');
      expect(output).toContain('coral-markdown-img--dark');
      expect(output).toContain('href="./order-flow.coral"');
      expect(output).toContain('export const untouched = true;');
      expect(output).toContain('this nested example should remain literal');
      expect(output).not.toMatch(/<script\b/i);

      // Verify decoded base64 light SVG retains embedded @font-face style and labels!
      const b64Match = /src="data:image\/svg\+xml;base64,([^"]+)"/.exec(output);
      expect(b64Match).not.toBeNull();
      const decodedSvg = Buffer.from(b64Match![1]!, 'base64').toString('utf8');
      expect(decodedSvg).toContain('<svg');
      expect(decodedSvg).toContain('loads {{ key }}');
      expect(decodedSvg).toContain('user.name }}');
      expect(decodedSvg).toContain('@font-face');

      // Compile the transformed SFC fragment through real @vue/compiler-sfc!
      const compilerSfc = (await import('@vue/compiler-sfc')) as {
        parse: (source: string, opts?: { filename?: string }) => {
          descriptor: { template: { content: string } | null; styles: Array<{ content: string }> };
          errors: unknown[];
        };
        compileTemplate: (opts: {
          source: string;
          filename: string;
          id: string;
        }) => { errors: unknown[]; tips: unknown[] };
      };
      // Extract the emitted figure + top-level <style> as VitePress constructs its SFC.
      const styleIdx = output.lastIndexOf('<style>');
      expect(styleIdx).toBeGreaterThan(0);
      const templateBody = output.slice(0, styleIdx);
      const styleBlock = output.slice(styleIdx);
      const sfcSource = `<template>\n<div>\n${templateBody}\n</div>\n</template>\n${styleBlock}`;

      const parsed = compilerSfc.parse(sfcSource, { filename: 'arch.md' });
      expect(parsed.errors).toEqual([]);
      expect(parsed.descriptor.styles).toHaveLength(1);
      expect(parsed.descriptor.styles[0]!.content).toContain('prefers-color-scheme: dark');
      expect(parsed.descriptor.styles[0]!.content).toContain('.dark');
      expect(parsed.descriptor.styles[0]!.content).toContain('[data-theme="dark"]');

      const compiled = compilerSfc.compileTemplate({
        source: parsed.descriptor.template!.content,
        filename: 'arch.md',
        id: 'arch-md',
      });
      expect(compiled.errors).toEqual([]);
      expect(compiled.tips).toEqual([]);
    });

    it('transforms mixed-case ```Coral fenced blocks without lowercase coral in body and compiles cleanly through @vue/compiler-sfc', async () => {
      const plugin = coralVitePressVitePlugin();
      const md = [
        '# Mixed Case Fence',
        '',
        '```Coral title="Mixed Case" alt="Mixed case diagram"',
        '@diagram architecture',
        'api service as "API {{ user.name }}"',
        'db database as "DB"',
        'api -> db [queries]',
        '```',
        '',
      ].join('\n');

      const transformed = await plugin.transform(md, '/repo/docs/mixed-case.md');
      expect(transformed).not.toBeNull();
      const output = transformed!.code;
      expect(output).toContain('<figure class="coral-markdown-figure"');
      expect(output).toContain('data:image/svg+xml;base64,');

      const compilerSfc = (await import('@vue/compiler-sfc')) as {
        parse: (source: string, opts?: { filename?: string }) => {
          descriptor: { template: { content: string } | null; styles: Array<{ content: string }> };
          errors: unknown[];
        };
        compileTemplate: (opts: {
          source: string;
          filename: string;
          id: string;
        }) => { errors: unknown[]; tips: unknown[] };
      };
      const styleIdx = output.lastIndexOf('<style>');
      expect(styleIdx).toBeGreaterThan(0);
      const sfcSource = `<template>\n<div>\n${output.slice(0, styleIdx)}\n</div>\n</template>\n${output.slice(styleIdx)}`;
      const parsed = compilerSfc.parse(sfcSource, { filename: 'mixed-case.md' });
      expect(parsed.errors).toEqual([]);
      const compiled = compilerSfc.compileTemplate({
        source: parsed.descriptor.template!.content,
        filename: 'mixed-case.md',
        id: 'mixed-case-md',
      });
      expect(compiled.errors).toEqual([]);
      expect(compiled.tips).toEqual([]);

      // Multi-diagram VitePress page must emit globally unique DOM IDs across all decoded light/dark SVGs.
      const multiMd = [
        '# Multi',
        '',
        '```Coral title="First"',
        '@diagram architecture',
        'api service as "API"',
        'db database as "DB"',
        'api -> db [reads]',
        '```',
        '',
        '```coral title="Second"',
        ORDER_FLOW_CORAL.trimEnd(),
        '```',
        '',
      ].join('\n');
      const multiTransformed = await plugin.transform(multiMd, '/repo/docs/multi-ids.md');
      expect(multiTransformed).not.toBeNull();
      const b64Svgs = [...multiTransformed!.code.matchAll(/src="data:image\/svg\+xml;base64,([^"]+)"/g)].map((m) =>
        Buffer.from(m[1]!, 'base64').toString('utf8'),
      );
      expect(b64Svgs).toHaveLength(4);
      const allDecodedIds = b64Svgs.flatMap((svg) => extractAllSvgIds(svg));
      expect(allDecodedIds.length).toBeGreaterThan(0);
      expect(new Set(allDecodedIds).size).toBe(allDecodedIds.length);
    });

    it('hardens coralVitePressPlugin cache lookup (Object.hasOwn), maxWidthPx sanitization, and non-scheme .coral image derivation', () => {
      const cachedFigure = formatCoralFigureHtml({
        lightSvg: '<svg xmlns="http://www.w3.org/2000/svg"><text>Cached Light</text></svg>',
        darkSvg: '<svg xmlns="http://www.w3.org/2000/svg"><text>Cached Dark</text></svg>',
        alt: 'Cached diagram',
        sourceHref: './cached.coral',
      });

      const rules: MarkdownItLike['renderer']['rules'] = {
        fence: (tokens, idx) => `<pre><code>${tokens[idx]!.content}</code></pre>`,
      };
      const md: MarkdownItLike = { renderer: { rules } };

      coralVitePressPlugin({
        cache: { './cached.coral': cachedFigure },
        maxWidthPx: Number.NaN,
      })(md);

      // Prototype property name like "toString" must NOT match Object.prototype.toString!
      const protoToken: MarkdownItToken = {
        info: 'coral',
        content: 'toString',
      };
      expect(md.renderer.rules.fence!([protoToken], 0, {}, {}, {})).toBe(
        '<pre><code>toString</code></pre>',
      );

      // Remote https://...coral source must NOT be blindly rewritten into an <img src="https://...svg">!
      const remoteToken: MarkdownItToken = {
        info: 'coral source="https://example.com/diagram.coral"',
        content: ORDER_FLOW_CORAL,
      };
      expect(md.renderer.rules.fence!([remoteToken], 0, {}, {}, {})).toContain('<pre><code>');

      // Relative .coral path with NaN option sanitizes cleanly to 800px.
      const relToken: MarkdownItToken = {
        info: 'coral source="./order.coral" alt="Order"',
        content: '',
      };
      const relOut = md.renderer.rules.fence!([relToken], 0, {}, {}, {});
      expect(relOut).toContain('max-width: 800px');
      expect(relOut).toContain('src="./order.svg"');

      // Cached entry hits cleanly.
      const coralToken: MarkdownItToken = {
        info: 'coral source="./cached.coral"',
        content: ORDER_FLOW_CORAL,
      };
      const coralOut = md.renderer.rules.fence!([coralToken], 0, {}, {}, {});
      expect(coralOut).toContain('Cached Light');
      expect(coralOut).toContain('href="./cached.coral"');

      const existingPlugin = { name: 'existing-plugin' };
      const wrapped = withCoralVitePress({
        title: 'Docs',
        vite: { plugins: [existingPlugin] },
      });
      expect(wrapped.title).toBe('Docs');
      expect(wrapped.vite?.plugins).toHaveLength(2);
      expect(wrapped.vite?.plugins?.[0]).toBe(existingPlugin);
      expect((wrapped.vite?.plugins?.[1] as { name?: string }).name).toBe(
        '@coral-viz/render/vitepress',
      );
    });
  });

  describe('@coral-viz/render/astro', () => {
    it('registers remarkCoral via astro:config:setup and deduplicates when already registered', async () => {
      const integration = coralAstroIntegration({
        style: 'anemone',
        theme: 'both',
        maxWidthPx: 800,
      });

      expect(integration.name).toBe('@coral-viz/render/astro');
      const updates: Array<{ markdown?: { remarkPlugins?: unknown[] } }> = [];
      integration.hooks['astro:config:setup']({
        config: { markdown: { remarkPlugins: [() => {}] } },
        updateConfig(cfg) {
          updates.push(cfg);
        },
      });

      expect(updates).toHaveLength(1);
      expect(updates[0]!.markdown?.remarkPlugins).toHaveLength(1);
      const entry = updates[0]!.markdown!.remarkPlugins![0] as [
        typeof remarkCoral,
        Record<string, unknown>,
      ];
      expect(entry[0]).toBe(remarkCoral);

      // Deduplication: bare remarkCoral already present -> no duplicate registration.
      const dedupUpdatesBare: unknown[] = [];
      integration.hooks['astro:config:setup']({
        config: { markdown: { remarkPlugins: [remarkCoral] } },
        updateConfig(cfg) {
          dedupUpdatesBare.push(cfg);
        },
      });
      expect(dedupUpdatesBare).toHaveLength(0);

      // Deduplication: [remarkCoral, opts] tuple already present -> no duplicate registration.
      const dedupUpdatesTuple: unknown[] = [];
      integration.hooks['astro:config:setup']({
        config: { markdown: { remarkPlugins: [[remarkCoral, { theme: 'light' }]] } },
        updateConfig(cfg) {
          dedupUpdatesTuple.push(cfg);
        },
      });
      expect(dedupUpdatesTuple).toHaveLength(0);

      const tree: RemarkAstNode = {
        type: 'root',
        children: [
          {
            type: 'code',
            lang: 'coral',
            meta: 'alt="Astro order flow" source="./order-flow.coral"',
            value: ORDER_FLOW_CORAL,
          },
        ],
      };
      const transformer = entry[0](entry[1]);
      await transformer(tree);

      const node = tree.children![0]!;
      expect(node.type).toBe('html');
      expect(String(node.value)).toContain('<figure class="coral-markdown-figure"');
      expect(String(node.value)).toContain('[data-theme="dark"]');
      expect(String(node.value)).toContain('aria-label="Astro order flow"');
      expect(String(node.value)).toContain('href="./order-flow.coral"');
    });
  });
});
