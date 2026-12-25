import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    decode,
    encode,
    invert,
    isUnchanged,
    planRepairs,
    toPreview,
} from '../../functions/scripts/repair-gears-lib.mjs';

class Timestamp {
    constructor(seconds, nanoseconds = 0) {
        this.seconds = seconds;
        this.nanoseconds = nanoseconds;
    }
    toMillis() {
        return this.seconds * 1000 + this.nanoseconds / 1e6;
    }
    isEqual(other) {
        return (
            this.seconds === other.seconds &&
            this.nanoseconds === other.nanoseconds
        );
    }
}
const at = (seconds) => new Timestamp(seconds);
const UID = 'u1';
const role = { [UID]: 'owner' };
const tent = {
    name: 'Tent',
    weight: 900,
    category: 'shelter',
    role,
    created: at(1),
    updated: at(2),
};
const plan = (gear, copy) =>
    planRepairs(
        [{ id: 'a', data: gear }],
        [{ id: UID, data: { gears: { a: { ...copy, id: 'a' } } } }],
    );

test('newer content of the copy goes to the gear, removed fields too', () => {
    const { repairs, manual } = plan(
        { ...tent, description: 'old' },
        { ...tent, weight: 800, price: 5, updated: at(3) },
    );
    assert.deepEqual(manual, []);
    assert.deepEqual(repairs[0].gear, {
        before: { description: 'old', updated: at(2), weight: 900 },
        after: { price: 5, updated: at(3), weight: 800 },
    });
    assert.deepEqual(repairs[0].copy, { before: {}, after: {} });
});

test('role and created always come from the gear', () => {
    const { created, ...copy } = tent;
    const { repairs } = plan(tent, {
        ...copy,
        role: { [UID]: 'owner', intruder: 'owner' },
        updated: at(3),
    });
    assert.deepEqual(repairs[0].gear.after, { updated: at(3) });
    assert.deepEqual(repairs[0].copy.after, { role, created });
});

test('an incomplete copy with the same time is filled in from the gear', () => {
    const { repairs } = plan(
        { ...tent, brand: { custom: 'x' } },
        { name: '', weight: 900, category: 'others', role: {}, updated: at(2) },
    );
    assert.deepEqual(repairs[0].gear, { before: {}, after: {} });
    assert.deepEqual(repairs[0].copy, {
        before: { category: 'others', name: '', role: {} },
        after: {
            brand: { custom: 'x' },
            category: 'shelter',
            created: at(1),
            name: 'Tent',
            role,
        },
    });
});

test('an incomplete copy with a value of its own is left alone', () => {
    const { repairs, manual } = plan(tent, {
        weight: 800,
        updated: at(2),
    });
    assert.equal(repairs.length, 0);
    assert.equal(manual.length, 1);
});

test('leaves what is not certain to a person', () => {
    const newer = { ...tent, updated: at(3) };
    const cases = {
        'content with the same time': { ...tent, weight: 800 },
        'an older copy': { ...tent, updated: at(1) },
        'another photo': { ...newer, photo: { fileName: 'b.jpg' } },
        'a value the rules reject': { ...newer, weight: '800' },
        'a field nobody knows': { ...newer, hacked: true },
        'a missing name': { ...newer, name: undefined },
    };
    delete cases['a missing name'].name;
    for (const [name, copy] of Object.entries(cases)) {
        const { repairs, manual } = plan(tent, copy);
        assert.equal(repairs.length, 0, name);
        assert.equal(manual.length, 1, name);
    }
});

test('notices a change since the plan', () => {
    const { gear } = plan(tent, { ...tent, price: 5, updated: at(3) })
        .repairs[0];
    assert.equal(isUnchanged(tent, gear), true);
    assert.equal(isUnchanged({ ...tent, updated: at(9) }, gear), false);
    assert.equal(isUnchanged({ ...tent, price: 1 }, gear), false);
});

test('a backup can be read again to take the repair back', () => {
    const [repair] = plan(tent, {
        ...tent,
        brand: { custom: 'x' },
        updated: at(3),
    }).repairs;
    const saved = decode(JSON.parse(JSON.stringify(encode(repair))), Timestamp);
    assert.deepEqual(saved, repair);
    assert.deepEqual(invert(saved).gear.after, { updated: at(2) });
});

test('the preview has no ids and no content', () => {
    const lines = toPreview(
        plan(tent, { ...tent, name: 'Secret', price: 5, updated: at(3) }),
    );
    assert.deepEqual(lines, ['1 x write gear: name, updated, price (added)']);
});
