import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    buildAdminEventDetail,
    buildAdminEventRows,
    buildAdminEventTrend,
    buildAdminFunnels,
    buildAdminReferrers,
    buildAdminSummary,
    formatAdminEventChange,
    shiftAdminDay,
    sortAdminEventRows,
    toAdminChange,
    toAdminDays,
} from '../../utils/admin-events.ts';

const period = (overrides = {}) => ({
    days: 30,
    active: { members: 20, repeatMembers: 5, guestSessions: 40 },
    events: {},
    params: {},
    eventPlatforms: {},
    sessionPlatforms: {},
    referrers: {},
    funnels: {},
    ...overrides,
});
const count = (value, members = 0, repeatMembers = 0, guestSessions = 0) => ({
    count: value,
    members,
    repeatMembers,
    guestSessions,
});
const rowOf = (rows, name) => rows.find((row) => row.name === name);

test('days cross months and years', () => {
    assert.equal(shiftAdminDay('2026-03-01', -1), '2026-02-28');
    assert.deepEqual(toAdminDays('2027-01-01', 3), [
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
    ]);
});

test('the change is only shown against a complete previous period', () => {
    assert.equal(toAdminChange(15, 10, 30, 30), 0.5);
    assert.equal(toAdminChange(3, 0, 30, 30), 'new');
    assert.equal(toAdminChange(0, 0, 30, 30), null);
    assert.equal(toAdminChange(15, 10, 29, 30), null);
    assert.equal(formatAdminEventChange(0.5), '+50.0%');
    assert.equal(formatAdminEventChange(-0.25), '-25.0%');
    assert.equal(formatAdminEventChange('new'), '新');
    assert.equal(formatAdminEventChange(null), '—');
});

test('the summary compares active users and shares the platforms', () => {
    const summary = buildAdminSummary(
        period({ sessionPlatforms: { desktop: 3, mobile: 1 } }),
        period({
            active: { members: 10, repeatMembers: 0, guestSessions: 0 },
        }),
        30,
    );
    assert.equal(summary.membersChange, 1);
    assert.equal(summary.guestSessionsChange, 'new');
    assert.deepEqual(
        summary.platforms.map(({ platform, ratio }) => [platform, ratio]),
        [
            ['desktop', 0.75],
            ['mobile', 0.25],
            ['pwa', 0],
        ],
    );
    const first = buildAdminSummary(period(), undefined, 30);
    assert.equal(first.membersChange, null);
    assert.equal(first.platforms[0].ratio, null);
});

test('every event is listed, with rates only where they mean something', () => {
    const rows = buildAdminEventRows(
        period({
            events: {
                create_gear: count(12, 8, 2),
                sign_up: count(5, 5),
                view_landing_page: count(30, 3, 1, 25),
                edit_gear: count(40, 16, 4),
            },
        }),
        period({ events: { create_gear: count(6, 4) } }),
        30,
    );
    assert.equal(rows.length, 45);

    const created = rowOf(rows, 'create_gear');
    assert.equal(created.memberRate, 0.4);
    assert.equal(created.repeatRate, 0.25);
    assert.equal(created.isSmallRepeatSample, true);
    assert.equal(created.change, 1);
    assert.equal(rowOf(rows, 'edit_gear').change, 'new');
    assert.equal(rowOf(rows, 'edit_gear').isSmallRepeatSample, false);
    // one time only
    assert.equal(rowOf(rows, 'sign_up').memberRate, 0.25);
    assert.equal(rowOf(rows, 'sign_up').repeatRate, null);
    // for guests
    assert.equal(rowOf(rows, 'view_landing_page').memberRate, null);
    assert.equal(rowOf(rows, 'view_landing_page').repeatRate, null);
    // never happened
    assert.equal(rowOf(rows, 'delete_gear').count, 0);
    assert.equal(rowOf(rows, 'delete_gear').memberRate, 0);
    assert.equal(rowOf(rows, 'delete_gear').repeatRate, null);

    assert.deepEqual(
        sortAdminEventRows(rows, 'memberRate')
            .slice(0, 3)
            .map(({ name }) => name),
        ['edit_gear', 'create_gear', 'sign_up'],
    );
    assert.equal(
        sortAdminEventRows(rows, 'count')[1].name,
        'view_landing_page',
    );
    assert.equal(sortAdminEventRows(rows, 'repeatRate')[0].repeatRate, 0.25);
    assert.equal(
        sortAdminEventRows(rows, 'memberRate').at(-1).memberRate,
        null,
    );
});

test('one event shows the values of its params and its platforms', () => {
    const detail = buildAdminEventDetail(
        period({
            params: { create_gear: { gear_category: { packs: 1, custom: 3 } } },
            eventPlatforms: { create_gear: { mobile: 4 } },
        }),
        'create_gear',
    );
    assert.deepEqual(
        detail.params[0].items.map(({ label, ratio }) => [label, ratio]),
        [
            ['自訂分類', 0.75],
            ['包包', 0.25],
        ],
    );
    assert.deepEqual(
        detail.platforms.map(({ count }) => count),
        [0, 4, 0],
    );
});

test('a trend has a gap without statistics and zero without the event', () => {
    const values = buildAdminEventTrend(
        ['2026-01-01', '2026-01-02', '2026-01-03'],
        {
            '2026-01-01': { events: { create_gear: count(2, 1) } },
            '2026-01-03': { events: {} },
        },
        'create_gear',
        'count',
    );
    assert.deepEqual(values, [2, null, 0]);
});

test('funnels show the conversion of each step', () => {
    const funnels = buildAdminFunnels(
        period({ funnels: { first_gear: [40, 10], packing: [8, 4, 2] } }),
    );
    const firstGear = funnels.find(({ key }) => key === 'first_gear');
    assert.deepEqual(
        firstGear.steps.map(({ label, sessions, rate }) => [
            label,
            sessions,
            rate,
        ]),
        [
            ['打開新增裝備（第一件）', 40, null],
            ['新增裝備（第一件）', 10, 0.25],
        ],
    );
    assert.equal(firstGear.isSmallSample, false);
    const packing = funnels.find(({ key }) => key === 'packing');
    assert.equal(packing.isSmallSample, true);
    assert.equal(packing.overallRate, 0.25);
    assert.ok(packing.note);
    const activation = funnels.find(({ key }) => key === 'activation');
    assert.equal(activation.overallRate, null);
});

test('referrers leave out the internal one', () => {
    const rows = buildAdminReferrers(
        period({
            referrers: {
                search: { sessions: 8, signUps: 2 },
                internal: { sessions: 5, signUps: 0 },
            },
        }),
    );
    assert.deepEqual(
        rows.map(({ referrer }) => referrer),
        ['search', 'social', 'other', 'direct'],
    );
    assert.equal(rows[0].signUpRate, 0.25);
    assert.equal(rows[1].signUpRate, null);
});
