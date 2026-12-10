import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Timestamp } from 'firebase/firestore';
import firebaseUtils from '../../utils/firebase-utils.ts';

test('toPlainData converts Firestore Timestamps into plain objects', () => {
    const ts = new Timestamp(1700000000, 500);
    const input = {
        id: 'trip-1',
        title: 'Yushan',
        published: ts,
        nested: {
            created: ts,
            items: [ts, 'ok', null, 42],
            omitted: undefined,
        },
    };

    const output = firebaseUtils.toPlainData(input);
    assert.deepEqual(output, {
        id: 'trip-1',
        title: 'Yushan',
        published: { seconds: 1700000000, nanoseconds: 500 },
        nested: {
            created: { seconds: 1700000000, nanoseconds: 500 },
            items: [{ seconds: 1700000000, nanoseconds: 500 }, 'ok', null, 42],
        },
    });
    assert.equal(Object.getPrototypeOf(output.published), Object.prototype);
    assert.equal('omitted' in output.nested, false);
});

test('toPlainData handles primitives and null', () => {
    assert.equal(firebaseUtils.toPlainData(null), null);
    assert.equal(firebaseUtils.toPlainData('abc'), 'abc');
    assert.equal(firebaseUtils.toPlainData(123), 123);
    assert.equal(firebaseUtils.toPlainData(false), false);
});
