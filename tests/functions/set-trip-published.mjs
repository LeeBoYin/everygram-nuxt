// Publishing with one callable. Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, beforeEach, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore emulator not set');

initializeApp({ projectId: 'demo-everygram' });
const db = getFirestore();

const SETTLE_MS = 8000;
const TRIP = 'stp1';
const tripRef = db.doc(`trip/${TRIP}`);
const shareRef = db.doc(`tripShare/${TRIP}`);
const read = async (ref) => (await ref.get()).data();

const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
// the Functions emulator decodes App Check tokens without verifying them
const appCheckToken = `${encode({ alg: 'none' })}.${encode({ sub: 'demo-app-id' })}.emulator`;

const signUp = async () => {
    const response = await fetch(
        'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ returnSecureToken: true }),
        },
    );
    const { idToken, localId } = await response.json();
    return { idToken, uid: localId };
};

const call = async (data, { idToken, appCheck = true } = {}) => {
    const response = await fetch(
        'http://127.0.0.1:5001/demo-everygram/asia-northeast1/setTripPublished',
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(appCheck && { 'X-Firebase-AppCheck': appCheckToken }),
                ...(idToken && { Authorization: `Bearer ${idToken}` }),
            },
            body: JSON.stringify({ data }),
        },
    );
    return response.json();
};

describe('setTripPublished', { timeout: 300_000 }, () => {
    let owner;
    let stranger;
    let shareWrites = [];
    let stop;
    const setPublished = (isPublished, user = owner) =>
        call({ tripId: TRIP, isPublished, clientVersion: 1 }, user);

    before(async () => {
        [owner, stranger] = await Promise.all([signUp(), signUp()]);
        const gear = {
            name: 'tent',
            weight: 100,
            category: 'shelter',
            role: { [owner.uid]: 'owner' },
        };
        await db.doc('gear/g1').set(gear);
        stop = shareRef.onSnapshot((doc) =>
            shareWrites.push(doc.data() ?? null),
        );
    });
    after(() => stop?.());

    beforeEach(async () => {
        await shareRef.delete();
        await tripRef.set({
            title: 'trip',
            role: { [owner.uid]: 'owner' },
            isPublished: false,
            gears: { g1: { id: 'g1', quantity: 2 } },
            wornGears: {},
            consumables: {},
        });
        await sleep(1000);
        shareWrites = [];
    });

    test('refuses calls that are not allowed, and writes nothing', async () => {
        const data = { tripId: TRIP, isPublished: true, clientVersion: 1 };
        const cases = [
            [data, { ...owner, appCheck: false }, 'UNAUTHENTICATED'],
            [data, {}, 'UNAUTHENTICATED'],
            [data, stranger, 'NOT_FOUND'],
            [{ ...data, tripId: 'nope' }, owner, 'NOT_FOUND'],
            [{ ...data, tripId: 'a/b' }, owner, 'INVALID_ARGUMENT'],
            [{ ...data, isPublished: 'yes' }, owner, 'INVALID_ARGUMENT'],
        ];
        for (const [input, user, status] of cases) {
            const { error } = await call(input, user);
            assert.equal(error?.status, status, JSON.stringify(input));
        }
        assert.equal((await read(tripRef)).isPublished, false);
        assert.equal(await read(shareRef), undefined);
    });

    test('tells an outdated frontend to update, and writes nothing', async () => {
        for (const clientVersion of [undefined, 0, '1']) {
            const { error } = await call(
                { tripId: TRIP, isPublished: true, clientVersion },
                owner,
            );
            assert.equal(error?.status, 'FAILED_PRECONDITION');
            assert.deepEqual(error.details, { reason: 'client-outdated' });
        }
        assert.equal((await read(tripRef)).isPublished, false);
    });

    test('the share is ready when the call returns, and written once', async () => {
        const { result } = await setPublished(true);
        assert.deepEqual(result, { isPublished: true });
        const [trip, share] = await Promise.all([
            read(tripRef),
            read(shareRef),
        ]);
        assert.equal(trip.isPublished, true);
        assert.ok(trip.published && trip.updated);
        assert.ok(share.published.isEqual(trip.published));
        assert.equal(share.baseWeight, 200);
        // onTripUpdated must not publish it again
        await sleep(SETTLE_MS);
        assert.equal(shareWrites.filter(Boolean).length, 1);
    });

    test('never shares a gear of someone else', async () => {
        const foreign = {
            name: 'secret',
            weight: 5000,
            category: 'tools',
        };
        await Promise.all([
            db.doc('gear/theirs').set({
                ...foreign,
                role: { [stranger.uid]: 'owner' },
            }),
            // no one can tell whose this is
            db.doc('gear/shared').set({
                ...foreign,
                role: { [stranger.uid]: 'owner', [owner.uid]: 'owner' },
            }),
            db.doc('gear/nobodys').set(foreign),
        ]);
        const toTripGears = (ids) =>
            Object.fromEntries(ids.map((id) => [id, { id, quantity: 1 }]));
        await tripRef.update({
            gears: toTripGears(['g1', 'theirs', 'nobodys', 'missing', 'a/b']),
            wornGears: toTripGears(['shared', 'theirs']),
        });
        await setPublished(true);
        const share = await read(shareRef);
        assert.deepEqual(Object.keys(share.gears), ['g1']);
        assert.deepEqual(share.wornGears, {});
        assert.equal(share.packWeight, 100);
        assert.doesNotMatch(JSON.stringify(share), /secret/);
    });

    test('fills in the fields an old gear lacks', async () => {
        await db
            .doc('gear/old')
            .set({ name: 'old', role: { [owner.uid]: 'owner' } });
        await tripRef.update({ gears: { old: { id: 'old', quantity: 1 } } });
        await setPublished(true);
        assert.deepEqual((await read(shareRef)).gears, {
            old: {
                id: 'old',
                name: 'old',
                weight: 0,
                category: 'others',
                quantity: 1,
            },
        });
    });

    test('calling again changes nothing', async () => {
        await setPublished(true);
        const [trip, share] = [await read(tripRef), await read(shareRef)];
        assert.deepEqual((await setPublished(true)).result, {
            isPublished: true,
        });
        assert.deepEqual(await read(tripRef), trip);
        assert.deepEqual(await read(shareRef), share);
    });

    test('writes a missing share of a published trip', async () => {
        // created as published: no trigger publishes it
        await tripRef.delete();
        await sleep(3000);
        await tripRef.set({
            title: 'trip',
            role: { [owner.uid]: 'owner' },
            isPublished: true,
            gears: {},
            wornGears: {},
            consumables: {},
        });
        await setPublished(true);
        assert.equal((await read(shareRef)).title, 'trip');
    });

    test('unpublishing removes the share before the call returns', async () => {
        await setPublished(true);
        assert.deepEqual((await setPublished(false)).result, {
            isPublished: false,
        });
        assert.equal((await read(tripRef)).isPublished, false);
        assert.equal(await read(shareRef), undefined);
        await sleep(SETTLE_MS);
        assert.equal(await read(shareRef), undefined);
    });

    test('late triggers do not undo quick changes', async () => {
        await setPublished(true);
        await setPublished(false);
        await setPublished(true);
        await sleep(SETTLE_MS);
        assert.ok(await read(shareRef));

        // an edit publishes again while the trip is being unpublished
        await tripRef.update({ title: 'new' });
        await setPublished(false);
        await sleep(SETTLE_MS);
        assert.equal(await read(shareRef), undefined);
    });

    test('works next to a frontend that writes the trip itself', async () => {
        const updateTrip = (fields) =>
            tripRef.update({
                ...fields,
                updated: FieldValue.serverTimestamp(),
            });
        await updateTrip({
            isPublished: true,
            published: FieldValue.serverTimestamp(),
        });
        for (let i = 0; i < 40 && !(await read(shareRef)); i++) {
            await sleep(500);
        }
        assert.ok(await read(shareRef));
        await setPublished(false);
        assert.equal(await read(shareRef), undefined);

        await setPublished(true);
        await updateTrip({ isPublished: false });
        for (let i = 0; i < 40 && (await read(shareRef)); i++) {
            await sleep(500);
        }
        assert.equal(await read(shareRef), undefined);
    });
});
