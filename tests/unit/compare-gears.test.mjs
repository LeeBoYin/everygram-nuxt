import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    compareGears,
    toSummary,
} from '../../functions/scripts/compare-gears-lib.mjs';

class Timestamp {
    constructor(millis) {
        this.millis = millis;
    }
    toMillis() {
        return this.millis;
    }
    isEqual(other) {
        return this.millis === other.millis;
    }
}
const at = (millis) => new Timestamp(millis);
const UID = 'u1';
const role = { [UID]: 'owner' };
const tent = { name: 'Tent', weight: 900, category: 'shelter', role };

const compare = (gears, copies, uid = UID) =>
    compareGears(
        Object.entries(gears).map(([id, data]) => ({ id, data })),
        copies ? [{ id: uid, data: { gears: copies } }] : [],
    );

test('a copy with its id and the defaults filled in is the same', () => {
    const photo = { url: 'a', thumbnails: { sm: 'b', lg: 'c' } };
    const result = compare(
        {
            a: { ...tent, updated: at(1), photo },
            b: { name: 'Old', role },
        },
        {
            a: {
                // another order of keys
                photo: { thumbnails: { lg: 'c', sm: 'b' }, url: 'a' },
                updated: at(1),
                ...tent,
                id: 'a',
            },
            b: { id: 'b', name: 'Old', role, weight: 0, category: 'others' },
        },
    );
    assert.equal(result.isIdentical, true);
    assert.equal(result.sameCount, 2);
});

test('lists the fields which differ, and which side is newer', () => {
    const result = compare(
        {
            a: { ...tent, updated: at(2), description: 'x' },
            b: { ...tent, photo: { url: 'a', thumbnails: { sm: 'b' } } },
        },
        {
            a: { ...tent, updated: at(1), weight: 800 },
            b: { ...tent, photo: { url: 'a' } },
        },
    );
    assert.deepEqual(result.different, [
        {
            uid: UID,
            gearId: 'a',
            fields: ['description', 'updated', 'weight'],
            newer: 'gear',
        },
        { uid: UID, gearId: 'b', fields: ['photo'], newer: 'unknown' },
    ]);
});

test('lists gears which are only on one side', () => {
    const result = compare(
        { a: tent, other: { ...tent, role: { u2: 'owner' } } },
        { gone: tent, other: tent },
    );
    assert.deepEqual(result.onlyInGear, [
        { uid: UID, gearId: 'a', reason: 'no-copy' },
        { uid: 'u2', gearId: 'other', reason: 'no-user-gears-doc' },
    ]);
    assert.deepEqual(result.onlyInUserGears, [
        { uid: UID, gearId: 'gone', reason: 'no-gear-doc' },
        { uid: UID, gearId: 'other', reason: 'other-owner' },
    ]);
});

test('a gear without exactly one owner is only listed as such', () => {
    const result = compare(
        { a: { ...tent, role: { [UID]: 'owner', u2: 'owner' } } },
        { a: tent },
    );
    assert.deepEqual(result.invalidRole, [{ gearId: 'a' }]);
    assert.deepEqual(result.onlyInUserGears, []);
    assert.equal(result.isIdentical, false);
});

test('the summary has no ids and no content', () => {
    const summary = toSummary(
        compare({ gearIdA: tent }, { gearIdA: { ...tent, name: 'Secret' } }),
    );
    assert.deepEqual(summary.different, {
        total: 1,
        fields: { name: 1 },
        newer: { unknown: 1 },
    });
    assert.equal(summary.affectedUsers, 1);
    assert.doesNotMatch(JSON.stringify(summary), /Secret|Tent|gearIdA|u1/);
});

test('estimates the size of the largest userGears doc', () => {
    // gears(6) + a(2) + name(5) + 'ab'(3) + weight(7) + 8
    const { largest } = compareGears(
        [],
        [{ id: UID, data: { gears: { a: { name: 'ab', weight: 1 } } } }],
    );
    assert.deepEqual(largest, {
        uid: UID,
        gears: 1,
        bytes: 31,
        indexEntries: 4,
    });
});
