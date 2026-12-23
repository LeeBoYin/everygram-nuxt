// Trip shares after the owner's categories change.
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

const UID = 'category-owner';
const TRIP = 'ct1';
const SNOW = 'c_aB3dE6gH9jK2mN5pQ8rS';
const role = { [UID]: 'owner' };
const packs = { id: 'packs', icon: 'backpack', color: '#7C909B' };
const tools = { id: 'tools', icon: 'hardware', color: '#848A7A' };
const snow = { id: SNOW, name: 'Snow', icon: 'ac_unit', color: '#3F8580' };
// longer than the 10 seconds a category change waits
const SETTLE = 16_000;

const shareRef = db.doc(`tripShare/${TRIP}`);
const userMetaRef = db.doc(`userMeta/${UID}`);
let publishes = [];
let stop;

// writes the way the client does: gears, userGears and userMeta at once
const commit = ({ categories, list }) => {
    const batch = db.batch();
    const updated = FieldValue.serverTimestamp();
    for (const [id, category] of Object.entries(categories ?? {})) {
        batch.update(db.doc(`gear/${id}`), { category, updated });
        batch.update(db.doc(`userGears/${UID}`), {
            [`gears.${id}.category`]: category,
        });
    }
    if (list) {
        batch.update(userMetaRef, { gearCategories: { list, updated } });
    }
    return batch.commit();
};
const countPublishes = async (write, settle = SETTLE) => {
    await sleep(500);
    publishes = [];
    await write();
    await sleep(settle);
    return publishes.length;
};
const share = async () => (await shareRef.get()).data();

describe('gear categories', { timeout: 300_000 }, () => {
    before(async () => {
        await getAuth().createUser({ uid: UID, displayName: 'Cat' });
        const gears = Object.fromEntries(
            ['cg1', 'cg2', 'cg3'].map((id) => [
                id,
                { id, name: id, weight: 100, category: 'packs', role },
            ]),
        );
        await Promise.all([
            ...Object.values(gears).map((gear) =>
                db.doc(`gear/${gear.id}`).set(gear),
            ),
            db.doc(`userGears/${UID}`).set({ gears }),
            userMetaRef.set({ userId: UID, locale: 'en' }),
        ]);
        const tripGears = (...ids) =>
            Object.fromEntries(ids.map((id) => [id, { id, quantity: 1 }]));
        await db.doc(`trip/${TRIP}`).set({
            title: 't',
            role,
            isPublished: false,
            gears: tripGears('cg1', 'cg2'),
            wornGears: tripGears('cg3'),
            consumables: {},
        });
        stop = shareRef.onSnapshot((s) => publishes.push(s.data() ?? null));
        await db.doc(`trip/${TRIP}`).update({ isPublished: true });
        for (let i = 0; i < 80 && !(await share()); i++) await sleep(500);
        await sleep(2000);
    });
    after(() => stop());

    test('a user who never changed them: nothing is added, and gears publish at once', async () => {
        assert.ok(!('gearCategories' in (await share())));
        assert.equal(
            await countPublishes(() =>
                commit({ categories: { cg1: 'tools' } }),
            ),
            1,
        );
        assert.ok(!('gearCategories' in (await share())));
    });

    test('other changes of userMeta do not publish', async () => {
        assert.equal(
            await countPublishes(() => userMetaRef.update({ currency: 'USD' })),
            0,
        );
    });

    test('several changes publish once, with the used categories in order', async () => {
        const { tripShareCreated } = await share();
        assert.equal(
            await countPublishes(async () => {
                await commit({ list: [tools, packs, snow] });
                await sleep(1500);
                await commit({
                    list: [tools, { ...packs, name: 'Bags' }, snow],
                });
                // the emulator runs a function one at a time, so each change
                // waits for the one before
            }, SETTLE * 2),
            1,
        );
        const after = await share();
        assert.deepEqual(after.gearCategories, [
            tools,
            { ...packs, name: 'Bags' },
        ]);
        // the trip does not move to the top of the public trips
        assert.ok(after.tripShareCreated.isEqual(tripShareCreated));
    });

    test('a change of a category the trip does not use publishes nothing', async () => {
        assert.equal(
            await countPublishes(() =>
                commit({
                    list: [
                        tools,
                        { ...packs, name: 'Bags' },
                        { ...snow, name: 'Ice' },
                    ],
                }),
            ),
            0,
        );
    });

    test('deleting a category publishes once', async () => {
        assert.equal(
            await countPublishes(() =>
                commit({
                    categories: { cg2: 'others', cg3: 'others' },
                    list: [tools, snow],
                }),
            ),
            1,
        );
        const after = await share();
        assert.deepEqual(after.gearCategories, [tools]);
        assert.equal(after.gears.cg2.category, 'others');
        assert.equal(after.wornGears.cg3.category, 'others');
    });

    test('undoing it publishes once', async () => {
        assert.equal(
            await countPublishes(() =>
                commit({
                    categories: { cg2: 'packs', cg3: 'packs' },
                    list: [tools, packs, snow],
                }),
            ),
            1,
        );
        const after = await share();
        assert.deepEqual(after.gearCategories, [tools, packs]);
        assert.equal(after.gears.cg2.category, 'packs');
    });

    test('changing the gear of a category deleted before still publishes', async () => {
        await commit({ list: [tools, snow] });
        await sleep(SETTLE);
        assert.equal(
            await countPublishes(() => commit({ categories: { cg2: SNOW } })),
            1,
        );
        assert.deepEqual((await share()).gearCategories, [tools, snow]);
    });
});
