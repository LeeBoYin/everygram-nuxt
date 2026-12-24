import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ref } from 'vue';
import useTripItems from '../../composables/use-trip-items.ts';
import useTripSections, {
    useTripShareSections,
} from '../../composables/use-trip-sections.ts';

test('private trip items resolve live gear, retain section quantities and ignore missing gear', () => {
    const trip = ref();
    const gearMap = ref({
        hat: { id: 'hat', weight: 10, category: 'clothing', isArchived: true },
    });
    const { gearsInTrip, wornGearsInTrip, consumablesInTrip } = useTripItems(
        trip,
        gearMap,
    );
    const sections = useTripSections(
        gearsInTrip,
        wornGearsInTrip,
        consumablesInTrip,
    );

    assert.equal(sections.value.packWeight, 0);
    assert.deepEqual(gearsInTrip.value, []);
    assert.deepEqual(wornGearsInTrip.value, []);
    assert.deepEqual(consumablesInTrip.value, []);

    trip.value = {
        gears: {
            missing: { id: 'missing', quantity: 1 },
            hat: { id: 'hat', quantity: 2 },
        },
        wornGears: { hat: { id: 'hat', quantity: 1 } },
        consumables: { snack: { id: 'snack', weight: 100, category: 'food' } },
    };
    assert.deepEqual(gearsInTrip.value, [
        { ...gearMap.value.hat, quantity: 2 },
    ]);
    assert.deepEqual(wornGearsInTrip.value, [
        { ...gearMap.value.hat, quantity: 1 },
    ]);
    assert.equal(gearMap.value.hat.quantity, undefined);
    assert.equal(sections.value.packWeight, 120);
    assert.equal(sections.value.wornGears.weight, 10);

    const original = sections.value;
    trip.value.packing = { gears: { hat: true } };
    assert.equal(sections.value, original);
    trip.value.gears.hat.quantity = 3;
    assert.equal(sections.value.packWeight, 130);
    assert.equal(sections.value.wornGears, original.wornGears);
    assert.equal(sections.value.consumables, original.consumables);
    gearMap.value.hat.weight = 20;
    assert.equal(sections.value.packWeight, 160);
    assert.equal(sections.value.wornGears.weight, 20);
    delete gearMap.value.hat;
    assert.deepEqual(sections.value.wornGears.categories, []);
    assert.equal(sections.value.packWeight, 100);
});

test('published snapshots share category subtotals and keep table and chart ordering distinct', () => {
    const snapshot = {
        gears: {
            socks: { category: 'clothing', weight: 20, quantity: 3 },
            pack: { category: 'packs', weight: 100, quantity: 1 },
            hat: { category: 'clothing', weight: 40, quantity: 1 },
            old: { category: 'legacy', weight: '20', quantity: 0 },
        },
        wornGears: { hat: { category: 'clothing', weight: 80, quantity: 1 } },
        consumables: {
            water: { category: 'drinks', weight: 200 },
            snack: { category: 'food', weight: 100, quantity: 2 },
            pills: { category: 'legacy', weight: '3', quantity: 0 },
        },
        packWeight: 999,
    };
    const { gears, consumables, wornGears, packWeight } =
        useTripShareSections(snapshot).value;

    assert.deepEqual(
        gears.categories.map(({ category, weight }) => [category, weight]),
        [
            ['packs', 100],
            ['clothing', 100],
            ['others', 0],
        ],
    );
    assert.equal(gears.chartCategories[0], gears.categories[1]);
    assert.equal(gears.chartCategories[1], gears.categories[0]);
    assert.deepEqual(gears.categories[1].items, [
        snapshot.gears.socks,
        snapshot.gears.hat,
    ]);
    assert.deepEqual(
        consumables.categories.map(({ category, weight }) => [
            category,
            weight,
        ]),
        [
            ['food', 200],
            ['drinks', 200],
            ['others', 3],
        ],
    );
    assert.equal(consumables.chartCategories[0], consumables.categories[1]);
    assert.equal(wornGears.weight, 80);
    assert.equal(packWeight, 603);
    assert.equal(useTripShareSections(null).value.packWeight, 0);
});

test('a weight is read only once for both the category subtotal and the section total', () => {
    let reads = 0;
    const item = {
        category: 'packs',
        quantity: 3,
        get weight() {
            reads++;
            return 100;
        },
    };
    const sections = useTripSections([item], [], []);
    assert.equal(sections.value.gears.categories[0].weight, 300);
    assert.equal(sections.value.gears.chartCategories[0].weight, 300);
    assert.equal(sections.value.packWeight, 300);
    assert.equal(reads, 1);
});

test('consumables follow the published categories, unknown ones are uncategorized', () => {
    const consumable = (id, category) => ({
        id,
        name: id,
        weight: 1,
        category,
    });
    const share = {
        consumables: {
            a: consumable('a', 'food'),
            b: consumable('b', 'c_snacks'),
            c: consumable('c', 'c_deleted'),
        },
        consumableCategories: [
            { id: 'c_snacks', name: 'Snacks', icon: 'cookie' },
            { id: 'food', icon: 'egg' },
        ],
    };
    const getCategories = (value) =>
        useTripShareSections(value).value.consumables.categories.map(
            ({ category }) => category,
        );
    assert.deepEqual(getCategories(share), ['c_snacks', 'food', 'others']);
    assert.deepEqual(
        getCategories({ ...share, consumableCategories: undefined }),
        ['food', 'others'],
    );
});
