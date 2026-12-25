// thumbnails that are finished after the photo was removed or replaced.
// Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';
const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { cert, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const sharp = require('sharp');
// refuse to run against a real project
assert.ok(
    process.env.FIRESTORE_EMULATOR_HOST &&
        process.env.FIREBASE_STORAGE_EMULATOR_HOST,
    'Emulators not set',
);
initializeApp({
    projectId: 'demo-everygram',
    storageBucket: 'everygram.appspot.com',
    // the throwaway key of scripts/emulators.mjs, to sign the thumbnail urls
    credential: cert(require('./lib/everygram-firebase-adminsdk.json')),
});
// The handlers are called directly, with an event that is older than the docs:
// the state a slow run finds after generating the thumbnails. The docs are only
// created, so the emulated onGearUpdated and onTripUpdated don't run.
const { onGearUpdated } = require('./lib/event-handlers/on-gear-updated.js');
const { onTripUpdated } = require('./lib/event-handlers/on-trip-updated.js');

const db = getFirestore();
const bucket = getStorage().bucket();
const role = { 'thumbs-owner': 'owner' };
const oldPhoto = { fileName: 'old.jpg', url: 'old' };
const newPhoto = { fileName: 'new.jpg', url: 'new' };
const OLD_FILES = ['old.jpg', 'old.jpg/md', 'old.jpg/sm', 'old.jpg/xs'];

const snapshot = (data) => ({ data: () => data });
const upload = async (path) => {
    const buffer = await sharp({
        create: { width: 200, height: 200, channels: 3, background: '#888' },
    })
        .jpeg()
        .toBuffer();
    await bucket.file(path).save(buffer, { contentType: 'image/jpeg' });
};
const listFiles = async (folder) =>
    (await bucket.getFiles({ prefix: folder }))[0]
        .map(({ name }) => name.slice(folder.length))
        .sort();
const assertHasThumbnails = (photo) => {
    assert.equal(photo.fileName, 'old.jpg');
    assert.deepEqual(Object.keys(photo.thumbnails).sort(), ['md', 'sm', 'xs']);
};

describe('stale thumbnails', { timeout: 120000 }, () => {
    before(() => db.doc('userGears/thumbs-owner').set({ gears: {} }));

    // `gear` and `userGear`: the docs after the thumbnails are generated
    const runGear = async (id, { gear, userGear }) => {
        const base = { name: id, weight: 1, role };
        await upload(`gear/${id}/old.jpg`);
        if (gear) await db.doc(`gear/${id}`).set({ ...base, ...gear });
        if (userGear) {
            await db
                .doc('userGears/thumbs-owner')
                .update({ [`gears.${id}`]: { ...base, id, ...userGear } });
        }
        await onGearUpdated.run({
            params: { gearId: id },
            data: {
                before: snapshot(base),
                after: snapshot({ ...base, photo: oldPhoto }),
            },
        });
        const [gearDoc, userGearsDoc] = await Promise.all([
            db.doc(`gear/${id}`).get(),
            db.doc('userGears/thumbs-owner').get(),
        ]);
        return {
            gear: gearDoc.data(),
            userGear: userGearsDoc.data().gears[id],
            files: await listFiles(`gear/${id}/`),
        };
    };

    test('gear: same photo gets its thumbnails', async () => {
        const { gear, userGear, files } = await runGear('st-same', {
            gear: { photo: oldPhoto },
            userGear: { photo: oldPhoto },
        });
        assertHasThumbnails(gear.photo);
        assertHasThumbnails(userGear.photo);
        assert.deepEqual(files, OLD_FILES);
    });
    test('gear: photo removed', async () => {
        const { gear, userGear, files } = await runGear('st-removed', {
            gear: {},
            userGear: {},
        });
        assert.equal(gear.photo, undefined);
        assert.equal(userGear.photo, undefined);
        // the photo itself is deleted by the run of the removal
        assert.deepEqual(files, ['old.jpg']);
    });
    test('gear: photo replaced', async () => {
        const { gear, userGear, files } = await runGear('st-replaced', {
            gear: { photo: newPhoto },
            userGear: { photo: newPhoto },
        });
        assert.deepEqual(gear.photo, newPhoto);
        assert.deepEqual(userGear.photo, newPhoto);
        assert.deepEqual(files, ['old.jpg']);
    });
    test('gear: gear deleted', async () => {
        const { gear, userGear, files } = await runGear('st-deleted', {});
        assert.equal(gear, undefined);
        assert.equal(userGear, undefined);
        assert.deepEqual(files, ['old.jpg']);
    });
    test('gear: gear and userGears are checked on their own', async () => {
        const onlyGear = await runGear('st-only-gear', {
            gear: { photo: oldPhoto },
            userGear: { photo: newPhoto },
        });
        assertHasThumbnails(onlyGear.gear.photo);
        assert.deepEqual(onlyGear.userGear.photo, newPhoto);
        assert.deepEqual(onlyGear.files, OLD_FILES);

        const onlyUserGear = await runGear('st-only-user-gear', {
            gear: {},
            userGear: { photo: oldPhoto },
        });
        assert.equal(onlyUserGear.gear.photo, undefined);
        assertHasThumbnails(onlyUserGear.userGear.photo);
        assert.deepEqual(onlyUserGear.files, OLD_FILES);
    });

    // `trip`: the doc after the thumbnails are generated
    const runTrip = async (id, trip) => {
        const base = { title: id, role, isPublished: false };
        await upload(`trip/${id}/old.jpg`);
        if (trip) await db.doc(`trip/${id}`).set({ ...base, ...trip });
        await onTripUpdated.run({
            params: { tripId: id },
            data: {
                before: snapshot(base),
                after: snapshot({ ...base, bannerImage: oldPhoto }),
            },
        });
        return {
            trip: (await db.doc(`trip/${id}`).get()).data(),
            files: await listFiles(`trip/${id}/`),
        };
    };

    test('trip: same banner gets its thumbnails', async () => {
        const { trip, files } = await runTrip('st-same', {
            bannerImage: oldPhoto,
        });
        assertHasThumbnails(trip.bannerImage);
        assert.deepEqual(files, OLD_FILES);
    });
    test('trip: banner removed', async () => {
        const { trip, files } = await runTrip('st-removed', {});
        assert.equal(trip.bannerImage, undefined);
        assert.deepEqual(files, ['old.jpg']);
    });
    test('trip: banner replaced', async () => {
        const { trip, files } = await runTrip('st-replaced', {
            bannerImage: newPhoto,
        });
        assert.deepEqual(trip.bannerImage, newPhoto);
        assert.deepEqual(files, ['old.jpg']);
    });
    test('trip: trip deleted', async () => {
        const { trip, files } = await runTrip('st-deleted');
        assert.equal(trip, undefined);
        assert.deepEqual(files, ['old.jpg']);
    });
});
