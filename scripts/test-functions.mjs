// Runs the Cloud Functions tests on fresh emulators, all of them or one group.
//
//   node scripts/test-functions.mjs          everything
//   node scripts/test-functions.mjs fast     what a PR into `develop` runs
//   node scripts/test-functions.mjs slow-1   one part of the slow tests
//
// CI runs the groups at the same time. A file not listed below is in `fast`.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// These wait for debounced triggers to settle, most of their time is sleeping.
// The groups take about as long as each other.
const SLOW_GROUPS = {
    'slow-1': ['gear-categories.mjs', 'set-trip-published.mjs'],
    'slow-2': ['republish.mjs', 'trip-photo-shapes.mjs', 'trip-photos.mjs'],
    'slow-3': ['consumable-categories.mjs', 'user-counts.mjs'],
};

const root = fileURLToPath(new URL('../', import.meta.url));
const files = readdirSync(`${root}tests/functions`).filter((name) =>
    name.endsWith('.mjs'),
);
const slowFiles = Object.values(SLOW_GROUPS).flat();
const missing = slowFiles.filter((name) => !files.includes(name));
if (missing.length) {
    console.error(`Not in tests/functions: ${missing.join(', ')}`);
    process.exit(1);
}

const groups = {
    all: files,
    fast: files.filter((name) => !slowFiles.includes(name)),
    ...SLOW_GROUPS,
};
const group = process.argv[2] ?? 'all';
if (!Object.hasOwn(groups, group)) {
    console.error(
        `Unknown group "${group}": ${Object.keys(groups).join(', ')}`,
    );
    process.exit(1);
}

const paths = groups[group].map((name) => `tests/functions/${name}`).join(' ');
const { status } = spawnSync(
    process.execPath,
    ['scripts/emulators.mjs', `node --test --test-concurrency=1 ${paths}`],
    { cwd: root, stdio: 'inherit' },
);
process.exit(status ?? 1);
