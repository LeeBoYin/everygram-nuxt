// Saving gear and consumable categories against the emulator and the real rules.
// Usage: npm run test:rules
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
    deleteDoc,
    doc,
    getDoc,
    setDoc,
    setLogLevel,
    updateDoc,
    writeBatch,
} from 'firebase/firestore';
import {
    getTripIdOfMoved,
    saveConsumableCategoryChange,
    saveGearCategoryChange,
} from '../utils/save-category-change.ts';
import { resolveConsumableCategories } from '../utils/constants/consumable-categories.ts';
import { getDefaultGearCategories } from '../utils/constants/gear-categories.ts';

const UID = 'writer';
const SNOW = 'c_aB3dE6gH9jK2mN5pQ8rS';
const snow = { id: SNOW, name: 'Snow', icon: 'ac_unit', color: '#3F8580' };
const defaults = getDefaultGearCategories();
const getLabel = ({ id, name }) => name || id;

let testEnv;
let db;
before(async () => {
    setLogLevel('error');
    testEnv = await initializeTestEnvironment({
        // not the project of the other files, which clear it while this runs
        projectId: 'demo-everygram-categories',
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

const save = (change, restored) =>
    saveGearCategoryChange({
        db,
        userId: UID,
        change,
        getLabel,
        restored,
    });
const read = async (path) => (await getDoc(doc(db, path))).data();
const readList = async () =>
    (await read(`userMeta/${UID}`))?.gearCategories?.list;
const seedGears = async (count, fields = () => ({})) => {
    const gears = {};
    const batch = writeBatch(db);
    for (let i = 0; i < count; i++) {
        const gear = {
            name: `g${i}`,
            weight: 1,
            category: 'tools',
            role: { [UID]: 'owner' },
            ...fields(i),
        };
        batch.set(doc(db, `gear/g${i}`), gear);
        gears[`g${i}`] = { ...gear, id: `g${i}` };
    }
    batch.set(doc(db, `userGears/${UID}`), { gears });
    await batch.commit();
};
const countIn = async (category) =>
    Object.values((await read(`userGears/${UID}`)).gears).filter(
        (gear) => gear.category === category,
    ).length;

describe('saving gear categories', () => {
    test('the first change saves the default categories with it', async () => {
        await setDoc(doc(db, `userMeta/${UID}`), { userId: UID, locale: 'en' });
        await save({ type: 'create', category: snow });
        const userMeta = await read(`userMeta/${UID}`);
        assert.deepEqual(userMeta.gearCategories.list, [...defaults, snow]);
        assert.equal(userMeta.locale, 'en');
    });

    test('changes made at the same time are both kept', async () => {
        const update = (id, name) =>
            save({
                type: 'update',
                id,
                fields: { name },
                base: defaults.find((category) => category.id === id),
            });
        await Promise.all([update('packs', 'Bags'), update('tools', 'Kit')]);
        const names = (await readList()).flatMap(({ name }) => name ?? []);
        assert.deepEqual(names.sort(), ['Bags', 'Kit']);
    });

    test('deleting moves 100 gears, and undoing brings them back', async () => {
        await seedGears(100, (i) => ({
            ...(i < 30 && { isArchived: true }),
            ...(i === 40 && { isForOneTrip: true }),
        }));
        const { movedIds } = await save({
            type: 'delete',
            id: 'tools',
            moveTo: 'others',
        });
        assert.equal(movedIds.length, 100);
        assert.equal(await countIn('others'), 100);
        const gear = await read('gear/g0');
        const { gearCategories } = await read(`userMeta/${UID}`);
        assert.equal(gear.category, 'others');
        // the functions rely on the same time
        assert.ok(gear.updated.isEqual(gearCategories.updated));
        assert.equal(gearCategories.list.length, 9);

        // moved by the user meanwhile: stays there
        await seedGears(100, (i) => ({
            category: i === 5 ? 'packs' : 'others',
        }));
        const index = defaults.findIndex(({ id }) => id === 'tools');
        await save(
            { type: 'restore', category: defaults[index], index },
            { ids: movedIds, movedTo: 'others' },
        );
        assert.deepEqual(await readList(), defaults);
        assert.equal(await countIn('tools'), 99);
        assert.equal((await read('gear/g5')).category, 'packs');
        assert.equal((await read('gear/g6')).category, 'tools');
    });

    test('101 gears are too many, and nothing changes', async () => {
        await seedGears(101, (i) => (i < 30 ? { isArchived: true } : {}));
        await assert.rejects(
            save({ type: 'delete', id: 'tools', moveTo: 'packs' }),
            (error) => {
                assert.equal(error.code, 'too-many-items');
                assert.deepEqual(error.details, { total: 101, archived: 30 });
                return true;
            },
        );
        assert.equal(await countIn('tools'), 101);
        assert.equal(await readList(), undefined);
    });

    test('a gear left over in userGears does not stop deleting', async () => {
        await seedGears(2);
        await testEnv.withSecurityRulesDisabled((context) =>
            context.firestore().doc('gear/g1').delete(),
        );
        await save({ type: 'delete', id: 'tools', moveTo: 'packs' });
        assert.equal(await countIn('packs'), 2);
        assert.equal((await read('gear/g0')).category, 'packs');
    });
});

describe('saving consumable categories', () => {
    const SNACKS = 'c_aB3dE6gH9jK2mN5pQ8rT';
    const snacks = { id: SNACKS, name: 'Snacks', icon: 'cookie' };
    const consumableDefaults = resolveConsumableCategories();
    const food = consumableDefaults[0];
    const saveConsumables = (change, tripIds = [], restored) =>
        saveConsumableCategoryChange({
            db,
            userId: UID,
            change,
            getLabel,
            restored,
            tripIds,
        });
    const readConsumableList = async () =>
        (await read(`userMeta/${UID}`))?.consumableCategories?.list;
    const updated = new Date('2026-01-01');
    // `count` consumables in each trip
    const seedTrips = async (tripCount, count, category = () => 'food') => {
        const batch = writeBatch(db);
        const ids = Array.from({ length: tripCount }, (_, i) => `t${i}`);
        ids.forEach((id, i) =>
            batch.set(doc(db, `trip/${id}`), {
                title: id,
                role: { [UID]: 'owner' },
                updated,
                consumables: Object.fromEntries(
                    Array.from({ length: count }, (_, j) => [
                        `a-${j}`,
                        {
                            id: `a-${j}`,
                            name: 'n',
                            weight: 5,
                            category: category(i, j),
                        },
                    ]),
                ),
            }),
        );
        await batch.commit();
        return ids;
    };
    const categoriesOf = async (id) =>
        Object.values((await read(`trip/${id}`)).consumables)
            .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
            .map(({ category }) => category);

    test('the lists of gears and of consumables are independent', async () => {
        await save({ type: 'create', category: snow });
        await saveConsumables({
            type: 'create',
            category: { ...snacks, name: 'Snow' },
        });
        assert.deepEqual(await readList(), [...defaults, snow]);
        assert.deepEqual(await readConsumableList(), [
            ...consumableDefaults,
            { ...snacks, name: 'Snow' },
        ]);
    });

    test('deleting moves consumables of 100 trips, and undoing brings them back', async () => {
        const ids = await seedTrips(100, 2, (i, j) => (j ? 'fuel' : 'food'));
        const { movedIds } = await saveConsumables(
            { type: 'delete', id: 'food', moveTo: 'drinks' },
            ids,
        );
        assert.equal(movedIds.length, 100);
        assert.deepEqual(await categoriesOf('t99'), ['drinks', 'fuel']);
        const trip = await read('trip/t0');
        // the functions rely on it
        assert.equal(trip.updated.toMillis(), updated.getTime());
        assert.equal(trip.consumables['a-0'].weight, 5);
        assert.equal((await readConsumableList()).length, 5);

        // moved by the user meanwhile: stays there. A deleted trip is skipped.
        await updateDoc(doc(db, 'trip/t1'), {
            'consumables.a-0.category': 'medical',
        });
        await deleteDoc(doc(db, 'trip/t2'));
        await saveConsumables(
            { type: 'restore', category: food, index: 0 },
            movedIds.map(getTripIdOfMoved),
            { ids: movedIds, movedTo: 'drinks' },
        );
        assert.deepEqual(await readConsumableList(), consumableDefaults);
        assert.deepEqual(await categoriesOf('t0'), ['food', 'fuel']);
        assert.deepEqual(await categoriesOf('t1'), ['medical', 'fuel']);
    });

    test('101 consumables are too many, and nothing changes', async () => {
        const ids = await seedTrips(2, 51, (i, j) =>
            i === 1 && j === 0 ? 'fuel' : 'food',
        );
        await assert.rejects(
            saveConsumables(
                { type: 'delete', id: 'food', moveTo: 'others' },
                ids,
            ),
            (error) => {
                assert.equal(error.code, 'too-many-items');
                assert.deepEqual(error.details, { total: 101, trips: 2 });
                return true;
            },
        );
        assert.deepEqual(await categoriesOf('t1'), [
            'fuel',
            ...Array.from({ length: 50 }, () => 'food'),
        ]);
        assert.equal(await readConsumableList(), undefined);
    });
});
