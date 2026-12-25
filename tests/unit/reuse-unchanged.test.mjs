import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Timestamp } from 'firebase/firestore';
import { reuseUnchanged } from '../../utils/reuse-unchanged.ts';

const gear = (weight) => ({
    weight,
    role: { me: 'owner' },
    created: new Timestamp(1700000000, 0),
});

test('gives the same object if nothing changed', () => {
    const previous = { a: gear(1), b: gear(2) };
    assert.equal(
        reuseUnchanged(previous, { a: gear(1), b: gear(2) }),
        previous,
    );
});

test('only replaces what changed', () => {
    const previous = { a: gear(1), b: gear(2) };
    const result = reuseUnchanged(previous, { a: gear(1), b: gear(3) });
    assert.notEqual(result, previous);
    assert.equal(result.a, previous.a);
    assert.equal(result.b.weight, 3);
});

test('follows added, removed and reordered items', () => {
    const previous = { a: gear(1), b: gear(2) };
    assert.deepEqual(Object.keys(reuseUnchanged(previous, { a: gear(1) })), [
        'a',
    ]);
    const reordered = reuseUnchanged(previous, {
        c: gear(3),
        b: gear(2),
        a: gear(1),
    });
    assert.deepEqual(Object.keys(reordered), ['c', 'b', 'a']);
    assert.equal(reordered.a, previous.a);
});

test('sees a changed timestamp', () => {
    const previous = { a: gear(1) };
    const next = { a: { ...gear(1), created: new Timestamp(1700000001, 0) } };
    assert.notEqual(reuseUnchanged(previous, next).a, previous.a);
});
