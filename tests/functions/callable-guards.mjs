// App Check, auth and input checks of the public callables.
// Usage: npm run test:functions (starts the emulators)
// Nothing here reaches lighterpack.com.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore emulator not set');

initializeApp({ projectId: 'demo-everygram' });
const db = getFirestore();

const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
// the Functions emulator decodes App Check tokens without verifying them
const appCheckToken = `${encode({ alg: 'none' })}.${encode({ sub: 'demo-app-id' })}.emulator`;

const call = async (name, data, { appCheck, idToken } = {}) => {
    const response = await fetch(
        `http://127.0.0.1:5001/demo-everygram/asia-northeast1/${name}`,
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

describe('public callables', { timeout: 120_000 }, () => {
    let idToken;
    let uid;
    before(async () => {
        const response = await fetch(
            'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key',
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ returnSecureToken: true }),
            },
        );
        const body = await response.json();
        idToken = body.idToken;
        uid = body.localId;
        assert.ok(idToken);
        assert.ok(uid);
    });

    test('incrementTripShareView requires App Check', async () => {
        await db.doc('tripShare/guard1').set({});
        const { error } = await call('incrementTripShareView', {
            tripId: 'guard1',
        });
        assert.equal(error?.status, 'UNAUTHENTICATED');
        assert.ok(!(await db.doc('tripMeta/guard1').get()).exists);
    });

    test('incrementTripShareView counts signed out visitors', async () => {
        const { result } = await call(
            'incrementTripShareView',
            { tripId: 'guard1' },
            { appCheck: true },
        );
        assert.deepEqual(result, { success: true });
        const meta = (await db.doc('tripMeta/guard1').get()).data();
        assert.equal(meta.viewCount, 1);
    });

    test('getLighterPackPackData requires App Check', async () => {
        const { error } = await call(
            'getLighterPackPackData',
            { listId: 'abc123' },
            { idToken },
        );
        assert.equal(error?.status, 'UNAUTHENTICATED');
    });

    test('getLighterPackPackData requires sign in', async () => {
        const { error } = await call(
            'getLighterPackPackData',
            { listId: 'abc123' },
            { appCheck: true },
        );
        assert.equal(error?.status, 'UNAUTHENTICATED');
        assert.equal(error.message, 'Login required');
    });

    test('getLighterPackPackData rejects invalid list IDs', async () => {
        const invalid = [
            undefined,
            '',
            123,
            ['abc123'],
            '../csv/abc123',
            'abc123?x=1',
            'abc123#x',
            'abc%2F123',
            'abc 123',
            'abc123\n',
            'a'.repeat(17),
        ];
        for (const listId of invalid) {
            const { error } = await call(
                'getLighterPackPackData',
                { listId },
                { appCheck: true, idToken },
            );
            assert.equal(
                error?.status,
                'INVALID_ARGUMENT',
                JSON.stringify(listId),
            );
        }
    });

    test('convertLighterpackGears requires App Check', async () => {
        const { error } = await call(
            'convertLighterpackGears',
            { rows: [[0, 'Tent', 'Shelter', '', '']] },
            { idToken },
        );
        assert.equal(error?.status, 'UNAUTHENTICATED');
    });

    test('convertLighterpackGears requires sign in', async () => {
        const { error } = await call(
            'convertLighterpackGears',
            { rows: [[0, 'Tent', 'Shelter', '', '']] },
            { appCheck: true },
        );
        assert.equal(error?.status, 'UNAUTHENTICATED');
        assert.equal(error.message, 'Login required');
    });

    test('convertLighterpackGears rejects invalid rows', async () => {
        for (const data of [{}, { rows: [] }, { rows: [['bad']] }]) {
            const { error } = await call('convertLighterpackGears', data, {
                appCheck: true,
                idToken,
            });
            assert.equal(error?.status, 'INVALID_ARGUMENT');
        }
    });

    test('convertLighterpackGears enforces per-user rate limit', async () => {
        const now = Date.now();
        await db.doc(`rateLimits/convertLighterpackGears_${uid}`).set({
            timestamps: Array.from({ length: 10 }, (_, i) => now - i * 1000),
            updatedAt: now,
        });
        const { error } = await call(
            'convertLighterpackGears',
            { rows: [[0, 'Tent', 'Shelter', '', '']] },
            { appCheck: true, idToken },
        );
        assert.equal(error?.status, 'RESOURCE_EXHAUSTED');
    });

    test('evaluateRateLimitWindow drops expired timestamps and enforces maxRequests', () => {
        const { evaluateRateLimitWindow } = require('./lib/utils/rate-limit');
        const now = 1_000_000;
        const windowMs = 60_000;

        // Expired timestamps are dropped so request is allowed
        const expired = evaluateRateLimitWindow([now - 60_000, now - 120_000], {
            maxRequests: 2,
            windowMs,
            now,
        });
        assert.equal(expired.allowed, true);
        assert.deepEqual(expired.nextTimestamps, [now]);

        // Full window rejects without appending
        const full = evaluateRateLimitWindow([now - 10_000, now - 1_000], {
            maxRequests: 2,
            windowMs,
            now,
        });
        assert.equal(full.allowed, false);
        assert.deepEqual(full.nextTimestamps, [now - 10_000, now - 1_000]);

        // Malformed / missing input resets cleanly
        const malformed = evaluateRateLimitWindow('bad', {
            maxRequests: 2,
            windowMs,
            now,
        });
        assert.equal(malformed.allowed, true);
        assert.deepEqual(malformed.nextTimestamps, [now]);
    });

    test('onUserProfileUpdated requires App Check', async () => {
        const { error } = await call('onUserProfileUpdated', {}, { idToken });
        assert.equal(error?.status, 'UNAUTHENTICATED');
    });

    test('onUserProfileUpdated requires sign in', async () => {
        const { error } = await call(
            'onUserProfileUpdated',
            {},
            { appCheck: true },
        );
        assert.equal(error?.status, 'UNAUTHENTICATED');
        assert.equal(error.message, 'Login required');
    });

    test('onUserProfileUpdated updates caller tripShare docs when signed in with App Check', async () => {
        await db.doc('tripShare/profile-guard-1').set({
            role: { [uid]: 'owner' },
            owner: { displayName: 'Old', photoURL: '' },
        });
        const { result } = await call(
            'onUserProfileUpdated',
            {},
            { appCheck: true, idToken },
        );
        assert.deepEqual(result, { tripShareUpdated: 1 });
    });
});
