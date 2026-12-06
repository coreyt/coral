#!/usr/bin/env node
/**
 * Convert SVG icon files into Coral 0.2.9+ `@symbol` definitions or starter icon
 * pack records verified through `prepareSvgIconImport029` and `admitSvgArtwork029`.
 *
 * Usage:
 *   node scripts/convert-cloud-icons.mjs --provider aws --input <svg-or-dir> [--out <file.coral>] [--size 56]
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  admitSvgArtwork029,
  documentSymbolDefinition029,
  printUserSymbolDefinition029,
  projectInstalledSourceToSuccessor028,
} from '../packages/render/dist/index.js';
import {
  checkSvgIconBounds029,
  prepareSvgIconImport029,
} from '../packages/render/dist/artwork/svgIconImport029.js';

const INLINE_CSS_PROPERTIES = /^(?:fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-miterlimit|stroke-dasharray|stroke-dashoffset|opacity|fill-opacity|stroke-opacity|fill-rule|stop-color|stop-opacity|color)$/i;

function parseArgs(argv) {
  const opts = { provider: 'cloud', input: '', out: '', size: 56, limit: 200 };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--provider') opts.provider = String(argv[++i] ?? 'cloud').toLowerCase();
    else if (a === '--input') opts.input = String(argv[++i] ?? '');
    else if (a === '--out') opts.out = String(argv[++i] ?? '');
    else if (a === '--size') opts.size = Math.max(24, Math.min(128, Number(argv[++i] ?? 56) || 56));
    else if (a === '--limit') opts.limit = Math.max(1, Number(argv[++i] ?? 200) || 200);
  }
  return opts;
}

function collectSvgs(target, out = []) {
  const st = statSync(target);
  if (st.isFile() && extname(target).toLowerCase() === '.svg') { out.push(target); return out; }
  if (!st.isDirectory()) return out;
  for (const entry of readdirSync(target).sort()) {
    collectSvgs(join(target, entry), out);
  }
  return out;
}

function normalizeFragmentId(id) {
  return id.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^[^A-Za-z_]/, '_');
}

function parseFinitePositive(raw, fallback) {
  const n = Number.parseFloat(String(raw ?? ''));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function sanitizeSvg(raw) {
  let svg = String(raw)
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<title[\s\S]*?<\/title>/gi, '')
    .replace(/<desc[\s\S]*?<\/desc>/gi, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '');

  // Inline CSS class rules from <style> blocks and strip <style>/<class> markers.
  const classRules = new Map();
  svg = svg.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, css) => {
    for (const rule of css.matchAll(/([^{}]+)\{([^}]+)\}/g)) {
      const selectors = rule[1].split(',').map((s) => s.trim());
      const body = rule[2].trim();
      for (const selector of selectors) {
        const match = /^\.([A-Za-z0-9_-]+)$/.exec(selector);
        if (!match) continue;
        const existing = classRules.get(match[1]);
        classRules.set(match[1], existing ? `${existing};${body}` : body);
      }
    }
    return '';
  });

  svg = svg.replace(/\s*\bclass=["']([^"']*)["']/gi, (_m, names) => {
    const attrs = new Map();
    for (const cls of names.trim().split(/\s+/)) {
      const decls = classRules.get(cls);
      if (!decls) continue;
      for (const decl of decls.split(';')) {
        const colon = decl.indexOf(':');
        if (colon < 0) continue;
        const k = decl.slice(0, colon).trim().toLowerCase();
        const v = decl.slice(colon + 1).trim();
        if (k && v && INLINE_CSS_PROPERTIES.test(k)) {
          attrs.set(k, v);
        }
      }
    }
    if (!attrs.size) return '';
    return [...attrs.entries()].map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`).join('');
  });

  svg = svg
    .replace(/\s+(?:version|xmlns:xlink|xml:space|enable-background|data-[A-Za-z0-9_-]+)=["'][^"']*["']/gi, '')
    .replace(/\bid=["']([^"']+)["']/g, (_m, id) => `id="${normalizeFragmentId(id)}"`)
    .replace(/url\(#([^)]+)\)/g, (_m, id) => `url(#${normalizeFragmentId(id)})`)
    .replace(/\b(href|xlink:href)=["']#([^"']+)["']/gi, (_m, attr, id) => `${attr}="#${normalizeFragmentId(id)}"`)
    .trim();

  const open = /<svg\b([^>]*)>/i.exec(svg);
  if (open) {
    let attrs = open[1];
    if (!/\bxmlns\s*=/i.test(attrs)) {
      attrs += ' xmlns="http://www.w3.org/2000/svg"';
    }
    if (!/\bviewBox\s*=/i.test(attrs)) {
      const w = parseFinitePositive(/\bwidth=["']([\d.]+)/i.exec(attrs)?.[1], 64);
      const h = parseFinitePositive(/\bheight=["']([\d.]+)/i.exec(attrs)?.[1], 64);
      attrs += ` viewBox="0 0 ${w} ${h}"`;
    }
    if (/\bcurrentColor\b/i.test(svg) && !/\bcolor\s*=/i.test(attrs)) {
      attrs += ' color="#1c2530"';
    }
    svg = svg.replace(open[0], `<svg${attrs}>`);
  }
  return svg;
}

export function prepareStarterIconSymbol({
  id,
  name,
  svgText,
  tags = [],
  size = 56,
  label = 'below',
  outline = 'rounded',
  tint = 'stroke',
  source,
  license,
  description,
  createResvg,
}) {
  if (!id || !/^[a-zA-Z_]\w*$/.test(id)) {
    throw new Error(`Invalid starter icon id: ${String(id)}`);
  }
  if (!name || typeof name !== 'string') {
    throw new Error(`Starter icon ${id} requires a non-empty name.`);
  }
  if (!source || !license) {
    throw new Error(`Starter icon ${id} requires source and license attribution.`);
  }
  if (typeof createResvg !== 'function') {
    throw new Error(`Starter icon ${id} requires a Resvg factory for bounds verification.`);
  }

  const cleaned = sanitizeSvg(svgText);
  const prepared = prepareSvgIconImport029(cleaned);
  const bounds = checkSvgIconBounds029(prepared.artwork, createResvg);

  const { width: vbW, height: vbH } = prepared.artwork.viewBox;
  const maxDim = Math.max(vbW, vbH);
  const scale = maxDim > 0 ? size / maxDim : 1;
  const width = Math.round(vbW * scale * 1000) / 1000;
  const height = Math.round(vbH * scale * 1000) / 1000;

  const normalizedSource = String(source).replace(/\\/g, '/');
  const definition = {
    id,
    symbolId: `local.${id}`,
    name,
    ...(description ? { description } : {}),
    tags: [...tags],
    size: { width, height },
    label,
    outline,
    tint,
    source: normalizedSource,
    license,
    anchors: [],
    ports: [],
    artwork: { format: 'svg', text: prepared.artwork.canonicalText },
  };

  const coralText = `@diagram architecture\n@coralVersion "0.2.9"\n${printUserSymbolDefinition029(definition)}`;
  const projected = projectInstalledSourceToSuccessor028(coralText);
  const normalized = projected.graph?.userSymbols029?.[0];
  if (!normalized || projected.diagnostics.length) {
    const details = projected.diagnostics.map((d) => `${d.code}: ${d.message}`).join('; ');
    throw new Error(`Starter icon ${id} failed symbol projection: ${details || 'unknown error'}`);
  }
  const digest = documentSymbolDefinition029(normalized).digest;
  return {
    definition: normalized,
    digest,
    measures: prepared.measures,
    bounds,
  };
}

function toSymbolId(provider, filePath) {
  const stem = basename(filePath, extname(filePath))
    .replace(/^Arch_|^Res_|^icon-service-/i, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  const base = `${provider}_${stem || 'icon'}`.replace(/^[^A-Za-z_]/, '_');
  return base.slice(0, 48);
}

function toDisplayName(filePath) {
  return basename(filePath, extname(filePath))
    .replace(/^Arch_|^Res_|^icon-service-/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function runCli() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.input) {
    console.error('Usage: node scripts/convert-cloud-icons.mjs --provider <aws|azure|gcp> --input <svg-or-dir> [--out <file.coral>]');
    process.exit(1);
  }

  const files = collectSvgs(resolve(opts.input)).slice(0, opts.limit);
  const seen = new Set();
  const blocks = [];
  let admitted = 0;
  let rejected = 0;

  for (const file of files) {
    const cleaned = sanitizeSvg(readFileSync(file, 'utf8'));
    const result = admitSvgArtwork029(cleaned);
    if (!result.ok) { rejected += 1; continue; }
    let id = toSymbolId(opts.provider, file);
    let n = 2;
    while (seen.has(id)) id = `${toSymbolId(opts.provider, file)}_${n++}`;
    seen.add(id);
    const name = toDisplayName(file) || id;
    blocks.push([
      `@symbol ${id} {`,
      `  name ${JSON.stringify(name)}`,
      `  tags ${JSON.stringify(opts.provider)} "infrastructure" "cloud"`,
      `  size ${opts.size} x ${opts.size}`,
      `  label below`,
      `  outline rectangle`,
      `  artwork svg """`,
      cleaned,
      `"""`,
      `}`,
    ].join('\n'));
    admitted += 1;
  }

  const output = blocks.join('\n\n') + (blocks.length ? '\n' : '');
  if (opts.out) {
    writeFileSync(resolve(opts.out), output, 'utf8');
    console.log(`Converted ${admitted} icons (${rejected} rejected) -> ${opts.out}`);
  } else {
    process.stdout.write(output);
    console.error(`Converted ${admitted} icons (${rejected} rejected)`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCli();
}
