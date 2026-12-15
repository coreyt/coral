// Writes the on-device editing model manifest that each Coral build bundles
// (coralsmol integration plan W-11; R-066 AC-3).
//
// The manifest names an explicit Q4 file set with sizes and SHA-256, the
// frozen contract hash, the token caps and the pinned host revision. Every
// file is hashed here, and the export's own coralsmol-lfm-export/1 manifest
// must agree. The FP32 weights in the export directory are never listed.
//
// Usage: node scripts/on-device-model-manifest.mjs --export DIR
//   [--model-id coralsmol-lfm230-v312-q4]
//   [--inline-parents | --no-inline-parents]
//   [--choices restated-arrows|restated|none]
//   [--opening-quote-guard | --no-opening-quote-guard]
//   [--repository OWNER/NAME --revision COMMIT] [--out src/onDeviceModel/model-manifest.json]
// Without a repository and revision the manifest is unpublished: the download
// manager refuses it until P5 publishes the files and pins the revision.
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { COMPACT_VERSION, FROZEN_CONTRACT } from '../src/onDeviceModel/contract.ts';
import { PLAN_PROTOCOL } from '../src/llm/plan/registry.ts';

export const Q4_FILES = ['onnx/model_q4.onnx', 'onnx/model_q4.onnx_data', 'tokenizer.json', 'tokenizer_config.json',
  'config.json', 'generation_config.json', 'chat_template.jinja', 'LICENSE', 'LICENSE.md'];
// The P1 browser condition: up to 2,048 input and 1,024 output tokens.
export const TOKEN_CAPS = { input: 2048, output: 1024 };
export const DEFAULT_MODEL_ID = 'coralsmol-lfm230-v312-q4';
const VALID_CHOICES = new Set(['none', 'restated', 'restated-arrows']);

const sha256File = path => new Promise((resolvePromise, reject) => {
  const hash = createHash('sha256');
  createReadStream(path).on('data', chunk => hash.update(chunk)).on('error', reject)
    .on('end', () => resolvePromise(hash.digest('hex')));
});

export async function buildManifest({
  exportDirectory,
  repository = null,
  revision = null,
  modelId = DEFAULT_MODEL_ID,
  inlineParents = true,
  choices = 'restated-arrows',
  openingQuoteNoSpace = true,
}) {
  if ((repository === null) !== (revision === null)) throw new Error('Repository and revision go together');
  if (revision !== null && !/^[0-9a-f]{40}$/.test(revision)) throw new Error('Revision must be a full commit hash');
  if (choices !== null && !VALID_CHOICES.has(choices)) throw new Error(`Unknown choices mode: ${choices}`);
  const exported = JSON.parse(readFileSync(resolve(exportDirectory, 'manifest.json'), 'utf8'));
  if (exported.schema !== 'coralsmol-lfm-export/1') throw new Error('Unknown export manifest');
  const files = [];
  for (const path of Q4_FILES) {
    const file = { path, bytes: statSync(resolve(exportDirectory, path)).size, sha256: await sha256File(resolve(exportDirectory, path)) };
    const recorded = exported.files.find(f => f.path === path);
    if (!recorded || recorded.bytes !== file.bytes || recorded.sha256 !== file.sha256) {
      throw new Error(`${path} does not match the export manifest`);
    }
    files.push(file);
  }
  const contract = {
    format: COMPACT_VERSION,
    plan: PLAN_PROTOCOL,
    sha256: createHash('sha256').update(FROZEN_CONTRACT).digest('hex'),
    ...(inlineParents ? { inlineParents: true } : {}),
    ...(choices && choices !== 'none' ? { choices } : {}),
  };
  return {
    schema: 'coral-on-device-model-manifest/1',
    modelId,
    licence: 'LFM Open License v1.0',
    source: { host: 'huggingface.co', repository, revision },
    files,
    totalBytes: files.reduce((sum, f) => sum + f.bytes, 0),
    contract,
    ...(openingQuoteNoSpace !== undefined ? { decoding: { openingQuoteNoSpace: Boolean(openingQuoteNoSpace) } } : {}),
    tokenCaps: TOKEN_CAPS,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: v } = parseArgs({
    options: {
      export: { type: 'string' },
      repository: { type: 'string' },
      revision: { type: 'string' },
      'model-id': { type: 'string', default: DEFAULT_MODEL_ID },
      'inline-parents': { type: 'boolean', default: true },
      'no-inline-parents': { type: 'boolean', default: false },
      choices: { type: 'string', default: 'restated-arrows' },
      'opening-quote-guard': { type: 'boolean', default: true },
      'no-opening-quote-guard': { type: 'boolean', default: false },
      out: { type: 'string', default: 'src/onDeviceModel/model-manifest.json' },
    },
  });
  if (!v.export) throw new Error('Required: --export DIR');
  const manifest = await buildManifest({
    exportDirectory: v.export,
    repository: v.repository ?? null,
    revision: v.revision ?? null,
    modelId: v['model-id'],
    inlineParents: v['no-inline-parents'] ? false : v['inline-parents'],
    choices: v.choices,
    openingQuoteNoSpace: v['no-opening-quote-guard'] ? false : v['opening-quote-guard'],
  });
  writeFileSync(resolve(v.out), JSON.stringify(manifest, null, 2) + '\n');
  console.log(JSON.stringify({ out: v.out, modelId: manifest.modelId, totalBytes: manifest.totalBytes, files: manifest.files.length }));
}
