import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    computeDailyPerformance,
    thinOut,
} from '../../functions/src/analytics/compute-daily-performance.ts';
import {
    filterPerformanceDays,
    formatAdminMetric,
    summarizeMetric,
    toAdminRating,
    toMetricRows,
    toP75,
    toPageRows,
    toTrend,
    toVersionRows,
} from '../../utils/admin-performance.ts';
import { toRequestBody } from '../../utils/analytics-queue.ts';
import { toPerformancePage } from '../../utils/performance-page.ts';

const sample = (overrides) => ({
    name: 'lcp',
    value: 1000,
    page: 'gears',
    load: 'cold',
    ...overrides,
});
const row = (overrides) => ({
    ...sample(),
    platform: 'mobile',
    version: 'aaaaaaa',
    ...overrides,
});

test('a day is split by environment', () => {
    const result = computeDailyPerformance([
        {
            env: 'staging',
            platform: 'pwa',
            appVersion: 'abcdef0',
            samples: [sample(), sample({ value: 2 })],
        },
        {
            env: 'production',
            platform: 'desktop',
            appVersion: 'unknown',
            samples: [sample()],
        },
    ]);
    assert.deepEqual(
        result.map(({ env, total }) => [env, total]),
        [
            ['staging', 2],
            ['production', 1],
        ],
    );
    assert.deepEqual(result[0].rows[1], {
        ...sample({ value: 2 }),
        platform: 'pwa',
        version: 'abcdef0',
    });
    assert.deepEqual(computeDailyPerformance([]), []);
});

test('too many samples are thinned out evenly', () => {
    assert.deepEqual(thinOut([1, 2, 3], 3), [1, 2, 3]);
    assert.deepEqual(thinOut([0, 1, 2, 3, 4, 5, 6, 7], 4), [0, 2, 4, 6]);
});

test('p75 and ratings', () => {
    assert.equal(toP75([]), null);
    assert.equal(toP75([5]), 5);
    assert.equal(toP75([4, 1, 3, 2]), 3);
    assert.equal(toAdminRating('lcp', 2500), 'good');
    assert.equal(toAdminRating('lcp', 4000), 'medium');
    assert.equal(toAdminRating('lcp', 4001), 'poor');
    const summary = summarizeMetric('inp', [100, 200, 300, 600]);
    assert.equal(summary.goodRatio, 0.5);
    assert.equal(summary.rating, 'medium');
    assert.equal(summary.isSmallSample, true);
    assert.equal(summarizeMetric('inp', []).rating, null);
});

test('values are shown with their unit', () => {
    assert.equal(formatAdminMetric('lcp', 2340), '2.3 秒');
    assert.equal(formatAdminMetric('inp', 180), '180 毫秒');
    assert.equal(formatAdminMetric('cls', 0.051), '0.05');
    assert.equal(formatAdminMetric('cls', null), '—');
});

test('the tables and the trend of the admin page', () => {
    const days = [
        { date: '2026-12-01', rows: [row(), row({ page: 'home', value: 1 })] },
        {
            date: '2026-12-03',
            rows: [
                row({ version: 'bbbbbbb', value: 500, load: 'warm' }),
                row({ version: 'aaaaaaa', value: 3000, platform: 'pwa' }),
            ],
        },
    ];
    assert.equal(toMetricRows(days)[0].summary.count, 4);
    assert.deepEqual(
        toPageRows(days, 'lcp').map(({ key }) => key),
        ['home', 'gears'],
    );
    assert.deepEqual(
        toVersionRows(days, 'lcp').map(({ key, firstSeen }) => [
            key,
            firstSeen,
        ]),
        [
            ['bbbbbbb', '2026-12-03'],
            ['aaaaaaa', '2026-12-01'],
        ],
    );
    const dates = ['2026-12-01', '2026-12-02', '2026-12-03'];
    assert.deepEqual(toTrend(days, dates, 'lcp'), [1000, null, 3000]);
    const filtered = filterPerformanceDays(days, {
        platform: 'mobile',
        load: 'warm',
    });
    assert.deepEqual(
        filtered.map(({ rows }) => rows.length),
        [0, 1],
    );
});

test('page names never have an id', () => {
    assert.equal(toPerformancePage('trip-id'), 'trip');
    assert.equal(toPerformancePage('trip-id-packing'), 'packing');
    assert.equal(toPerformancePage(undefined), 'other');
    assert.equal(toPerformancePage('constructor-x'), 'other');
});

test('metrics are sent next to the events, not as events', () => {
    const session = {
        id: 's',
        startedAt: 0,
        lastActivityAt: 0,
        platform: 'pwa',
        referrer: 'direct',
    };
    const event = { name: 'sign_in', at: 900, session };
    const metric = { name: 'lcp', at: 800, session, metric: sample() };
    const send = (events) =>
        toRequestBody(
            { batchId: 'b', session, events },
            1000,
            { appCheckToken: 't' },
            'abcdef0',
        );
    const body = send([event, metric]);
    assert.deepEqual(body.events, [{ name: 'sign_in', ageMs: 100 }]);
    assert.deepEqual(body.metrics, [{ ...sample(), ageMs: 200 }]);
    assert.equal(body.appVersion, 'abcdef0');
    assert.ok(!('metrics' in send([event])));
    // also for the usage statistics
    assert.equal(send([event]).appVersion, 'abcdef0');
});
