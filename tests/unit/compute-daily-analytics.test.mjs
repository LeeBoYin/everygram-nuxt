import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    addDays,
    computeDay,
    computePeriod,
    countReachedSteps,
    getDayStart,
    getMonthEnd,
    toDayKey,
} from '../../functions/src/analytics/compute-daily-analytics.ts';
import { ANALYTICS_FUNNELS } from '../../utils/constants/analytics-schema.ts';

const DAY1 = '2026-12-01';
const DAY2 = '2026-12-02';

// a time of the day in Asia/Taipei
const at = (day, time = '12:00') => Date.parse(`${day}T${time}:00+08:00`);

// events are [name, time, params], a batch arrives with its last one
const batch = (sessionId, events, overrides) => {
    const list = events.map(([name, time, params]) => ({
        name,
        at: time,
        ...(params && { params }),
    }));
    const times = list.map((event) => event.at);
    return {
        env: 'production',
        sessionId,
        sessionStartedAt: Math.min(...times),
        receivedAt: Math.max(...times),
        platform: 'desktop',
        referrer: 'direct',
        events: list,
        ...overrides,
    };
};

const compute = (day, batches) => computeDay(day, batches, ANALYTICS_FUNNELS);

test('days and months are the ones of Asia/Taipei', () => {
    assert.equal(toDayKey(Date.parse('2026-11-30T15:59:59Z')), '2026-11-30');
    assert.equal(toDayKey(Date.parse('2026-11-30T16:00:00Z')), '2026-12-01');
    assert.equal(getDayStart(DAY1), Date.parse('2026-11-30T16:00:00Z'));
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
    assert.equal(getMonthEnd('2026-12-05'), '2026-12-31');
    assert.equal(getMonthEnd('2028-02-05'), '2028-02-29');
});

test('a member on two days is one member who repeated', () => {
    const days = [DAY1, DAY2].map((day) =>
        compute(day, [
            batch(`s-${day}`, [['create_trip', at(day)]], { memberKey: 'm1' }),
        ]),
    );
    const period = computePeriod(days);
    assert.deepEqual(period.events.create_trip, {
        count: 2,
        members: 1,
        guestSessions: 0,
        repeatMembers: 1,
    });
    assert.deepEqual(period.active, {
        members: 1,
        repeatMembers: 1,
        guestSessions: 0,
    });
    assert.equal(period.days, 2);
});

test('using it twice on one day is not repeating', () => {
    const period = computePeriod([
        compute(DAY1, [
            batch('a', [['create_trip', at(DAY1, '09:00')]], {
                memberKey: 'm1',
            }),
            batch('b', [['create_trip', at(DAY1, '10:00')]], {
                memberKey: 'm1',
            }),
        ]),
    ]);
    assert.equal(period.events.create_trip.count, 2);
    assert.equal(period.events.create_trip.members, 1);
    assert.equal(period.events.create_trip.repeatMembers, 0);
});

test('active members are a union, not the sum of the events', () => {
    const { stats } = compute(DAY1, [
        batch(
            's1',
            [
                ['view_gears_page', at(DAY1)],
                ['view_trips_page', at(DAY1)],
            ],
            { memberKey: 'm1' },
        ),
        batch('s2', [['view_trips_page', at(DAY1)]], { memberKey: 'm2' }),
    ]);
    assert.equal(stats.active.members, 2);
    assert.equal(stats.events.view_gears_page.members, 1);
    assert.equal(stats.events.view_trips_page.members, 2);
});

test('a guest session which signs in later only counts as the member', () => {
    const { stats, members } = compute(DAY1, [
        batch('s1', [['view_landing_page', at(DAY1, '10:00')]]),
        batch('s1', [['view_trips_page', at(DAY1, '10:05')]], {
            memberKey: 'm1',
        }),
    ]);
    assert.deepEqual(stats.active, { members: 1, guestSessions: 0 });
    assert.equal(stats.events.view_landing_page.members, 1);
    assert.equal(stats.events.view_landing_page.guestSessions, 0);
    assert.deepEqual(members.events.view_landing_page, ['m1']);
    assert.deepEqual(stats.sessionPlatforms, { desktop: 1 });
});

test('an admin session is left out, also what it did before signing in', () => {
    const { stats } = compute(DAY1, [
        batch('s1', [['view_landing_page', at(DAY1, '10:00')]]),
        batch('s1', [['click_sign_in_button', at(DAY1, '10:01')]], {
            isExcluded: true,
            events: [],
        }),
    ]);
    assert.deepEqual(stats.events, {});
    assert.deepEqual(stats.sessionPlatforms, {});
    assert.deepEqual(stats.active, { members: 0, guestSessions: 0 });
    assert.deepEqual(stats.funnels.acquisition, [0, 0, 0]);
});

test('the staging site is not counted', () => {
    const { stats, members } = compute(DAY1, [
        batch('s1', [['view_landing_page', at(DAY1)]], {
            env: 'staging',
            memberKey: 'm1',
        }),
    ]);
    assert.deepEqual(stats.events, {});
    assert.deepEqual(members, { active: [], events: {} });
});

test('counts, params and platforms of the events', () => {
    const { stats } = compute(DAY1, [
        batch('guest', [
            [
                'click_cta_button',
                at(DAY1),
                { page_name: 'home', container_name: 'hero' },
            ],
            ['click_cta_button', at(DAY1), { page_name: 'home' }],
        ]),
        batch(
            'member',
            [['click_cta_button', at(DAY1), { page_name: 'trip-share' }]],
            { memberKey: 'm1', platform: 'mobile' },
        ),
    ]);
    assert.deepEqual(stats.events.click_cta_button, {
        count: 3,
        members: 1,
        guestSessions: 1,
    });
    assert.deepEqual(stats.params.click_cta_button, {
        page_name: { home: 2, 'trip-share': 1 },
        container_name: { hero: 1 },
    });
    assert.deepEqual(stats.eventPlatforms.click_cta_button, {
        desktop: 2,
        mobile: 1,
    });
    assert.deepEqual(stats.sessionPlatforms, { desktop: 1, mobile: 1 });
});

const visit = (sessionId, names, overrides) =>
    batch(
        sessionId,
        names.map((name, i) => [name, at(DAY1) + i * 1000]),
        overrides,
    );

test('platform and referrer come from the earliest batch of the session', () => {
    const { stats } = compute(DAY1, [
        // given out of order
        batch('s1', [['click_sign_in_button', at(DAY1, '10:05')]], {
            platform: 'mobile',
            referrer: 'internal',
        }),
        batch('s1', [['view_landing_page', at(DAY1, '10:00')]], {
            referrer: 'search',
        }),
    ]);
    assert.deepEqual(stats.sessionPlatforms, { desktop: 1 });
    assert.deepEqual(stats.referrers, {
        search: { sessions: 1, signUps: 0 },
    });
});

test('referrers add up to the ends of the acquisition funnel', () => {
    const { stats } = compute(DAY1, [
        visit('a', ['view_landing_page', 'click_sign_in_button', 'sign_up'], {
            memberKey: 'm1',
            referrer: 'search',
        }),
        visit('b', ['view_trip_share_page', 'click_sign_in_button'], {
            referrer: 'social',
        }),
        visit('c', ['view_public_trips_page'], { referrer: 'social' }),
        // never reached the first step, so it has no referrer
        visit('d', ['view_trips_page'], { referrer: 'other' }),
    ]);
    assert.deepEqual(stats.funnels.acquisition, [3, 2, 1]);
    assert.deepEqual(stats.referrers, {
        search: { sessions: 1, signUps: 1 },
        social: { sessions: 2, signUps: 0 },
    });
});

test('signed in members are not acquisition, unless they just signed up', () => {
    const { stats } = compute(DAY1, [
        visit('old', ['view_landing_page', 'click_sign_in_button', 'sign_in'], {
            memberKey: 'm1',
        }),
        visit('open', ['view_landing_page'], { memberKey: 'm2' }),
    ]);
    assert.deepEqual(stats.funnels.acquisition, [0, 0, 0]);
    assert.deepEqual(stats.referrers, {});
});

test('funnel steps count in order, once per session', () => {
    const { stats } = compute(DAY1, [
        // wrong order
        visit('a', ['add_gear_to_trip', 'create_trip'], { memberKey: 'm1' }),
        // twice, with other events in between
        visit(
            'b',
            [
                'create_trip',
                'view_trip_page',
                'add_gear_to_trip',
                'create_trip',
                'add_gear_to_trip',
            ],
            { memberKey: 'm2' },
        ),
    ]);
    assert.deepEqual(stats.funnels.trip_gear, [2, 1]);
});

test('a funnel step can require params', () => {
    const steps = ANALYTICS_FUNNELS.first_gear.steps;
    const events = (isFirst) => [
        { name: 'open_create_gear', at: 1, params: { is_first: 'true' } },
        { name: 'create_gear', at: 2, params: { is_first: isFirst } },
    ];
    assert.equal(countReachedSteps(events('true'), steps), 2);
    assert.equal(countReachedSteps(events('false'), steps), 1);
});

test('a session over midnight: events by their day, funnels by its start', () => {
    const batches = [
        batch('s1', [['create_trip', at(DAY1, '23:59')]]),
        batch('s1', [['add_gear_to_trip', at(DAY2, '00:01')]], {
            sessionStartedAt: at(DAY1, '23:59'),
        }),
    ];
    const first = compute(DAY1, batches).stats;
    const second = compute(DAY2, batches).stats;

    assert.deepEqual(Object.keys(first.events), ['create_trip']);
    assert.deepEqual(Object.keys(second.events), ['add_gear_to_trip']);
    // the guest session is counted on both days, an accepted error
    assert.equal(first.active.guestSessions, 1);
    assert.equal(second.active.guestSessions, 1);
    assert.deepEqual(first.funnels.trip_gear, [1, 1]);
    assert.deepEqual(second.funnels.trip_gear, [0, 0]);
    assert.deepEqual(first.sessionPlatforms, { desktop: 1 });
    assert.deepEqual(second.sessionPlatforms, {});
});

test('the parts of a period are the sums of its days', () => {
    const days = [DAY1, DAY2].map((day) =>
        compute(day, [
            batch(
                `s-${day}`,
                [
                    ['view_landing_page', at(day, '09:00')],
                    [
                        'click_sign_in_button',
                        at(day, '09:01'),
                        { sign_in_method: 'google' },
                    ],
                ],
                { referrer: 'search', platform: 'mobile' },
            ),
        ]),
    );
    const period = computePeriod(days);
    assert.deepEqual(period.params, {
        click_sign_in_button: { sign_in_method: { google: 2 } },
    });
    assert.deepEqual(period.eventPlatforms.view_landing_page, { mobile: 2 });
    assert.deepEqual(period.sessionPlatforms, { mobile: 2 });
    assert.deepEqual(period.referrers, {
        search: { sessions: 2, signUps: 0 },
    });
    assert.deepEqual(period.funnels.acquisition, [2, 2, 0]);
    assert.deepEqual(period.funnels.packing, [0, 0, 0]);
    assert.equal(period.active.guestSessions, 2);
    assert.equal(period.events.view_landing_page.guestSessions, 2);
    // the days are not changed by adding them up
    assert.deepEqual(days[0].stats.funnels.acquisition, [1, 1, 0]);
});

test('sessions without a version show how long an old app is in use', () => {
    const view = (day, id, overrides) =>
        batch(id, [['view_gears_page', at(day)]], overrides);
    const isNew = { appVersion: 'abcdef0' };
    const first = compute(DAY1, [
        view(DAY1, 'old'),
        // updated in between
        view(DAY1, 'updated'),
        view(DAY1, 'updated', isNew),
        view(DAY1, 'new', isNew),
        // an admin doesn't count
        view(DAY1, 'admin', { isExcluded: true }),
    ]);
    const second = compute(DAY2, [view(DAY2, 'new', isNew)]);
    assert.equal(first.stats.withoutVersion, 2);
    assert.equal(second.stats.withoutVersion, 0);
    assert.deepEqual(computePeriod([first, second]).withoutVersion, {
        sessions: 2,
        lastDate: DAY1,
    });
    assert.deepEqual(computePeriod([second]).withoutVersion, { sessions: 0 });

    // days from before it was counted
    delete first.stats.withoutVersion;
    assert.ok(!('withoutVersion' in computePeriod([first])));
    assert.deepEqual(computePeriod([first, second]).withoutVersion, {
        sessions: 0,
    });
});
