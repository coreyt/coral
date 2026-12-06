import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

function normalizeOrigin(raw) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return null;
  return `${trimmed.replace(/\/+$/, '')}/`;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');
  const customEditorOrigin = normalizeOrigin(
    process.env.VITE_CORAL_EDITOR_ORIGIN ?? env.VITE_CORAL_EDITOR_ORIGIN,
  );

  return {
    root: '.',
    base: './',
    publicDir: 'public',
    plugins: [
      {
        name: 'coral-editor-origin-html',
        transformIndexHtml(html) {
          if (!customEditorOrigin) return html;
          return html.replaceAll(/https:\/\/coreyt\.github\.io\/coral\/(?!docs\/)/g, customEditorOrigin);
        },
      },
    ],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      assetsInlineLimit: 0,
      rollupOptions: {
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          embedMcp: resolve(import.meta.dirname, 'embed/mcp/index.html'),
          learnSpatialIntent: resolve(import.meta.dirname, 'learn/spatial-intent/index.html'),
          compare: resolve(import.meta.dirname, 'compare/index.html'),
          examples: resolve(import.meta.dirname, 'examples/index.html'),
        },
      },
    },
  };
});
