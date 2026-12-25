// trip photo tests. Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { getStorage } = require('firebase-admin/storage');

// refuse to run against a real project
assert.ok(
    process.env.FIRESTORE_EMULATOR_HOST &&
        process.env.FIREBASE_AUTH_EMULATOR_HOST &&
        process.env.FIREBASE_STORAGE_EMULATOR_HOST,
    'Emulators not set',
);
initializeApp({
    projectId: 'demo-everygram',
    storageBucket: 'everygram.appspot.com',
});
const db = getFirestore();
const UID = 'photo-owner';
const role = { [UID]: 'owner' };

const tag = (id, itemId, type = 'gear', x = 0.5) => ({
    id,
    type,
    itemId,
    x,
    y: 0.25,
});
const image = (fileName) => ({ url: 'u', fileName, width: 4, height: 3 });
const photo = (slot, order, tags) => ({
    ownerUid: UID,
    tripId: 'tp1',
    order,
    image: image(`p${slot}-lg`),
    thumbnail: image(`p${slot}-sm`),
    tags,
    gearIds: [
        ...new Set(tags.filter((t) => t.type === 'gear').map((t) => t.itemId)),
    ],
});

const share = async () => (await db.doc('tripShare/tp1').get()).data();
const waitFor = async (read, check) => {
    let value;
    for (let i = 0; i < 80; i++) {
        value = await read();
        if (check(value)) return value;
        await sleep(500);
    }
    assert.fail(`timeout, last value: ${JSON.stringify(value)}`);
};
const fileExists = async (name) =>
    (await getStorage().bucket().file(`trip/tp1/${name}`).exists())[0];
const ids = (tags) => tags.map(({ id }) => id);

describe('trip photos', { timeout: 300_000 }, () => {
    let published;

    before(async () => {
        const gear = { weight: 100, category: 'others', role };
        await getAuth().createUser({ uid: UID, displayName: 'Photo' });
        await db.doc('gear/tg1').set({ ...gear, name: 'tent' });
        await db.doc('gear/tg2').set({ ...gear, name: 'shoes' });
        await db.doc('userGears/' + UID).set({
            gears: {
                tg1: { ...gear, id: 'tg1', name: 'tent' },
                tg2: { ...gear, id: 'tg2', name: 'shoes' },
            },
        });
        await db.doc('trip/tp1').set({
            title: 't',
            role,
            isPublished: false,
            gears: { tg1: { id: 'tg1', quantity: 1 } },
            wornGears: { tg2: { id: 'tg2', quantity: 1 } },
            consumables: { c1: { id: 'c1', name: 'water', weight: 500 } },
        });
        await Promise.all(
            ['p0-lg', 'p0-sm', 'p1-lg'].map((name) =>
                getStorage()
                    .bucket()
                    .file(`trip/tp1/${name}`)
                    .save('x', { contentType: 'image/webp' }),
            ),
        );
        await db
            .doc('tripPhoto/tp1_0')
            .set(
                photo(0, 1, [
                    tag('a', 'tg1'),
                    tag('b', 'tg2'),
                    tag('c', 'c1', 'consumable'),
                    tag('notInTrip', 'tg9'),
                    tag('outside', 'tg1', 'gear', 1.5),
                    { id: 'broken', extra: 'secret' },
                ]),
            );
    });

    test('photos of a private trip are not published', async () => {
        await sleep(5000);
        assert.equal(await share(), undefined);
    });

    test('publishing copies the photos without invalid tags', async () => {
        await db.doc('trip/tp1').update({ isPublished: true });
        published = await waitFor(share, (value) => value);
        assert.equal(published.photos.length, 1);
        const [first] = published.photos;
        assert.deepEqual(Object.keys(first).sort(), [
            'id',
            'image',
            'tags',
            'thumbnail',
        ]);
        assert.deepEqual(ids(first.tags), ['a', 'b', 'c']);
    });

    test('a new photo is added in order, without republishing', async () => {
        await db.doc('tripPhoto/tp1_1').set(photo(1, 0, [tag('d', 'tg1')]));
        const value = await waitFor(share, (s) => s.photos?.length === 2);
        assert.deepEqual(ids(value.photos), ['tp1_1', 'tp1_0']);
        assert.ok(value.tripShareCreated.isEqual(published.tripShareCreated));
    });

    test('shapes are published once they are computed', async () => {
        const shape = {
            x: 0.5,
            y: 0.25,
            score: 0.97,
            box: [0.4, 0.1, 0.6, 0.4],
            outline: [0.4, 0.1, 0.6, 0.1, 0.5, 0.4],
        };
        const { box: _box, outline: _outline, ...nothingFound } = shape;
        await db.doc('tripPhoto/tp1_0').update({
            shapes: {
                a: { ...shape, model: 'm' },
                b: { ...shape, x: 0.1, model: 'm' }, // the tag moved
                c: { ...nothingFound, model: 'm' },
                notInTrip: { ...shape, model: 'm' },
            },
        });
        const getShapes = (value) =>
            value.photos.find(({ id }) => id === 'tp1_0').shapes;
        const value = await waitFor(share, getShapes);
        assert.deepEqual(getShapes(value), { a: shape });
        assert.ok(value.tripShareCreated.isEqual(published.tripShareCreated));
    });

    test('tags saved in a row end with the last ones', async () => {
        for (let i = 0; i < 6; i++) {
            await db
                .doc('tripPhoto/tp1_1')
                .update({ tags: [tag(`last${i}`, 'tg1')] });
        }
        await waitFor(
            share,
            (s) =>
                s.photos.find(({ id }) => id === 'tp1_1').tags[0]?.id ===
                'last5',
        );
        await sleep(4000);
        const value = await share();
        assert.equal(
            value.photos.find(({ id }) => id === 'tp1_1').tags[0].id,
            'last5',
        );
    });

    test('deleting a gear removes its tags', async () => {
        await db.doc('gear/tg1').delete();
        const read = async () => (await db.doc('tripPhoto/tp1_0').get()).data();
        const value = await waitFor(read, (p) => !p.gearIds.includes('tg1'));
        assert.deepEqual(value.gearIds, ['tg2', 'tg9']);
        assert.ok(!value.tags.some(({ itemId }) => itemId === 'tg1'));
        await waitFor(share, (s) =>
            s.photos.every(({ tags }) => tags.every((t) => t.itemId !== 'tg1')),
        );
    });

    test('deleting a photo deletes its files only', async () => {
        await db.doc('tripPhoto/tp1_0').delete();
        await waitFor(share, (s) => s.photos.length === 1);
        await waitFor(
            async () => [await fileExists('p0-lg'), await fileExists('p0-sm')],
            (files) => files.every((exists) => !exists),
        );
        assert.equal(await fileExists('p1-lg'), true);
    });

    test('deleting the last photo removes the field', async () => {
        await db.doc('tripPhoto/tp1_1').delete();
        await waitFor(share, (s) => !('photos' in s));
    });

    test('deleting the trip deletes its photos', async () => {
        await db.doc('tripPhoto/tp1_2').set(photo(2, 0, []));
        await waitFor(share, (s) => s.photos?.length === 1);
        await db.doc('trip/tp1').delete();
        await waitFor(
            async () => (await db.doc('tripPhoto/tp1_2').get()).exists,
            (exists) => !exists,
        );
        await sleep(3000);
        assert.equal(await share(), undefined);
    });
});
