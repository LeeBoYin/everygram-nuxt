import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computed, ref } from 'vue';
import { buildGearUsageCounts } from '../../composables/use-gear-usage-counts.ts';

function items(...ids) {
    return Object.fromEntries(ids.map((id) => [id, { id, quantity: 2 }]));
}

test('gear usage counts packed and worn items once per trip, including archived gear', () => {
    assert.equal(buildGearUsageCounts([]).size, 0);
    const counts = buildGearUsageCounts([
        {},
        { gears: items('archived', 'hat'), wornGears: items('hat', 'boots') },
        { gears: items('hat') },
        { wornGears: items('archived') },
        { consumables: items('food') },
    ]);
    assert.deepEqual(
        counts,
        new Map([
            ['archived', 2],
            ['hat', 2],
            ['boots', 1],
        ]),
    );
    assert.equal(counts.get('unused') ?? 0, 0);
});

test('usage index reacts to membership changes and snapshot replacement', () => {
    const trips = ref([{ gears: items('hat'), wornGears: {} }]);
    const counts = computed(() => buildGearUsageCounts(trips.value));
    const initial = counts.value;
    trips.value[0].gears.hat.quantity++;
    assert.equal(counts.value, initial);

    trips.value[0].wornGears = items('hat', 'boots');
    delete trips.value[0].gears.hat;
    assert.equal(counts.value.get('hat'), 1);
    assert.equal(counts.value.get('boots'), 1);
    trips.value.push({ gears: items('boots') });
    assert.equal(counts.value.get('boots'), 2);
    delete trips.value[0].wornGears.hat;
    assert.equal(counts.value.has('hat'), false);
    trips.value = [];
    assert.equal(counts.value.size, 0);
});

test('500 gear lookups over 100 trips match the per-card reference counts', () => {
    const ids = Array.from({ length: 500 }, (_, index) => `gear-${index}`);
    const trips = Array.from({ length: 100 }, (_, index) => {
        const group = Array.from(
            { length: 23 },
            (_, offset) => ids[(index * 23 + offset) % ids.length],
        );
        return {
            gears: items(...group.slice(0, 20)),
            wornGears: items(...group.slice(18)),
        };
    });
    const counts = buildGearUsageCounts(trips);
    for (const id of ids) {
        const expected = trips.filter(
            ({ gears, wornGears }) => gears[id] || wornGears[id],
        ).length;
        assert.equal(counts.get(id), expected);
    }
    assert.equal(
        [...counts.values()].reduce((sum, count) => sum + count, 0),
        2300,
    );
});
