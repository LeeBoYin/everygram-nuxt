import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { deleteField, serverTimestamp } from 'firebase/firestore';
import {
    clearPendingEdits,
    createPendingEditId,
    fromPendingChanges,
    getMissingEdits,
    getPendingFields,
    readPendingEdits,
    toPendingChanges,
    writePendingEdit,
} from '../../utils/pending-edits.ts';

const createEdit = (changes, other) => ({
    id: createPendingEditId(),
    userId: 'me',
    tripId: 'trip',
    tripTitle: 'Trip',
    changes: toPendingChanges(changes),
    appVersion: 'test',
    ...other,
});

beforeEach(() => {
    // like in a browser, the items are properties of it
    const methods = {
        getItem: (key) => store[key] ?? null,
        setItem: (key, value) => (store[key] = value),
        removeItem: (key) => delete store[key],
    };
    const store = Object.create(methods);
    globalThis.localStorage = store;
});

test('keeps the edits of each user in order', () => {
    const edits = [1, 2, 3].map((n) => createEdit({ title: `${n}` }));
    [edits[2], edits[0], edits[1]].forEach(writePendingEdit);
    writePendingEdit(createEdit({ title: 'x' }, { userId: 'other' }));
    localStorage.setItem('everygram_pending_edit:me:broken', '{');
    assert.deepEqual(readPendingEdits('me'), edits);
    clearPendingEdits('me');
    assert.deepEqual(readPendingEdits('me'), []);
    assert.equal(readPendingEdits('other').length, 1);
});

test('removed fields survive being stored, times of the server do not', () => {
    const [{ changes }] = [
        createEdit({
            title: 'New',
            'gears.a': deleteField(),
            updated: serverTimestamp(),
        }),
    ].map((edit) => JSON.parse(JSON.stringify(edit)));
    assert.deepEqual(changes, [
        { path: 'title', value: 'New' },
        { path: 'gears.a' },
    ]);
    const data = fromPendingChanges(changes);
    assert.equal(data.title, 'New');
    assert.ok(data['gears.a'].isEqual(deleteField()));
});

test('finds the edits which the server does not have', () => {
    const saved = createEdit({ title: 'Saved', 'gears.b': deleteField() });
    const refused = createEdit({ description: 'Mine' });
    const trip = {
        title: 'Saved',
        description: 'Old',
        gears: { a: { id: 'a', quantity: 1 } },
    };
    assert.deepEqual(getMissingEdits([saved, refused], trip), [refused]);
    const stillThere = createEdit({ 'gears.a': deleteField() });
    assert.deepEqual(getMissingEdits([stillThere], trip), [stillThere]);
});

test('ignores what a later edit changed again', () => {
    const check = createEdit({ 'packing.gears.a': true });
    const reset = createEdit({ packing: deleteField() });
    const checkOther = createEdit({ 'packing.gears.b': true });
    const trip = { packing: { gears: { b: true } } };
    assert.deepEqual(getMissingEdits([check, reset, checkOther], trip), []);
    assert.deepEqual(getMissingEdits([check, reset], {}), []);
});

test('tells which parts were edited', () => {
    const edits = [
        createEdit({ title: 'New', description: '', gears: {} }),
        createEdit({ startDate: '2026-01-01', endDate: '2026-01-02' }),
        createEdit({ 'wornGears.a': deleteField() }),
    ];
    assert.deepEqual(getPendingFields(edits), ['title', 'dates', 'gears']);
});
