// Fails when the JavaScript every page has to load grows past the limit. Run it
// after `npm run build`. Lower the limit when the app gets smaller, and only
// raise it on purpose.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const MAX_ENTRY_KB = 505; // gzip, 495 when it was added
const ASSETS_DIR = '.output/public/_nuxt';

// the largest file is the entry: Nuxt gives it no name of its own
const [entry] = readdirSync(ASSETS_DIR)
    .filter((name) => name.endsWith('.js'))
    .map((name) => ({ name, content: readFileSync(`${ASSETS_DIR}/${name}`) }))
    .sort((a, b) => b.content.length - a.content.length);
if (!entry) throw new Error(`No JavaScript in ${ASSETS_DIR}, build first`);

const sizeKb = gzipSync(entry.content).length / 1024;
const summary = `Entry ${entry.name}: ${sizeKb.toFixed(1)} KB gzip, limit ${MAX_ENTRY_KB} KB`;
if (sizeKb > MAX_ENTRY_KB) {
    console.error(`${summary}. Load what most pages don't need on demand.`);
    process.exit(1);
}
console.log(summary);
