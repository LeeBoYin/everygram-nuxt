// Importing gears against the emulator and the real rules.
// Usage: npm run test:rules
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
    Timestamp,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    setDoc,
    setLogLevel,
    where,
} from 'firebase/firestore';
import { deleteGearDocs, saveGearImport } from '../utils/save-gear-import.ts';
import { loadFirestoreSdk } from '../utils/firestore/lazy.ts';

const UID = 'writer';
const photo = { url: 'https://example.com/a.jpg', fileName: 'a.jpg' };

let testEnv;
let db;
before(async () => {
    setLogLevel('error');
    await loadFirestoreSdk();
    testEnv = await initializeTestEnvironment({
        // not the project of the other files, which clear it while this runs
        projectId: 'demo-everygram-gear-import',
        firestore: {
            rules: readFileSync(
                new URL('../firestore.rules', import.meta.url),
                'utf8',
            ),
        },
    });
});
beforeEach(async () => {
    await testEnv.clearFirestore();
    db = testEnv.authenticatedContext(UID).firestore();
});
after(() => testEnv?.cleanup());

const toNewGear = (gear) => ({
    name: 'Gear',
    weight: 100,
    category: 'others',
    role: { [UID]: 'owner' },
    created: serverTimestamp(),
    ...gear,
});
/** Written without the rules, as gears from earlier versions are */
const addGears = (gears) =>
    testEnv.withSecurityRulesDisabled(async (context) => {
        const admin = context.firestore();
        const docs = Object.entries(gears).map(([id, gear]) => [
            id,
            { ...toNewGear(gear), created: Timestamp.fromMillis(1000) },
        ]);
        await Promise.all(
            docs.map(([id, data]) => setDoc(doc(admin, 'gear', id), data)),
        );
        await setDoc(doc(admin, 'userGears', UID), {
            created: Timestamp.fromMillis(1000),
            gears: Object.fromEntries(
                docs.map(([id, data]) => [id, { ...data, id }]),
            ),
        });
    });
const save = (data) =>
    saveGearImport({ db, userId: UID, creates: [], updates: [], ...data });
/** The gear, which has to be the same in both places */
const getGear = async (id) => {
    const gear = (await getDoc(doc(db, 'gear', id))).data();
    const { gears } = (await getDoc(doc(db, 'userGears', UID))).data();
    assert.deepEqual(gears[id], { ...gear, id });
    return gear;
};
const getAllGears = async () =>
    (
        await getDocs(
            query(collection(db, 'gear'), where(`role.${UID}`, '==', 'owner')),
        )
    ).docs;

test('an update only touches its own fields', async () => {
    await addGears({
        a: {
            name: 'Tent',
            description: 'old',
            privateNote: 'keep',
            brand: { custom: 'Acme' },
            photo,
        },
        b: { name: 'Mug' },
    });
    await save({
        updates: [
            {
                id: 'a',
                gearData: {
                    weight: 305,
                    description: undefined,
                    brand: { key: 'osprey' },
                },
            },
        ],
    });
    const { created, updated, ...gear } = await getGear('a');
    assert.deepEqual(gear, {
        name: 'Tent',
        weight: 305,
        category: 'others',
        privateNote: 'keep',
        // replaced, not mixed with the old one
        brand: { key: 'osprey' },
        photo,
        role: { [UID]: 'owner' },
    });
    assert.equal(created.toMillis(), 1000);
    assert.ok(updated instanceof Timestamp);
    assert.equal((await getGear('b')).updated, undefined);
});

test('archiving keeps the date of the file, or takes the current one', async () => {
    await addGears({ a: {}, b: {} });
    const archived = Timestamp.fromDate(new Date(2024, 4, 6, 12));
    await save({
        updates: [
            {
                id: 'a',
                gearData: { isArchived: true, archived, archiveReason: 'sold' },
            },
            { id: 'b', gearData: { isArchived: true } },
        ],
    });
    const a = await getGear('a');
    assert.equal(a.archived.toMillis(), archived.toMillis());
    assert.equal(a.archiveReason, 'sold');
    const b = await getGear('b');
    assert.ok(Date.now() - b.archived.toMillis() < 60 * 1000);
});

test('changing something else keeps the date of an archived gear', async () => {
    const archived = Timestamp.fromMillis(5000);
    await addGears({ a: { isArchived: true, archived } });
    await save({ updates: [{ id: 'a', gearData: { archiveNote: 'x' } }] });
    const gear = await getGear('a');
    assert.equal(gear.archived.toMillis(), 5000);
    assert.equal(gear.archiveNote, 'x');
});

test('nothing is left of the archive when a gear is taken back', async () => {
    await addGears({
        a: {
            isArchived: true,
            archived: Timestamp.fromMillis(5000),
            archiveReason: 'sold',
            archiveNote: 'x',
        },
    });
    await save({ updates: [{ id: 'a', gearData: { isArchived: false } }] });
    const gear = await getGear('a');
    for (const field of [
        'isArchived',
        'archived',
        'archiveReason',
        'archiveNote',
    ]) {
        assert.ok(!(field in gear), field);
    }
});

test('200 gears at once, with every field', async () => {
    await addGears(
        Object.fromEntries(
            Array.from({ length: 100 }, (_, i) => [`g${i}`, { photo }]),
        ),
    );
    const all = {
        name: 'x'.repeat(100),
        weight: 1,
        category: 'c_aB3dE6gH9jK2mN5pQ8rS',
        description: 'x'.repeat(200),
        currency: 'TWD',
        price: 0,
        acquiredDate: '2026-01-15',
        brand: { custom: 'Acme' },
        purchasedFrom: 'shop',
        productUrl: 'https://example.com/',
        privateNote: 'x'.repeat(200),
        isArchived: true,
        archived: Timestamp.fromMillis(5000),
        archiveReason: 'other',
        archiveNote: 'x'.repeat(50),
    };
    await save({
        creates: Array.from({ length: 100 }, () =>
            toNewGear({ ...all, source: 'csv' }),
        ),
        updates: Array.from({ length: 100 }, (_, i) => ({
            id: `g${i}`,
            gearData: all,
        })),
    });
    const gears = await getAllGears();
    assert.equal(gears.length, 200);
    assert.ok(gears.every((gear) => gear.data().privateNote.length === 200));
    assert.deepEqual((await getGear('g99')).photo, photo);
});

test('nothing is saved if one of them fails', async () => {
    await addGears({ a: { weight: 1 } });
    for (const failing of [
        // deleted on another device
        { id: 'gone', gearData: { weight: 5 } },
        { id: 'a', gearData: { description: 'x'.repeat(201) } },
    ]) {
        await assert.rejects(
            save({
                creates: [toNewGear()],
                updates: [{ id: 'a', gearData: { weight: 2 } }, failing],
            }),
        );
    }
    assert.equal((await getGear('a')).weight, 1);
    assert.equal((await getAllGears()).length, 1);
});

test('the gears of somebody else are refused', async () => {
    await addGears({ a: {} });
    const other = testEnv.authenticatedContext('other').firestore();
    await assert.rejects(
        saveGearImport({
            db: other,
            userId: 'other',
            creates: [],
            updates: [{ id: 'a', gearData: { weight: 5 } }],
        }),
    );
    assert.equal((await getGear('a')).weight, 100);
});

test('new gears work without any gears before, nothing to do is fine', async () => {
    await save({});
    assert.ok(!(await getDoc(doc(db, 'userGears', UID))).exists());
    await save({ creates: [toNewGear({ name: 'First' })] });
    const [{ id }] = await getAllGears();
    assert.equal((await getGear(id)).name, 'First');
});

test('returns the ids of the new gears', async () => {
    const [id] = await save({ creates: [toNewGear({ name: 'First' })] });
    assert.equal((await getGear(id)).name, 'First');
});

test('a new photo replaces the imported image', async () => {
    await addGears({ a: { imgUrl: { sm: 'x', lg: 'y' } } });
    await save({ updates: [{ id: 'a', gearData: { photo } }] });
    const gear = await getGear('a');
    assert.deepEqual(gear.photo, photo);
    assert.ok(!('imgUrl' in gear));
});

test('without userGears, only the gear is updated and deleted', async () => {
    await testEnv.withSecurityRulesDisabled((context) =>
        setDoc(doc(context.firestore(), 'gear', 'a'), toNewGear()),
    );
    await save({ updates: [{ id: 'a', gearData: { weight: 5 } }] });
    assert.equal((await getDoc(doc(db, 'gear', 'a'))).data().weight, 5);
    // earlier versions build it again from all gears
    assert.ok(!(await getDoc(doc(db, 'userGears', UID))).exists());

    await deleteGearDocs(db, UID, 'a');
    assert.deepEqual(await getAllGears(), []);
});

test('deleting removes the gear in both places', async () => {
    await addGears({ a: {}, b: {} });
    await deleteGearDocs(db, UID, 'a');
    assert.deepEqual(
        (await getAllGears()).map(({ id }) => id),
        ['b'],
    );
    const { gears } = (await getDoc(doc(db, 'userGears', UID))).data();
    assert.deepEqual(Object.keys(gears), ['b']);
});

test('deleting a gear which is gone removes what is left of it', async () => {
    await addGears({ a: {}, b: {} });
    await testEnv.withSecurityRulesDisabled((context) =>
        deleteDoc(doc(context.firestore(), 'gear', 'a')),
    );
    await deleteGearDocs(db, UID, 'a');
    const { gears } = (await getDoc(doc(db, 'userGears', UID))).data();
    assert.deepEqual(Object.keys(gears), ['b']);
});
