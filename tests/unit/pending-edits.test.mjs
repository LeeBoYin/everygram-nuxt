import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { deleteField, serverTimestamp, Timestamp } from 'firebase/firestore';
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
import { loadFirestoreSdk } from '../../utils/firestore/lazy.ts';
import { toUpdatedFields } from '../../utils/save-gear-import.ts';

await loadFirestoreSdk();

const createEdit = (changes, other) => ({
    id: createPendingEditId(),
    userId: 'me',
    type: 'trip',
    docId: 'trip',
    title: 'Trip',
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
    assert.deepEqual(getPendingFields(edits), ['name', 'dates', 'gears']);
});

test('compares gears the way they are written', () => {
    const edit = (gearData) => createEdit(toUpdatedFields(gearData));
    const archive = edit({ isArchived: true, archiveReason: 'sold' });
    const archived = Timestamp.now();
    const gear = { name: 'Tent', isArchived: true, archiveReason: 'sold' };
    assert.deepEqual(getMissingEdits([archive], { ...gear, archived }), []);
    assert.deepEqual(getMissingEdits([archive], { name: 'Tent' }), [archive]);

    // taking it back removes all of the archive
    const unarchive = edit({ isArchived: false });
    assert.deepEqual(getMissingEdits([unarchive], { name: 'Tent' }), []);
    assert.deepEqual(getMissingEdits([unarchive], gear), [unarchive]);

    // an emptied field, and a time that was already there
    const emptied = edit({
        description: undefined,
        isArchived: true,
        archived,
    });
    assert.deepEqual(emptied.changes, [
        { path: 'description' },
        { path: 'isArchived', value: true },
    ]);
    // writing it again gives the same
    const data = Object.fromEntries(
        unarchive.changes.map(({ path, value }) => [path, value]),
    );
    assert.deepEqual(edit(data).changes, unarchive.changes);
});

test('tells which parts of a gear were edited', () => {
    const edits = [
        createEdit({ name: 'Tent', price: 5, currency: 'TWD' }),
        createEdit({ isForOneTrip: true }),
        createEdit({ isArchived: true, archiveReason: 'sold' }),
    ];
    assert.deepEqual(getPendingFields(edits), ['name', 'price', 'archived']);
    const toLibrary = createEdit({ isForOneTrip: false });
    assert.deepEqual(getPendingFields([toLibrary]), ['library']);
});
