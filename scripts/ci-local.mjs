/**
 * Developer full verification: the CI stage checks composed once in one
 * checkout, without GitHub context or a frozen candidate. Public outputs are
 * built once and then consumed read-only; packed checks pack freshly.
 * Browser, delivery and performance commands stay explicit (see testing guide),
 * or pass `--with-consumers` to also run `installed-renderer` consumer smoke
 * and `test:e2e`.
 */
import { contractChecks, nativeChecks, npm, run, sourceChecks, unitSuites } from './ci.mjs';

const args = process.argv.slice(2);
const unknownArgs = args.filter((arg) => arg !== '--with-consumers');
if (unknownArgs.length) {
  throw new Error(`Unknown ci-local.mjs option(s): ${unknownArgs.join(', ')}`);
}
const withConsumers = args.includes('--with-consumers');

const fresh = { CORAL_ARTIFACT_DIR: '' };
sourceChecks();
npm(['run', 'build:public']);
contractChecks();
unitSuites();
nativeChecks(fresh);
run(process.execPath, ['scripts/verify-packed-language.mjs'], { env: fresh });
if (withConsumers) {
  npm(['run', 'smoke:consumer', '--', '--cases=installed-renderer'], {
    env: { ...fresh, CORAL_CONSUMER_CASES: 'installed-renderer' },
  });
  npm(['run', 'test:e2e']);
  console.log('Local verification (with installed-renderer consumer smoke and E2E) passed. ' +
    'Not run here: delivery (npm run test:online-delivery:integration), performance (npm run test:performance).');
} else {
  console.log('Local verification passed. Not run here: consumer/browser (pass --with-consumers or run ' +
    'npm run smoke:consumer + npm run test:e2e), delivery (npm run test:online-delivery:integration), ' +
    'performance (npm run test:performance).');
}
