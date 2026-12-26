import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import {
    MAX_BODY_BYTES,
    createRateLimiter,
    filterEvents,
    filterMetrics,
    parseEventBatch,
    resolveEnv,
    toEventTime,
    toMemberKey,
} from '../../functions/src/analytics/parse-event-batch.ts';
import {
    ANALYTICS_EVENT_DEFINITIONS,
    ANALYTICS_PLATFORMS,
    ANALYTICS_REFERRERS,
    PERFORMANCE_LOADS,
    PERFORMANCE_METRICS,
    PERFORMANCE_PAGES,
} from '../../utils/constants/analytics-schema.ts';

const schema = {
    events: ANALYTICS_EVENT_DEFINITIONS,
    platforms: ANALYTICS_PLATFORMS,
    referrers: ANALYTICS_REFERRERS,
};
const UUID = '550e8400-e29b-41d4-a716-446655440000';
const event = (overrides) => ({
    name: 'view_gears_page',
    ageMs: 0,
    ...overrides,
});
const request = (overrides) => ({
    batchId: UUID,
    sessionId: UUID,
    sessionAgeMs: 0,
    appCheckToken: 'token',
    platform: 'desktop',
    referrer: 'direct',
    events: [event()],
    ...overrides,
});
const parse = (overrides) =>
    parseEventBatch(JSON.stringify(request(overrides)), schema);

test('a valid request is parsed', () => {
    assert.deepEqual(parse(), {
        batchId: UUID,
        sessionId: UUID,
        sessionAgeMs: 0,
        appCheckToken: 'token',
        platform: 'desktop',
        referrer: 'direct',
        events: [{ name: 'view_gears_page', ageMs: 0, params: {} }],
        metrics: [],
        appVersion: 'unknown',
    });
    assert.equal(parse({ idToken: 'id' }).idToken, 'id');
    assert.equal(parse({ idToken: null }).idToken, undefined);
});

test('a missing App Check token is left to the App Check step', () => {
    assert.equal(parse({ appCheckToken: undefined }).appCheckToken, '');
});

test('the limits are inclusive', () => {
    assert.ok(parse({ events: Array(20).fill(event()) }));
    assert.ok(parse({ events: [event({ ageMs: 3_600_000 })] }));
    assert.ok(parse({ sessionAgeMs: 86_400_000 }));
    assert.equal(MAX_BODY_BYTES, 32768);
});

test('a wrong format is rejected', () => {
    for (const overrides of [
        { batchId: 'abc' },
        { batchId: `${UUID}/x` },
        { sessionId: undefined },
        { sessionAgeMs: -1 },
        { sessionAgeMs: 86_400_001 },
        { sessionAgeMs: '0' },
        { platform: 'tablet' },
        { platform: undefined },
        { referrer: 'https://google.com' },
        { idToken: 1 },
        { events: [] },
        { events: Array(21).fill(event()) },
        { events: {} },
        { events: [null] },
        { events: [event({ name: 1 })] },
        { events: [event({ ageMs: -1 })] },
        { events: [event({ ageMs: 3_600_001 })] },
        { events: [event({ ageMs: undefined })] },
        { events: [event({ params: [] })] },
    ]) {
        assert.equal(parse(overrides), null, JSON.stringify(overrides));
    }
    for (const body of ['', 'null', '[]', '{', '"a"']) {
        assert.equal(parseEventBatch(body, schema), null, body);
    }
});

test('unknown events, params and values are dropped', () => {
    const { events } = parse({
        events: [
            event({ name: 'unknown_event' }),
            event({ name: 'constructor' }),
            event({ name: '__proto__' }),
            event({
                name: 'create_gear',
                ageMs: 5,
                params: {
                    gear_category: 'packs',
                    is_first: true, // only strings are allowed values
                    trip_id: 'abc',
                    constructor: 'x',
                },
            }),
            event({
                name: 'create_consumable',
                params: { consumable_category: 'c_aB3dE6gH9jK2mN5pQ8rS' },
            }),
        ],
    });
    assert.deepEqual(filterEvents(events, schema), [
        { name: 'create_gear', ageMs: 5, params: { gear_category: 'packs' } },
        { name: 'create_consumable', ageMs: 0 },
    ]);
});

test('the age of an event is subtracted from the time of arrival', () => {
    const receivedAt = Date.parse('2026-12-24T00:00:10Z');
    assert.equal(
        toEventTime(receivedAt, 20_000).toISOString(),
        '2026-12-23T23:59:50.000Z',
    );
});

test('the origin decides the environment', () => {
    for (const [origin, isEmulator, expected] of [
        ['https://everygram.app', false, 'production'],
        ['https://everygram.netlify.app', false, 'staging'],
        ['https://develop--everygram.netlify.app', false, 'staging'],
        ['https://deploy-preview-71--everygram.netlify.app', false, 'staging'],
        ['http://localhost:3000', true, 'production'],
        ['http://127.0.0.1:3000', true, 'production'],
        ['http://localhost:3000', false, null],
        ['http://everygram.app', false, null],
        ['https://www.everygram.app', false, null], // redirects to the apex
        ['https://everygram.app.evil.com', false, null],
        ['https://evil-everygram.netlify.app', false, null],
        ['https://evil.com/--everygram.netlify.app', false, null],
        ['http://localhost.evil.com', true, null],
        ['null', true, null],
        [undefined, true, null],
    ]) {
        assert.equal(resolveEnv(origin, isEmulator), expected, String(origin));
    }
});

test('the member key is a short HMAC of the uid', () => {
    const key = toMemberKey('alice', 'secret');
    assert.equal(
        key,
        createHmac('sha256', 'secret')
            .update('alice')
            .digest('base64url')
            .slice(0, 16),
    );
    assert.match(key, /^[\w-]{16}$/);
    assert.notEqual(key, toMemberKey('alice', 'other-secret'));
    assert.notEqual(key, toMemberKey('bob', 'secret'));
});

test('one IP gets 60 requests a minute', () => {
    const isAllowed = createRateLimiter({ maxRequests: 60, windowMs: 60_000 });
    for (let i = 0; i < 60; i++) assert.ok(isAllowed('a', i));
    assert.equal(isAllowed('a', 100), false);
    assert.ok(isAllowed('b', 100));
    assert.ok(isAllowed('a', 60_000));
    assert.equal(isAllowed('a', 60_000), false);
});

test('the rate limiter forgets everything rather than grow forever', () => {
    const isAllowed = createRateLimiter({
        maxRequests: 1,
        windowMs: 60_000,
        maxKeys: 2,
    });
    assert.ok(isAllowed('a', 0));
    assert.ok(isAllowed('b', 0));
    assert.equal(isAllowed('a', 1), false);
    assert.ok(isAllowed('c', 2));
    assert.ok(isAllowed('a', 3));
});

const metric = (overrides) => ({
    name: 'lcp',
    value: 1234,
    page: 'gears',
    load: 'cold',
    ageMs: 0,
    ...overrides,
});

test('metrics share the limit of the events and may come alone', () => {
    assert.ok(parse({ events: [], metrics: [metric()] }));
    assert.ok(parse({ metrics: Array(19).fill(metric()) }));
    assert.equal(parse({ metrics: Array(20).fill(metric()) }), null);
    assert.equal(parse({ metrics: {} }), null);
});

test('the version is a short commit hash or unknown', () => {
    assert.equal(parse({ appVersion: '8fb7666' }).appVersion, '8fb7666');
    for (const appVersion of ['8FB7666', '8fb76661', 'v1', 1, null]) {
        assert.equal(parse({ appVersion }).appVersion, 'unknown');
    }
});

test('unknown metrics and impossible values are dropped', () => {
    const filter = (metrics) =>
        filterMetrics(metrics, {
            metrics: PERFORMANCE_METRICS,
            pages: PERFORMANCE_PAGES,
            loads: PERFORMANCE_LOADS,
        });
    assert.deepEqual(filter([metric({ uid: 'secret' })]), [
        { name: 'lcp', value: 1234, page: 'gears', load: 'cold' },
    ]);
    assert.equal(filter([metric({ name: 'cls', value: 0.05 })]).length, 1);
    for (const overrides of [
        { name: 'constructor' },
        { name: 1 },
        { value: -1 },
        { value: 120_001 },
        { value: '1' },
        { value: undefined },
        { page: '/trip/abc' },
        { load: 'hot' },
    ]) {
        assert.deepEqual(filter([metric(overrides)]), []);
    }
    assert.deepEqual(filter([null, 'lcp', []]), []);
});
