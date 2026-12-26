// `recordEvents` in the emulators.
// Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore emulator not set');

initializeApp({ projectId: 'demo-everygram' });
const db = getFirestore();

const URL_RECORD =
    'http://127.0.0.1:5001/demo-everygram/asia-northeast1/recordEvents';
const ORIGIN = 'http://localhost:3000';
const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
// the emulator doesn't verify App Check tokens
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
    const { idToken, localId, refreshToken } = await response.json();
    assert.ok(idToken);
    return { idToken, uid: localId, refreshToken };
};

// a new ID token has the claims set after the sign up
const refresh = async (refreshToken) => {
    const response = await fetch(
        'http://127.0.0.1:9099/securetoken.googleapis.com/v1/token?key=demo-api-key',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                grant_type: 'refresh_token',
                refresh_token: refreshToken,
            }),
        },
    );
    return (await response.json()).id_token;
};

const createBatch = (overrides) => ({
    batchId: randomUUID(),
    sessionId: randomUUID(),
    sessionAgeMs: 60_000,
    appCheckToken,
    platform: 'mobile',
    referrer: 'search',
    events: [
        {
            name: 'create_gear',
            ageMs: 10_000,
            params: { gear_category: 'packs', trip_id: 'secret-trip' },
        },
        { name: 'unknown_event', ageMs: 0 },
    ],
    ...overrides,
});

const send = async (
    batch,
    { origin = ORIGIN, method = 'POST', headers, body } = {},
) => {
    const response = await fetch(URL_RECORD, {
        method,
        headers: {
            'Content-Type': 'text/plain',
            ...(origin && { Origin: origin }),
            ...headers,
        },
        ...(method === 'POST' && { body: body ?? JSON.stringify(batch) }),
    });
    return response;
};

const read = async ({ batchId }) =>
    (await db.doc(`analyticsBatches/${batchId}`).get()).data();

describe('recordEvents', { timeout: 120_000 }, () => {
    let member;
    before(async () => {
        member = await signUp();
    });

    test('stores a guest batch, filtered by the schema', async () => {
        const batch = createBatch();
        const response = await send(batch);
        assert.equal(response.status, 204);
        assert.equal(
            response.headers.get('access-control-allow-origin'),
            ORIGIN,
        );
        assert.match(response.headers.get('vary'), /Origin/);

        const data = await read(batch);
        const receivedAt = data.receivedAt.toMillis();
        assert.deepEqual(
            {
                ...data,
                sessionStartedAt: receivedAt - data.sessionStartedAt.toMillis(),
                receivedAt: null,
                expireAt: data.expireAt.toMillis() - receivedAt,
                events: data.events.map((event) => ({
                    ...event,
                    at: receivedAt - event.at.toMillis(),
                })),
            },
            {
                env: 'production',
                sessionId: batch.sessionId,
                sessionStartedAt: 60_000,
                platform: 'mobile',
                referrer: 'search',
                events: [
                    {
                        name: 'create_gear',
                        at: 10_000,
                        params: { gear_category: 'packs' },
                    },
                ],
                receivedAt: null,
                expireAt: 90 * 24 * 60 * 60 * 1000,
            },
        );
    });

    test('stores the version of the app, if it is one', async () => {
        const known = createBatch({ appVersion: 'abcdef0' });
        const unknown = createBatch({ appVersion: 'unknown' });
        await Promise.all([send(known), send(unknown)]);
        assert.equal((await read(known)).appVersion, 'abcdef0');
        assert.ok(!('appVersion' in (await read(unknown))));
    });

    test('a member is stored by a hash, without the uid', async () => {
        const batch = createBatch({ idToken: member.idToken });
        assert.equal((await send(batch)).status, 204);
        const data = await read(batch);
        assert.match(data.memberKey, /^[\w-]{16}$/);
        assert.ok(!JSON.stringify(data).includes(member.uid));
        assert.ok(!('isExcluded' in data));

        // the same member gets the same key
        const next = createBatch({ idToken: member.idToken });
        await send(next);
        assert.equal((await read(next)).memberKey, data.memberKey);
    });

    test('a batch sent twice is stored once', async () => {
        const batch = createBatch();
        assert.equal((await send(batch)).status, 204);
        const first = await read(batch);
        assert.equal((await send(batch)).status, 204);
        const found = await db
            .collection('analyticsBatches')
            .where('sessionId', '==', batch.sessionId)
            .get();
        assert.equal(found.size, 1);
        assert.deepEqual(found.docs[0].data(), first);
    });

    test('an admin only leaves an empty excluded document', async () => {
        const admin = await signUp();
        await getAuth().setCustomUserClaims(admin.uid, { adminRole: 'admin' });
        const batch = createBatch({
            idToken: await refresh(admin.refreshToken),
        });
        assert.equal((await send(batch)).status, 204);
        const data = await read(batch);
        assert.equal(data.isExcluded, true);
        assert.deepEqual(data.events, []);
        assert.ok(!('memberKey' in data));
    });

    test('performance numbers are stored without a way to the member', async () => {
        const metric = {
            name: 'lcp',
            value: 1234,
            page: 'gears',
            load: 'cold',
            ageMs: 0,
        };
        const appVersion = Math.random()
            .toString(16)
            .slice(2, 9)
            .padEnd(7, '0');
        const readSamples = async () =>
            (
                await db
                    .collection('performanceBatches')
                    .where('appVersion', '==', appVersion)
                    .get()
            ).docs;
        const batch = createBatch({
            idToken: member.idToken,
            events: [],
            metrics: [metric, { ...metric, page: '/trip/secret' }],
            appVersion,
        });
        assert.equal((await send(batch)).status, 204);
        // sent again after a lost response
        assert.equal((await send(batch)).status, 204);

        const docs = await readSamples();
        assert.equal(docs.length, 1);
        assert.notEqual(docs[0].id, batch.batchId);
        const { receivedAt, expireAt, ...data } = docs[0].data();
        assert.equal(receivedAt.toMillis() % 3_600_000, 0);
        assert.ok(expireAt.toMillis() > Date.now());
        assert.equal(expireAt.toMillis() % 3_600_000, 0);
        assert.deepEqual(data, {
            env: 'production',
            platform: 'mobile',
            appVersion,
            samples: [
                { name: 'lcp', value: 1234, page: 'gears', load: 'cold' },
            ],
        });
        // no event: nothing for the usage statistics
        assert.equal(await read(batch), undefined);

        // the numbers of an admin only count on the test site
        const admin = await signUp();
        await getAuth().setCustomUserClaims(admin.uid, { adminRole: 'admin' });
        const idToken = await refresh(admin.refreshToken);
        const adminBatch = () =>
            createBatch({ idToken, events: [], metrics: [metric], appVersion });
        await send(adminBatch());
        assert.equal((await readSamples()).length, 1);
        await send(adminBatch(), { origin: 'https://everygram.netlify.app' });
        assert.equal((await readSamples()).length, 2);
    });

    test('rejected requests write nothing', async () => {
        const cases = [
            ['no App Check', 401, createBatch({ appCheckToken: undefined })],
            ['bad App Check', 401, createBatch({ appCheckToken: 'bad' })],
            ['bad ID token', 401, createBatch({ idToken: 'not-a-token' })],
            ['empty ID token', 401, createBatch({ idToken: '' })],
            ['bad platform', 400, createBatch({ platform: 'tv' })],
            ['bad referrer', 400, createBatch({ referrer: 'email' })],
            [
                'other origin',
                403,
                createBatch(),
                { origin: 'https://evil.com' },
            ],
            ['no origin', 403, createBatch(), { origin: null }],
            ['GPC', 204, createBatch(), { headers: { 'Sec-GPC': '1' } }],
            [
                'only unknown events',
                204,
                createBatch({ events: [{ name: 'nope', ageMs: 0 }] }),
            ],
            ['too large', 413, createBatch({ padding: 'x'.repeat(32 * 1024) })],
        ];
        for (const [name, status, batch, options] of cases) {
            assert.equal((await send(batch, options)).status, status, name);
            assert.equal(await read(batch), undefined, name);
        }
        assert.equal((await send(null, { body: '{' })).status, 400);
        assert.equal((await send(null, { method: 'GET' })).status, 405);
    });

    test('an address is limited to 60 requests a minute', async () => {
        const headers = { 'X-Forwarded-For': '203.0.113.9' };
        const statuses = [];
        for (let i = 0; i < 61; i++) {
            const response = await send(null, { headers, body: '{' });
            statuses.push(response.status);
        }
        assert.deepEqual(statuses.slice(0, 60), Array(60).fill(400));
        assert.equal(statuses[60], 429);
    });
});
