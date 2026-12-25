// CDN purge of a trip share, with a fake `fetch`: nothing reaches the real site.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, test } from 'node:test';

const require = createRequire(import.meta.url);
const {
    purgeTripShareCache,
} = require('../../functions/lib/utils/purge-trip-share-cache.js');

const realFetch = globalThis.fetch;
const emulatorFlag = process.env.FUNCTIONS_EMULATOR;
beforeEach(() => {
    delete process.env.FUNCTIONS_EMULATOR;
});
afterEach(() => {
    globalThis.fetch = realFetch;
    if (emulatorFlag !== undefined) {
        process.env.FUNCTIONS_EMULATOR = emulatorFlag;
    }
});

test('asks the site to purge the trip', async () => {
    const requests = [];
    globalThis.fetch = async (url, { method }) => {
        requests.push([method, url]);
        return Response.json({ purged: true });
    };
    assert.equal(await purgeTripShareCache('t1'), true);
    assert.deepEqual(requests, [
        ['POST', 'https://everygram.app/api/trip-share/t1/purge'],
    ]);
});

test('never throws', async () => {
    const replies = [
        () => Response.json({ purged: false }),
        () => new Response('<html>', { status: 502 }),
        () => {
            throw new TypeError('fetch failed');
        },
    ];
    for (const reply of replies) {
        globalThis.fetch = async () => reply();
        assert.equal(await purgeTripShareCache('t1'), false);
    }
});

test('does nothing in the emulators', async () => {
    process.env.FUNCTIONS_EMULATOR = 'true';
    globalThis.fetch = () => assert.fail('must not be called');
    assert.equal(await purgeTripShareCache('t1'), false);
});
