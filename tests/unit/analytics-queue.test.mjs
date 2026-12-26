import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    BATCH_MAX_EVENTS,
    EVENT_MAX_AGE_MS,
    QUEUE_MAX_EVENTS,
    SESSION_IDLE_MS,
    SESSION_MAX_MS,
    createEventQueue,
    sendBatch,
    toRequestBody,
    touchSession,
} from '../../utils/analytics-queue.ts';

const MINUTE = 60 * 1000;

const createIds = () => {
    let id = 0;
    return () => `id-${++id}`;
};
const createSession = () => ({
    id: createIds(),
    platform: () => 'desktop',
    referrer: () => 'search',
});
const session = (id, startedAt = 0) => ({
    id,
    startedAt,
    lastActivityAt: startedAt,
    platform: 'desktop',
    referrer: 'direct',
});
const event = (name, at, eventSession = session('s1')) => ({
    name,
    at,
    session: eventSession,
});

test('the session is kept while in use', () => {
    const create = createSession();
    const first = touchSession(null, 0, create);
    assert.equal(first.referrer, 'search');
    const later = touchSession(first, SESSION_IDLE_MS - 1, create);
    assert.equal(later.id, first.id);
    assert.equal(later.startedAt, 0);
    assert.equal(later.lastActivityAt, SESSION_IDLE_MS - 1);
});

test('30 idle minutes start a new session, coming from the app itself', () => {
    const create = createSession();
    const first = touchSession(null, 0, create);
    const next = touchSession(first, SESSION_IDLE_MS, create);
    assert.notEqual(next.id, first.id);
    assert.equal(next.startedAt, SESSION_IDLE_MS);
    assert.equal(next.referrer, 'internal');
});

test('a session ends after 24 hours, even in use', () => {
    const create = createSession();
    let current = touchSession(null, 0, create);
    const { id } = current;
    for (let time = 0; time < SESSION_MAX_MS; time += 20 * MINUTE) {
        current = touchSession(current, time, create);
        assert.equal(current.id, id);
    }
    assert.notEqual(touchSession(current, SESSION_MAX_MS, create).id, id);
});

test('a batch holds up to 20 events of one session', () => {
    const queue = createEventQueue(createIds());
    for (let i = 0; i < BATCH_MAX_EVENTS + 1; i++) queue.add(event('a', 0));
    queue.add(event('b', 0, session('s2')));
    const batches = queue.takeBatches(0);
    assert.deepEqual(
        batches.map(({ session: { id }, events }) => [id, events.length]),
        [
            ['s1', BATCH_MAX_EVENTS],
            ['s1', 1],
            ['s2', 1],
        ],
    );
    assert.equal(new Set(batches.map(({ batchId }) => batchId)).size, 3);
    assert.equal(queue.size, 0);
});

test('the queue drops the oldest events over 100', () => {
    const queue = createEventQueue(createIds());
    for (let i = 0; i < QUEUE_MAX_EVENTS + 5; i++) queue.add(event(`${i}`, 0));
    assert.equal(queue.size, QUEUE_MAX_EVENTS);
    assert.equal(queue.takeBatches(0)[0].events[0].name, '5');
});

test('events older than an hour are dropped', () => {
    const queue = createEventQueue(createIds());
    queue.add(event('old', 0));
    queue.add(event('new', MINUTE));
    const [batch] = queue.takeBatches(EVENT_MAX_AGE_MS + 1);
    assert.deepEqual(
        batch.events.map(({ name }) => name),
        ['new'],
    );
    assert.equal(
        toRequestBody(batch, 3 * EVENT_MAX_AGE_MS, { appCheckToken: 't' }),
        null,
    );
});

test('the request sends ages, within what the server accepts', () => {
    const batch = {
        batchId: 'b1',
        session: session('s1', 0),
        events: [
            {
                name: 'a',
                at: SESSION_MAX_MS,
                params: { source: 'gears' },
                session: session('s1'),
            },
        ],
    };
    assert.deepEqual(
        toRequestBody(batch, SESSION_MAX_MS + MINUTE, {
            appCheckToken: 't',
            idToken: 'u',
        }),
        {
            batchId: 'b1',
            sessionId: 's1',
            sessionAgeMs: SESSION_MAX_MS,
            appCheckToken: 't',
            idToken: 'u',
            platform: 'desktop',
            referrer: 'direct',
            events: [{ name: 'a', ageMs: MINUTE, params: { source: 'gears' } }],
            appVersion: 'unknown',
        },
    );
});

const send = async (statuses) => {
    const bodies = [];
    const waits = [];
    let refreshed = 0;
    await sendBatch(
        {
            batchId: 'b1',
            session: session('s1'),
            events: [event('a', 0)],
        },
        {
            tokens: { appCheckToken: 'first' },
            refreshTokens: async () => {
                refreshed++;
                return { appCheckToken: 'second' };
            },
            post: async (body) => {
                bodies.push(JSON.parse(body));
                const status = statuses[bodies.length - 1];
                if (status === 'offline') throw new Error('offline');
                return status;
            },
            wait: async (ms) => waits.push(ms),
            now: () => 0,
        },
    );
    return { bodies, waits, refreshed };
};

test('a failed batch is sent once more with the same id', async () => {
    for (const status of ['offline', 429, 500, 503]) {
        const { bodies, waits, refreshed } = await send([status, status, 204]);
        assert.deepEqual(
            bodies.map(({ batchId }) => batchId),
            ['b1', 'b1'],
            `${status}`,
        );
        assert.equal(waits.length, 1);
        assert.equal(refreshed, 0);
    }
});

test('an expired token is refreshed once', async () => {
    const { bodies, waits, refreshed } = await send([401, 401, 204]);
    assert.deepEqual(
        bodies.map(({ appCheckToken }) => appCheckToken),
        ['first', 'second'],
    );
    assert.equal(waits.length, 0);
    assert.equal(refreshed, 1);
});

test('success and other errors are not sent again', async () => {
    for (const status of [204, 400, 403, 413]) {
        const { bodies } = await send([status, 204]);
        assert.equal(bodies.length, 1, `${status}`);
    }
});
