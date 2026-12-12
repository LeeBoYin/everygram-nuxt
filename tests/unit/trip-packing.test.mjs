import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    formatLocalDateString,
    getPackingCardDisplayMode,
    getTripPackingSummary,
    isItemPacked,
    isTripPast,
} from '../../utils/trip-packing.ts';

const makeGear = (id, overrides = {}) => ({
    id,
    name: `Gear ${id}`,
    role: { alice: 'owner' },
    weight: 100,
    category: 'others',
    ...overrides,
});

const sampleGearMap = {
    g1: makeGear('g1'),
    g2: makeGear('g2'),
    w1: makeGear('w1', { category: 'clothing' }),
};

const makeTrip = (overrides = {}) => ({
    gears: {
        g1: { id: 'g1', quantity: 1 },
        g2: { id: 'g2', quantity: 2 },
        'g-deleted': { id: 'g-deleted', quantity: 1 },
    },
    wornGears: {
        w1: { id: 'w1', quantity: 1 },
    },
    consumables: {
        c1: { id: 'c1', name: 'Water', weight: 500, category: 'drinks' },
        c2: { id: 'c2', name: 'Snack', weight: 100, category: 'food' },
    },
    ...overrides,
});

test('formatLocalDateString formats local YYYY-MM-DD', () => {
    assert.equal(formatLocalDateString(new Date(2026, 0, 5)), '2026-01-05');
    assert.equal(formatLocalDateString(new Date(2026, 11, 12)), '2026-12-12');
});

test('isTripPast handles single-day, multi-day, ongoing, and dateless trips', () => {
    const today = new Date(2026, 11, 12); // 2026-12-12

    // dateless
    assert.equal(isTripPast({}, today), false);
    assert.equal(isTripPast({ dateMode: 'single' }, today), false);

    // single-day: past only starting the next day
    assert.equal(
        isTripPast({ dateMode: 'single', startDate: '2026-12-11' }, today),
        true,
    );
    assert.equal(
        isTripPast({ dateMode: 'single', startDate: '2026-12-12' }, today),
        false,
    );
    assert.equal(
        isTripPast({ dateMode: 'single', startDate: '2026-12-13' }, today),
        false,
    );

    // multi-day: ongoing trip is NOT past; day after endDate IS past
    assert.equal(
        isTripPast(
            {
                dateMode: 'multi',
                startDate: '2026-12-10',
                endDate: '2026-12-11',
            },
            today,
        ),
        true,
    );
    assert.equal(
        isTripPast(
            {
                dateMode: 'multi',
                startDate: '2026-12-10',
                endDate: '2026-12-12',
            },
            today,
        ),
        false,
    );
    assert.equal(
        isTripPast(
            {
                dateMode: 'multi',
                startDate: '2026-12-10',
                endDate: '2026-12-14',
            },
            today,
        ),
        false,
    );
});

test('isItemPacked checks packing map safely', () => {
    assert.equal(isItemPacked(undefined, 'gears', 'g1'), false);
    assert.equal(isItemPacked({ gears: { g1: true } }, 'gears', 'g1'), true);
    assert.equal(isItemPacked({ gears: { g1: false } }, 'gears', 'g1'), false);
    assert.equal(
        isItemPacked({ gears: { g1: true } }, 'wornGears', 'g1'),
        false,
    );
});

test('getTripPackingSummary counts active items and ignores orphan packing IDs', () => {
    const trip = makeTrip({
        packing: {
            gears: {
                g1: true,
                'g-deleted': true,
                'g-orphan': true,
            },
            wornGears: {
                w1: true,
            },
            consumables: {
                c1: true,
                'c-orphan': true,
            },
        },
    });

    const summary = getTripPackingSummary(trip, sampleGearMap);
    assert.deepEqual(summary, {
        totalCount: 5,
        packedCount: 3,
        remainingCount: 2,
        percentage: 60,
        isEmpty: false,
        isStarted: true,
        isComplete: false,
        sections: {
            gears: { total: 2, packed: 1 },
            consumables: { total: 2, packed: 1 },
            wornGears: { total: 1, packed: 1 },
        },
    });
});

test('getTripPackingSummary handles empty trips and 100% completion', () => {
    const empty = getTripPackingSummary(
        { gears: {}, wornGears: {}, consumables: {} },
        sampleGearMap,
    );
    assert.equal(empty.isEmpty, true);
    assert.equal(empty.isStarted, false);
    assert.equal(empty.isComplete, false);
    assert.equal(empty.percentage, 0);

    const complete = getTripPackingSummary(
        makeTrip({
            packing: {
                gears: { g1: true, g2: true },
                wornGears: { w1: true },
                consumables: { c1: true, c2: true },
            },
        }),
        sampleGearMap,
    );
    assert.equal(complete.totalCount, 5);
    assert.equal(complete.packedCount, 5);
    assert.equal(complete.remainingCount, 0);
    assert.equal(complete.percentage, 100);
    assert.equal(complete.isStarted, true);
    assert.equal(complete.isComplete, true);
});

test('getTripPackingSummary respects packingOverride for optimistic UI', () => {
    const trip = makeTrip();
    const override = { gears: { g1: true }, consumables: { c2: true } };
    const summary = getTripPackingSummary(trip, sampleGearMap, override);
    assert.equal(summary.packedCount, 2);
    assert.equal(summary.remainingCount, 3);
    assert.equal(summary.percentage, 40);
});

test('getPackingCardDisplayMode selects hidden, button, progress, or complete', () => {
    const emptySummary = getTripPackingSummary(
        { gears: {}, wornGears: {}, consumables: {} },
        sampleGearMap,
    );
    const unstartedSummary = getTripPackingSummary(makeTrip(), sampleGearMap);
    const inProgressSummary = getTripPackingSummary(
        makeTrip({ packing: { gears: { g1: true } } }),
        sampleGearMap,
    );
    const completeSummary = getTripPackingSummary(
        makeTrip({
            packing: {
                gears: { g1: true, g2: true },
                wornGears: { w1: true },
                consumables: { c1: true, c2: true },
            },
        }),
        sampleGearMap,
    );

    assert.equal(getPackingCardDisplayMode(emptySummary, false), 'hidden');
    assert.equal(getPackingCardDisplayMode(emptySummary, true), 'hidden');

    assert.equal(getPackingCardDisplayMode(unstartedSummary, false), 'button');
    assert.equal(getPackingCardDisplayMode(unstartedSummary, true), 'button');

    assert.equal(
        getPackingCardDisplayMode(inProgressSummary, false),
        'progress',
    );
    assert.equal(getPackingCardDisplayMode(inProgressSummary, true), 'button');

    assert.equal(getPackingCardDisplayMode(completeSummary, false), 'complete');
    assert.equal(getPackingCardDisplayMode(completeSummary, true), 'button');
});
