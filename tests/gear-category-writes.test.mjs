// Saving gear categories against the emulator and the real rules.
// Usage: npm run test:rules
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
    doc,
    getDoc,
    setDoc,
    setLogLevel,
    writeBatch,
} from 'firebase/firestore';
import { saveGearCategoryChange } from '../utils/save-gear-category-change.ts';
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

const save = (change, restoredGears) =>
    saveGearCategoryChange({
        db,
        userId: UID,
        change,
        getLabel,
        restoredGears,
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
        const { movedGearIds } = await save({
            type: 'delete',
            id: 'tools',
            moveTo: 'others',
        });
        assert.equal(movedGearIds.length, 100);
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
            { ids: movedGearIds, movedTo: 'others' },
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
                assert.equal(error.code, 'too-many-gears');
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
