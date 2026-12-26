// Importing gears with one callable. Usage: npm run test:functions
import assert from 'node:assert/strict';
import { before, beforeEach, describe, test } from 'node:test';
import { invalidGearValues, validGear } from '../gear-cases.mjs';
import * as emulator from '../callable-helpers.mjs';

const { call, openWithoutTriggers, require, signUp } = emulator;
const { db, read } = openWithoutTriggers('demo-everygram-import');
const { importGears } = require('./lib/utils/import-gears');
const { Timestamp } = require('firebase-admin/firestore');

const OWNER = 'owner';

const photo = { url: 'https://example.com/a.jpg', fileName: 'a.jpg' };

const newGear = { name: 'Gear', weight: 100, category: 'others' };

describe('saving imported gears', { timeout: 120_000 }, () => {
    const save = (data) =>
        importGears({ userId: OWNER, creates: [], updates: [], ...data });
    const update = (id, gearData) => save({ updates: [{ id, gearData }] });
    const addGear = async (id, fields = {}, uid = OWNER) => {
        const gear = { ...newGear, role: { [uid]: 'owner' }, ...fields };
        await db.doc(`gear/${id}`).set(gear);
        await db
            .doc(`userGears/${uid}`)
            .set({ gears: { [id]: { ...gear, id } } }, { merge: true });
    };
    /** The gear, which has to be the same in both places */
    const getGear = async (id) => {
        const gear = await read(`gear/${id}`);
        const { gears } = await read(`userGears/${OWNER}`);
        assert.deepEqual(gears[id], { ...gear, id });
        return gear;
    };
    const countGears = async () =>
        (
            await db
                .collection('gear')
                .where(`role.${OWNER}`, '==', 'owner')
                .count()
                .get()
        ).data().count;

    beforeEach(async () => {
        const { docs } = await db.collection('gear').get();
        await Promise.all([
            ...docs.map(({ ref }) => ref.delete()),
            db.doc(`userGears/${OWNER}`).delete(),
        ]);
    });

    test('200 gears at once, with every field', async () => {
        const batch = db.batch();
        const gears = {};
        for (let i = 0; i < 100; i++) {
            const gear = { ...newGear, role: { [OWNER]: 'owner' }, photo };
            batch.set(db.doc(`gear/u${i}`), gear);
            gears[`u${i}`] = { ...gear, id: `u${i}` };
        }
        batch.set(db.doc(`userGears/${OWNER}`), { gears });
        await batch.commit();
        const gearData = {
            ...validGear,
            isArchived: true,
            archived: Timestamp.fromMillis(5000),
            archiveReason: 'other',
        };
        const toItems = (prefix) =>
            Array.from({ length: 100 }, (_, i) => ({
                id: `${prefix}${i}`,
                gearData,
            }));
        await save({
            creates: toItems('c'),
            updates: toItems('u'),
        });
        assert.equal(await countGears(), 200);
        const created = await getGear('c99');
        assert.equal(created.archived.toMillis(), 5000);
        assert.ok(created.created);
        assert.deepEqual(created.role, { [OWNER]: 'owner' });
        assert.deepEqual((await getGear('u99')).photo, photo);
    });

    test('trying again adds nothing twice', async () => {
        const creates = [{ id: 'a', gearData: newGear }];
        await save({ creates });
        const before = await getGear('a');
        await save({
            creates: [...creates, { id: 'b', gearData: newGear }],
        });
        assert.deepEqual(await getGear('a'), before);
        assert.equal(await countGears(), 2);
    });

    test('an update only touches its own fields', async () => {
        await addGear('a', {
            description: 'old',
            privateNote: 'keep',
            brand: { custom: 'Acme' },
        });
        await addGear('b');
        await update('a', {
            weight: 305,
            description: undefined,
            brand: { key: 'osprey' },
        });
        const { updated, ...gear } = await getGear('a');
        assert.ok(updated);
        assert.deepEqual(gear, {
            ...newGear,
            weight: 305,
            privateNote: 'keep',
            // replaced, not mixed with the old one
            brand: { key: 'osprey' },
            role: { [OWNER]: 'owner' },
        });
        assert.equal((await getGear('b')).updated, undefined);
    });

    test('archiving sets the date, and taking it back leaves nothing', async () => {
        await addGear('a');
        await update('a', { isArchived: true, archiveNote: 'x' });
        const { archived } = await getGear('a');
        assert.ok(Date.now() - archived.toMillis() < 60_000);
        await update('a', { isArchived: false });
        const gear = await getGear('a');
        for (const field of ['isArchived', 'archived', 'archiveNote']) {
            assert.ok(!(field in gear), field);
        }
    });

    test('a gear which userGears lacks is only updated in gear', async () => {
        await addGear('a');
        await db.doc(`userGears/${OWNER}`).set({ gears: {} });
        await update('a', { weight: 5 });
        assert.equal((await read('gear/a')).weight, 5);
        assert.deepEqual(await read(`userGears/${OWNER}`), { gears: {} });
    });
});

describe('importGears', { timeout: 120_000 }, () => {
    let owner;
    let stranger;
    const save = (data, user = owner) =>
        call(
            'importGears',
            { creates: [], updates: [], clientVersion: 1, ...data },
            user,
        );
    before(async () => {
        [owner, stranger] = await Promise.all([signUp(), signUp()]);
    });

    test('refuses calls that are not allowed, and writes nothing', async () => {
        await emulator.db.doc('gear/theirs').set({
            ...newGear,
            role: { [stranger.uid]: 'owner' },
        });
        const creates = [{ id: 'a', gearData: newGear }];
        const many = Array.from({ length: 201 }, (_, i) => ({
            id: `g${i}`,
            gearData: newGear,
        }));
        const cases = [
            [{ creates }, { ...owner, appCheck: false }, 'UNAUTHENTICATED'],
            [{ creates }, {}, 'UNAUTHENTICATED'],
            [{ creates, clientVersion: 0 }, owner, 'FAILED_PRECONDITION'],
            [{ creates: [] }, owner, 'INVALID_ARGUMENT'],
            [{ creates: many }, owner, 'INVALID_ARGUMENT'],
            [{ creates: [...creates, ...creates] }, owner, 'INVALID_ARGUMENT'],
            [
                { creates: [{ ...creates[0], id: 'a/b' }] },
                owner,
                'INVALID_ARGUMENT',
            ],
            // of someone else
            [
                { creates: [{ ...creates[0], id: 'theirs' }] },
                owner,
                'NOT_FOUND',
            ],
            [
                {
                    creates,
                    updates: [{ id: 'theirs', gearData: { weight: 5 } }],
                },
                owner,
                'NOT_FOUND',
            ],
            [
                { creates, updates: [{ id: 'gone', gearData: { weight: 5 } }] },
                owner,
                'NOT_FOUND',
            ],
        ];
        for (const [input, user, status] of cases) {
            const { error } = await save(input, user);
            assert.equal(error?.status, status, JSON.stringify(input));
        }
        assert.equal(await emulator.read('gear/a'), undefined);
        assert.equal((await emulator.read('gear/theirs')).weight, 100);
    });

    test('refuses the fields firestore.rules refuse', async () => {
        const invalid = {
            ...invalidGearValues,
            'a role': { role: { [stranger.uid]: 'owner' } },
            'a photo': { photo },
            'a time as text': { archived: '2026-01-01' },
            'no name': { name: null },
        };
        for (const [label, fields] of Object.entries(invalid)) {
            // JSON turns NaN into null, which removes an optional field
            if (Object.values(fields).some(Number.isNaN)) continue;
            const { error } = await save({
                creates: [{ id: 'b', gearData: { ...newGear, ...fields } }],
            });
            assert.equal(error?.status, 'INVALID_ARGUMENT', label);
            const updating = await save({
                updates: [{ id: 'b', gearData: fields }],
            });
            assert.equal(updating.error?.status, 'INVALID_ARGUMENT', label);
        }
    });

    test('saves the gears of the caller', async () => {
        const gearData = { ...validGear, isArchived: true, archived: 5000 };
        const { result } = await save({ creates: [{ id: 'ig1', gearData }] });
        assert.deepEqual(result, { created: 1, updated: 0 });
        const gear = await emulator.read('gear/ig1');
        const { created, archived, role, ...fields } = gear;
        assert.deepEqual(fields, { ...validGear, isArchived: true });
        assert.equal(archived.toMillis(), 5000);
        assert.deepEqual(role, { [owner.uid]: 'owner' });
        assert.ok(created);

        // null stands for a field to remove
        await save({
            updates: [{ id: 'ig1', gearData: { weight: 5, brand: null } }],
        });
        const updated = await emulator.read('gear/ig1');
        assert.equal(updated.weight, 5);
        assert.ok(!('brand' in updated));
    });
});
