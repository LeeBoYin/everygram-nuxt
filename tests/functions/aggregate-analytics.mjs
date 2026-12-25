// The daily statistics against the Firestore emulator.
// Usage: npm run test:functions (starts the emulators)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';

const require = createRequire(
    new URL('../../functions/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { Timestamp, getFirestore } = require('firebase-admin/firestore');

// refuse to run against a real project
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore emulator not set');

initializeApp({ projectId: 'demo-everygram' });
const db = getFirestore();

// calls the built function in this process: the emulator has no scheduler
const run = (now) =>
    require('./lib/analytics/aggregate-analytics.js').runAggregation(
        new Date(now),
    );

const toTimestamp = (time) => Timestamp.fromDate(new Date(time));

const seed = (id, sessionId, receivedAt, names, overrides) =>
    db.doc(`analyticsBatches/${id}`).set({
        env: 'production',
        sessionId,
        sessionStartedAt: toTimestamp(receivedAt),
        platform: 'desktop',
        referrer: 'direct',
        events: names.map((name) => ({ name, at: toTimestamp(receivedAt) })),
        receivedAt: toTimestamp(receivedAt),
        ...overrides,
    });

const read = async (path) => (await db.doc(path).get()).data();
const readDay = (day) => read(`analyticsDaily/${day}`);
const listIds = async (name) =>
    (await db.collection(name).get()).docs.map((doc) => doc.id);
const withoutTime = ({ computedAt: _, ...data }) => data;

// 03:00 in Taipei of the morning after 2026-11-30
const RUN_NOV_30 = '2026-12-01T03:00:00+08:00';
const NOV_DAYS = ['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30'];

describe('aggregateAnalytics', { timeout: 120_000 }, () => {
    before(async () => {
        for (const name of [
            'analyticsBatches',
            'analyticsDaily',
            'analyticsDailyMembers',
            'analyticsMonthly',
        ]) {
            await db.recursiveDelete(db.collection(name));
        }
        const member = { memberKey: 'm1' };
        // the test site before the release: no statistics start with it
        await seed('z', 's0', '2026-11-25T10:00:00+08:00', ['create_trip'], {
            env: 'staging',
        });
        // the first production data, on the 27th
        await seed('a', 's1', '2026-11-27T10:00:00+08:00', ['create_trip'], {
            ...member,
        });
        await seed('b', 's2', '2026-11-28T10:00:00+08:00', ['create_trip'], {
            ...member,
            appVersion: 'abcdef0',
        });
        // arrives after midnight, the event is still of the 30th
        await seed('c', 's3', '2026-12-01T00:05:00+08:00', [], {
            sessionStartedAt: toTimestamp('2026-11-30T23:59:00+08:00'),
            events: [
                {
                    name: 'view_gears_page',
                    at: toTimestamp('2026-11-30T23:59:00+08:00'),
                },
            ],
        });
        // after 03:00 of the next day, not read for the 30th
        await seed('d', 's3', '2026-12-01T03:30:00+08:00', ['sign_out']);
    });

    test('saves nothing before the first production data', async () => {
        await run('2026-11-27T03:00:00+08:00');
        for (const name of ['analyticsDaily', 'analyticsDailyMembers']) {
            assert.deepEqual(await listIds(name), []);
        }
    });

    test('computes the missed days since the first production data', async () => {
        await run(RUN_NOV_30);
        assert.deepEqual(await listIds('analyticsDaily'), NOV_DAYS);
        assert.deepEqual(await listIds('analyticsDailyMembers'), NOV_DAYS);

        const day = await readDay('2026-11-30');
        assert.equal(day.date, '2026-11-30');
        assert.deepEqual(day.events, {
            view_gears_page: { count: 1, members: 0, guestSessions: 1 },
        });
        for (const window of ['7', '30', '90']) {
            const period = day.windows[window];
            assert.equal(period.days, 4);
            assert.deepEqual(period.events.create_trip, {
                count: 2,
                members: 1,
                guestSessions: 0,
                repeatMembers: 1,
            });
            assert.deepEqual(period.funnels.trip_gear, [2, 0]);
            assert.deepEqual(period.sessionPlatforms, { desktop: 3 });
            assert.deepEqual(period.withoutVersion, {
                sessions: 2,
                lastDate: '2026-11-30',
            });
        }

        const members = await read('analyticsDailyMembers/2026-11-27');
        assert.deepEqual(JSON.parse(members.membersJson), {
            active: ['m1'],
            events: { create_trip: ['m1'] },
        });
        // 91 days after the end of the day
        assert.equal(
            members.expireAt.toMillis(),
            Date.parse('2027-02-27T00:00:00+08:00'),
        );
    });

    test('saves the month on its last day', async () => {
        assert.deepEqual(await listIds('analyticsMonthly'), ['2026-11']);
        const month = await read('analyticsMonthly/2026-11');
        assert.equal(month.month, '2026-11');
        assert.equal(month.days, 4);
        assert.equal(month.events.create_trip.count, 2);
        assert.equal(month.active.members, 1);
    });

    test('gives the same result when run again', async () => {
        const day = await readDay('2026-11-30');
        const month = await read('analyticsMonthly/2026-11');
        await run(RUN_NOV_30);
        assert.deepEqual(
            withoutTime(await readDay('2026-11-30')),
            withoutTime(day),
        );
        assert.deepEqual(
            withoutTime(await read('analyticsMonthly/2026-11')),
            withoutTime(month),
        );
    });

    test('fills a missing day, also in the month', async () => {
        const day = await readDay('2026-11-28');
        const month = await read('analyticsMonthly/2026-11');
        await db.doc('analyticsDaily/2026-11-28').delete();
        await db.doc('analyticsMonthly/2026-11').delete();
        await run(RUN_NOV_30);
        assert.deepEqual(
            withoutTime(await readDay('2026-11-28')),
            withoutTime(day),
        );
        assert.deepEqual(
            withoutTime(await read('analyticsMonthly/2026-11')),
            withoutTime(month),
        );
    });

    test('the next day adds up the days before it', async () => {
        await run('2026-12-02T03:00:00+08:00');
        const day = await readDay('2026-12-01');
        assert.equal(day.windows['7'].days, 5);
        assert.equal(day.windows['7'].events.create_trip.count, 2);
        assert.equal(day.windows['7'].events.sign_out.count, 1);
        // the month isn't over
        assert.deepEqual(await listIds('analyticsMonthly'), ['2026-11']);
    });

    test('a window leaves out older days', async () => {
        await run('2026-12-05T03:00:00+08:00');
        // 28th to 4th is 7 days, the 27th is outside
        const day = await readDay('2026-12-04');
        assert.equal(day.windows['7'].days, 7);
        assert.equal(day.windows['7'].events.create_trip.count, 1);
        assert.equal(day.windows['30'].events.create_trip.count, 2);
    });
});
