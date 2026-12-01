import { catalog } from '../src/index';
import { validateCatalog } from '../src/validate';

const { errors, counts } = validateCatalog(catalog, { requireFull: process.argv.includes('--full') });
console.log('content counts', counts);
if (errors.length) {
  console.error(`✗ ${errors.length} content error(s):`);
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}
console.log('✓ content valid');
