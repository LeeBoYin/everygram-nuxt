// Trip shares after the owner's consumable categories change.
// Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

// refuse to run against a real project
assert.ok(
    process.env.FIRESTORE_EMULATOR_HOST &&
        process.env.FIREBASE_AUTH_EMULATOR_HOST,
    'Emulators not set',
);
initializeApp({ projectId: 'demo-everygram' });
const db = getFirestore();

const UID = 'consumable-owner';
const TRIP = 'cct1';
const SNACKS = 'c_aB3dE6gH9jK2mN5pQ8rS';
const food = { id: 'food', icon: 'restaurant' };
const fuel = { id: 'fuel', icon: 'local_fire_department' };
const snacks = { id: SNACKS, name: 'Snacks', icon: 'cookie' };
// longer than the 10 seconds a category change waits
const SETTLE = 16_000;

const tripRef = db.doc(`trip/${TRIP}`);
const shareRef = db.doc(`tripShare/${TRIP}`);
const userMetaRef = db.doc(`userMeta/${UID}`);
let publishes = [];
let stop;

// writes the way the client does: trips and userMeta at once, without
// `trip.updated`
const commit = ({ categories, list }) => {
    const batch = db.batch();
    if (categories) {
        batch.update(
            tripRef,
            Object.fromEntries(
                Object.entries(categories).map(([id, category]) => [
                    `consumables.${id}.category`,
                    category,
                ]),
            ),
        );
    }
    batch.update(userMetaRef, {
        consumableCategories: { list, updated: FieldValue.serverTimestamp() },
    });
    return batch.commit();
};
const countPublishes = async (write) => {
    await sleep(500);
    publishes = [];
    await write();
    await sleep(SETTLE);
    return publishes.length;
};
const share = async () => (await shareRef.get()).data();

describe('consumable categories', { timeout: 300_000 }, () => {
    before(async () => {
        await getAuth().createUser({ uid: UID, displayName: 'Con' });
        await Promise.all([
            db.doc(`userGears/${UID}`).set({ gears: {} }),
            userMetaRef.set({ userId: UID, locale: 'en' }),
        ]);
        const consumable = (id, category) => ({
            id,
            name: id,
            weight: 100,
            category,
        });
        await tripRef.set({
            title: 't',
            role: { [UID]: 'owner' },
            isPublished: false,
            gears: {},
            wornGears: {},
            consumables: {
                rice: consumable('rice', 'food'),
                bar: consumable('bar', 'food'),
                gas: consumable('gas', 'fuel'),
            },
            updated: FieldValue.serverTimestamp(),
        });
        stop = shareRef.onSnapshot((s) => publishes.push(s.data() ?? null));
        await tripRef.update({ isPublished: true });
        for (let i = 0; i < 80 && !(await share()); i++) await sleep(500);
        await sleep(2000);
    });
    after(() => stop());

    test('a user who never changed them: nothing is added', async () => {
        assert.ok(!('consumableCategories' in (await share())));
    });

    test('a change publishes once, with the used categories in order', async () => {
        const { tripShareCreated } = await share();
        const list = [fuel, { ...food, name: 'Meals' }, snacks];
        assert.equal(await countPublishes(() => commit({ list })), 1);
        const after = await share();
        assert.deepEqual(after.consumableCategories, list.slice(0, 2));
        // left out, as the gear categories did not change
        assert.ok(!('gearCategories' in after));
        // the trip does not move to the top of the public trips
        assert.ok(after.tripShareCreated.isEqual(tripShareCreated));
    });

    test('deleting a category publishes once', async () => {
        const { tripShareCreated } = await share();
        assert.equal(
            await countPublishes(() =>
                commit({
                    categories: { rice: 'others', bar: 'others' },
                    list: [fuel, snacks],
                }),
            ),
            1,
        );
        const after = await share();
        assert.deepEqual(after.consumableCategories, [fuel]);
        assert.equal(after.consumables.rice.category, 'others');
        assert.equal(after.consumables.bar.category, 'others');
        assert.ok(after.tripShareCreated.isEqual(tripShareCreated));
    });

    test('undoing it publishes once', async () => {
        assert.equal(
            await countPublishes(() =>
                commit({
                    categories: { rice: 'food', bar: 'food' },
                    list: [fuel, food, snacks],
                }),
            ),
            1,
        );
        const after = await share();
        assert.deepEqual(after.consumableCategories, [fuel, food]);
        assert.equal(after.consumables.rice.category, 'food');
    });

    test('changing the category of one consumable publishes at once', async () => {
        assert.equal(
            await countPublishes(() =>
                tripRef.update({
                    'consumables.bar.category': SNACKS,
                    updated: FieldValue.serverTimestamp(),
                }),
            ),
            1,
        );
        const after = await share();
        assert.deepEqual(after.consumableCategories, [fuel, food, snacks]);
        assert.equal(after.consumables.bar.category, SNACKS);
    });
});
