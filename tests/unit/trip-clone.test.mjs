import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    analyzeTripCloneSource,
    buildClonedTripData,
    buildClonedTripTitle,
    buildImportedTripData,
} from '../../utils/trip-clone.ts';

const makeGear = (id, overrides = {}) => ({
    id,
    name: `Gear ${id}`,
    role: { alice: 'owner' },
    weight: 100,
    category: 'others',
    ...overrides,
});

const makeTrip = (overrides = {}) => ({
    id: 'trip-source',
    title: '玉山兩天一夜',
    description: '排雲山莊住宿',
    dateMode: 'multi',
    startDate: '2025-10-12',
    endDate: '2025-10-13',
    role: { alice: 'owner' },
    isPublished: true,
    bannerImage: {
        url: 'https://example.com/banner.jpg',
        fileName: 'banner.jpg',
    },
    gears: {
        g1: { id: 'g1', quantity: 1 },
        g2: { id: 'g2', quantity: 2 },
        'g-archived': { id: 'g-archived', quantity: 1 },
        'g-one-trip': { id: 'g-one-trip', quantity: 1 },
        'g-missing': { id: 'g-missing', quantity: 1 },
    },
    wornGears: {
        w1: { id: 'w1', quantity: 1 },
        'w-archived': { id: 'w-archived', quantity: 1 },
        'w-one-trip': { id: 'w-one-trip', quantity: 1 },
    },
    consumables: {
        c1: {
            id: 'c1',
            name: '行動糧',
            weight: 300,
            category: 'food',
            quantity: 2,
        },
        c2: {
            id: 'c2',
            name: '瓦斯罐',
            weight: 230,
            category: 'fuel',
        },
    },
    packing: {
        gears: { g1: true },
        wornGears: { w1: true },
        consumables: { c1: true },
    },
    ...overrides,
});

const sampleGearMap = {
    g1: makeGear('g1'),
    g2: makeGear('g2'),
    'g-archived': makeGear('g-archived', { isArchived: true }),
    'g-one-trip': makeGear('g-one-trip', { isForOneTrip: true }),
    w1: makeGear('w1', { category: 'clothing' }),
    'w-archived': makeGear('w-archived', {
        category: 'clothing',
        isArchived: true,
    }),
    'w-one-trip': makeGear('w-one-trip', {
        category: 'clothing',
        isForOneTrip: true,
    }),
};

test('buildClonedTripTitle appends suffix within limit', () => {
    assert.equal(
        buildClonedTripTitle('玉山兩天一夜', ' (複製)', 100),
        '玉山兩天一夜 (複製)',
    );
    assert.equal(
        buildClonedTripTitle('  Yushan 2D1N  ', ' (Copy)', 100),
        'Yushan 2D1N (Copy)',
    );
});

test('buildClonedTripTitle truncates long titles so result fits maxLength', () => {
    const longTitle = 'A'.repeat(100);
    const result = buildClonedTripTitle(longTitle, ' (Copy)', 100);
    assert.equal(result.length, 100);
    assert.equal(result.endsWith(' (Copy)'), true);
    assert.equal(result, `${'A'.repeat(93)} (Copy)`);
});

test('buildClonedTripTitle handles empty title', () => {
    assert.equal(buildClonedTripTitle('   ', ' (Copy)', 100), '(Copy)');
});

test('analyzeTripCloneSource counts active, archived, one-trip, and consumables accurately', () => {
    const summary = analyzeTripCloneSource(makeTrip(), sampleGearMap);
    assert.deepEqual(summary, {
        baseGearsCount: 2,
        archivedBaseGearsCount: 1,
        wornGearsCount: 1,
        archivedWornGearsCount: 1,
        archivedGearsCount: 2,
        oneTripGearsCount: 2,
        consumablesCount: 2,
        hasDescription: true,
    });
});

test('analyzeTripCloneSource deduplicates a one-trip gear present in both lists', () => {
    const trip = makeTrip({
        gears: { 'g-one-trip': { id: 'g-one-trip', quantity: 1 } },
        wornGears: { 'g-one-trip': { id: 'g-one-trip', quantity: 1 } },
        consumables: {},
        description: '   ',
    });
    const summary = analyzeTripCloneSource(trip, sampleGearMap);
    assert.equal(summary.oneTripGearsCount, 1);
    assert.equal(summary.hasDescription, false);
});

test('buildClonedTripData clones active gears and consumables with fresh IDs and strips instance fields', () => {
    let seq = 0;
    const source = makeTrip();
    const cloned = buildClonedTripData(source, sampleGearMap, {
        title: '雪山兩天一夜',
        dateMode: 'multi',
        startDate: '2026-12-20',
        endDate: '2026-12-21',
        includeBaseGears: true,
        includeWornGears: true,
        includeConsumables: true,
        includeDescription: false,
        includeArchivedGears: false,
        generateId: () => `new-c-${++seq}`,
    });

    assert.deepEqual(cloned, {
        title: '雪山兩天一夜',
        description: '',
        dateMode: 'multi',
        startDate: '2026-12-20',
        endDate: '2026-12-21',
        gears: {
            g1: { id: 'g1', quantity: 1 },
            g2: { id: 'g2', quantity: 2 },
        },
        wornGears: {
            w1: { id: 'w1', quantity: 1 },
        },
        consumables: {
            'new-c-1': {
                id: 'new-c-1',
                name: '行動糧',
                weight: 300,
                category: 'food',
                quantity: 2,
            },
            'new-c-2': {
                id: 'new-c-2',
                name: '瓦斯罐',
                weight: 230,
                category: 'fuel',
            },
        },
    });

    // Instance-specific fields are never copied
    assert.equal('id' in cloned, false);
    assert.equal('role' in cloned, false);
    assert.equal('isPublished' in cloned, false);
    assert.equal('published' in cloned, false);
    assert.equal('bannerImage' in cloned, false);
    assert.equal('packing' in cloned, false);

    // Cloned nested objects do not share references with source
    assert.notEqual(cloned.gears.g1, source.gears.g1);
    assert.notEqual(cloned.consumables['new-c-1'], source.consumables.c1);
});

test('buildClonedTripData includes archived gears when requested, still skips one-trip and missing gears', () => {
    const cloned = buildClonedTripData(makeTrip(), sampleGearMap, {
        title: '含封存裝備',
        includeBaseGears: true,
        includeWornGears: true,
        includeConsumables: false,
        includeDescription: true,
        includeArchivedGears: true,
    });

    assert.equal(cloned.description, '排雲山莊住宿');
    assert.deepEqual(Object.keys(cloned.gears).sort(), [
        'g-archived',
        'g1',
        'g2',
    ]);
    assert.deepEqual(Object.keys(cloned.wornGears).sort(), [
        'w-archived',
        'w1',
    ]);
    assert.deepEqual(cloned.consumables, {});
    assert.equal('dateMode' in cloned, false);
    assert.equal('startDate' in cloned, false);
    assert.equal('endDate' in cloned, false);
});

test('buildClonedTripData respects all include flags set to false', () => {
    const cloned = buildClonedTripData(makeTrip(), sampleGearMap, {
        title: '空白複製',
        includeBaseGears: false,
        includeWornGears: false,
        includeConsumables: false,
        includeDescription: false,
        includeArchivedGears: true,
    });

    assert.deepEqual(cloned, {
        title: '空白複製',
        description: '',
        gears: {},
        wornGears: {},
        consumables: {},
    });
});

test('importing adds only what the trip does not have', () => {
    const gearMap = {
        a: { id: 'a' },
        b: { id: 'b' },
        c: { id: 'c' },
        d: { id: 'd', isForOneTrip: true },
    };
    const source = {
        description: 'not imported',
        gears: { a: { id: 'a', quantity: 2 }, b: { id: 'b', quantity: 1 } },
        wornGears: { c: { id: 'c', quantity: 1 }, d: { id: 'd', quantity: 1 } },
        consumables: {
            x: { id: 'x', name: 'Food', weight: 1, category: 'food' },
        },
    };
    // `a` is worn there, `b` is already packed
    const target = {
        gears: { b: { id: 'b', quantity: 5 } },
        wornGears: { a: { id: 'a', quantity: 1 } },
    };
    const options = {
        includeBaseGears: true,
        includeWornGears: true,
        includeConsumables: true,
        includeArchivedGears: false,
        generateId: () => 'new',
    };
    assert.deepEqual(buildImportedTripData(source, target, gearMap, options), {
        'wornGears.c': { id: 'c', quantity: 1 },
        'consumables.new': {
            id: 'new',
            name: 'Food',
            weight: 1,
            category: 'food',
        },
    });
});
