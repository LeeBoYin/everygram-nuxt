// The daily performance numbers against the Firestore emulator.
// Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { Timestamp, getFirestore } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore emulator not set');

initializeApp({ projectId: 'demo-everygram' });
const db = getFirestore();

// calls the built function in this process: the emulator has no scheduler
const run = (now) =>
    require('./lib/analytics/aggregate-performance.js').runPerformanceAggregation(
        new Date(now),
    );
const seed = (id, receivedAt, env, values) =>
    db.doc(`performanceBatches/${id}`).set({
        env,
        platform: 'pwa',
        appVersion: 'abcdef0',
        samples: values.map((value) => ({
            name: 'lcp',
            value,
            page: 'gears',
            load: 'warm',
        })),
        receivedAt: Timestamp.fromDate(new Date(receivedAt)),
    });
const readDaily = async () =>
    Object.fromEntries(
        (await db.collection('performanceDaily').get()).docs.map((doc) => [
            doc.id,
            JSON.parse(doc.data().samplesJson).map(({ value }) => value),
        ]),
    );

describe('aggregatePerformance', { timeout: 120_000 }, () => {
    before(async () => {
        for (const name of ['performanceBatches', 'performanceDaily']) {
            await db.recursiveDelete(db.collection(name));
        }
        await seed('a', '2026-11-28T10:00:00+08:00', 'staging', [1, 2]);
        await seed('b', '2026-11-30T00:00:00+08:00', 'production', [3]);
        await seed('c', '2026-11-30T23:00:00+08:00', 'staging', [4]);
        await seed('d', '2026-12-01T00:00:00+08:00', 'production', [5]);
        await seed('e', '2026-11-20T10:00:00+08:00', 'production', [6]);
    });

    test('saves each environment, and the missed days of a week', async () => {
        const expected = {
            'production_2026-11-30': [3],
            'staging_2026-11-28': [1, 2],
            'staging_2026-11-30': [4],
        };
        await run('2026-12-01T03:00:00+08:00');
        assert.deepEqual(await readDaily(), expected);
        // running it again gives the same result
        await run('2026-12-01T03:00:00+08:00');
        assert.deepEqual(await readDaily(), expected);
    });
});
