import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export function validateRegistryCoreIdentity(lock) {
  const copies = Object.keys(lock.packages ?? {}).filter((key) =>
    key.endsWith('node_modules/@graph-ir/core'));
  assert.deepEqual(copies, ['node_modules/@graph-ir/core'], 'one locked public Core copy');
  const core = lock.packages[copies[0]];
  assert.notEqual(core.link, true, 'public Core must not be a link');
  assert.equal(core.version, '0.2.5', 'public Core version');
  assert.equal(core.resolved, 'https://registry.npmjs.org/@graph-ir/core/-/core-0.2.5.tgz',
    'public Core registry URL');
  // The registry's dist.integrity for the reviewed v0.2.5 build.
  assert.equal(core.integrity, 'sha512-Lkw5SO5G2kvyXDtRuduE8+vVNNianw1ciPw6JxyFpiCini5C16TRZnjuTY6b7AplqkZ8KJA+evg1Uc/LbfvZYw==',
    'public Core lock integrity');
  return { name: '@graph-ir/core', version: core.version, gitHead: '47d8475d96137725fc1af656479e211356ce0ba9',
    integrity: core.integrity,
    resolved: core.resolved, publication: 'registry' };
}

export async function readRegistryCoreIdentity() {
  const lock = JSON.parse(await readFile(new URL('../package-lock.json', import.meta.url), 'utf8'));
  return validateRegistryCoreIdentity(lock);
}
