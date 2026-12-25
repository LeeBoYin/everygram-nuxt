// tripShare field whitelist tests. Usage: npm run test:functions
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

// refuse to run against a real project
assert.ok(
    process.env.FIRESTORE_EMULATOR_HOST &&
        process.env.FIREBASE_AUTH_EMULATOR_HOST,
    'Emulators not set',
);
initializeApp({ projectId: 'demo-everygram' });
const db = getFirestore();
const UID = 'whitelist-owner';
const role = { [UID]: 'owner' };
const published = Timestamp.fromDate(new Date('2026-01-01T00:00:00Z'));

const content = {
    title: 'whitelist trip',
    description: 'desc',
    dateMode: 'single',
    startDate: '2026-02-01',
    endDate: '2026-02-01',
    bannerImage: { url: 'https://example.com/b.jpg', fileName: 'b' },
    consumables: { c1: { id: 'c1', name: 'water', weight: 500 } },
    published,
    role,
};

const waitForShare = async () => {
    for (let i = 0; i < 80; i++) {
        const doc = await db.doc('tripShare/wl1').get();
        if (doc.exists) return doc.data();
        await sleep(500);
    }
    assert.fail('timeout');
};

describe('publishTrip', () => {
    before(async () => {
        await getAuth().createUser({ uid: UID, displayName: 'Whitelist' });
        await db.doc('gear/wg1').set({
            name: 'tent',
            weight: 100,
            category: 'shelter',
            role,
            privateNote: 'secret',
        });
        await db.doc('trip/wl1').set({
            ...content,
            gears: { wg1: { id: 'wg1', quantity: 2 } },
            wornGears: {},
            isPublished: false,
            created: published,
            privateMemo: 'secret',
            packing: { gears: { wg1: true } },
        });
        await db.doc('trip/wl1').update({ isPublished: true });
    });

    test('copies the whitelisted trip fields only', async () => {
        const { tripShareCreated, ...share } = await waitForShare();
        assert.ok(tripShareCreated);
        assert.deepEqual(share, {
            ...content,
            id: 'wl1',
            gears: {
                wg1: {
                    id: 'wg1',
                    name: 'tent',
                    weight: 100,
                    category: 'shelter',
                    quantity: 2,
                },
            },
            wornGears: {},
            owner: { displayName: 'Whitelist', photoURL: '' },
            baseWeight: 200,
            consumablesWeight: 500,
            packWeight: 700,
            wornWeight: 0,
        });
    });

    test('does not republish tripShare when only packing changes', async () => {
        const before = await waitForShare();
        await db.doc('trip/wl1').update({
            'packing.consumables.c1': true,
        });
        await sleep(1500);
        const after = (await db.doc('tripShare/wl1').get()).data();
        assert.deepEqual(after.tripShareCreated, before.tripShareCreated);
        assert.equal('packing' in after, false);
    });
});
