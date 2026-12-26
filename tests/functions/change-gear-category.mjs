// Deleting a gear category with one callable. Usage: npm run test:functions
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { getDefaultGearCategories } from '../../utils/constants/gear-categories.ts';
import * as emulator from '../callable-helpers.mjs';

const { call, openWithoutTriggers, require, signUp } = emulator;
const { db, read } = openWithoutTriggers('demo-everygram-gear-category');
const {
    saveGearCategoryChange,
} = require('./lib/utils/save-gear-category-change');

const defaults = getDefaultGearCategories();
const SNOW = {
    id: 'c_aB3dE6gH9jK2mN5pQ8rS',
    name: 'Snow',
    icon: 'ac_unit',
    color: '#3F8580',
};

const OWNER = 'owner';

describe('saving a change which moves gears', { timeout: 120_000 }, () => {
    const save = (options) =>
        saveGearCategoryChange({
            userId: OWNER,
            getLabel: ({ id, name }) => name || id,
            ...options,
        });
    const remove = (id, moveTo) =>
        save({ change: { type: 'delete', id, moveTo } });
    const restore = (category, ids, movedTo) =>
        save({
            change: { type: 'restore', category, index: 1 },
            restored: { ids, movedTo },
        });
    const readList = async () =>
        (await read(`userMeta/${OWNER}`))?.gearCategories?.list;

    const seedGears = async (count, fields = () => ({})) => {
        const batch = db.batch();
        const gears = {};
        for (let i = 0; i < count; i++) {
            const gear = {
                name: `g${i}`,
                weight: 1,
                category: 'tools',
                role: { [OWNER]: 'owner' },
                ...fields(i),
            };
            batch.set(db.doc(`gear/cgc${i}`), gear);
            gears[`cgc${i}`] = { ...gear, id: `cgc${i}` };
        }
        batch.set(db.doc(`userGears/${OWNER}`), { gears });
        await batch.commit();
    };
    /** In both places */
    const countIn = async (category) => {
        const { docs } = await db
            .collection('gear')
            .where(`role.${OWNER}`, '==', 'owner')
            .where('category', '==', category)
            .get();
        const { gears } = await read(`userGears/${OWNER}`);
        assert.equal(
            Object.values(gears).filter((gear) => gear.category === category)
                .length,
            docs.length,
        );
        return docs.length;
    };

    beforeEach(async () => {
        const { docs } = await db.collection('gear').get();
        await Promise.all([
            ...docs.map(({ ref }) => ref.delete()),
            db.doc(`userMeta/${OWNER}`).delete(),
            db.doc(`userGears/${OWNER}`).delete(),
        ]);
    });

    test('deleting moves 100 gears, and undoing brings them back', async () => {
        await seedGears(100, (i) => ({
            ...(i < 30 && { isArchived: true }),
            ...(i === 40 && { isForOneTrip: true }),
        }));
        await db.doc('gear/theirs').set({
            name: 'x',
            category: 'tools',
            role: { stranger: 'owner' },
        });
        const result = await remove('tools', 'others');
        assert.equal(result.movedIds.length, 100);
        assert.deepEqual(result.latest, defaults);
        assert.equal(result.list.length, 9);
        assert.deepEqual(await readList(), result.list);
        assert.equal(await countIn('others'), 100);
        const { gearCategories } = await read(`userMeta/${OWNER}`);
        // the triggers rely on the same time
        assert.ok(
            (await read('gear/cgc0')).updated.isEqual(gearCategories.updated),
        );

        // moved by the user meanwhile: stays there
        await db.doc('gear/cgc5').update({ category: 'packs' });
        await db
            .doc(`userGears/${OWNER}`)
            .update({ 'gears.cgc5.category': 'packs' });
        const tools = defaults.find(({ id }) => id === 'tools');
        const undone = await restore(
            tools,
            [...result.movedIds.slice(1), 'theirs'],
            'others',
        );
        assert.equal(undone.list[1].id, 'tools');
        assert.equal(await countIn('others'), 1);
        assert.equal(await countIn('packs'), 1);
        assert.equal((await read('gear/theirs')).updated, undefined);
    });

    test('101 gears are too many, and nothing changes', async () => {
        await seedGears(101, (i) => (i < 30 ? { isArchived: true } : {}));
        await assert.rejects(remove('tools', 'packs'), {
            code: 'too-many-items',
            details: { total: 101, archived: 30 },
        });
        assert.equal(await countIn('tools'), 101);
        assert.equal(await readList(), undefined);
    });

    test('deleting twice, or into a deleted category, says so', async () => {
        await remove('tools', 'others');
        await assert.rejects(remove('tools', 'others'), { code: 'deleted' });
        await assert.rejects(remove('packs', 'tools'), {
            code: 'target-deleted',
        });
    });

    test('works without userGears, and with gears it lacks', async () => {
        await seedGears(2);
        await db.doc(`userGears/${OWNER}`).delete();
        await remove('tools', 'packs');
        assert.equal((await read('gear/cgc0')).category, 'packs');
        assert.equal(await read(`userGears/${OWNER}`), undefined);

        await db.doc(`userGears/${OWNER}`).set({ gears: {} });
        await remove('packs', 'others');
        assert.deepEqual(await read(`userGears/${OWNER}`), { gears: {} });
    });
});

describe('changeGearCategory', { timeout: 120_000 }, () => {
    let owner;
    const change = (data, user = owner) =>
        call('changeGearCategory', { clientVersion: 1, ...data }, user);
    const readUserMeta = () => emulator.read(`userMeta/${owner.uid}`);

    before(async () => {
        owner = await signUp();
    });
    // `onUserMetaWritten` waits 10 seconds, and other tests would wait for it
    after(() => sleep(11_000));

    test('refuses calls that are not allowed, and writes nothing', async () => {
        const data = {
            change: { type: 'delete', id: 'tools', moveTo: 'packs' },
        };
        const restoring = {
            change: { type: 'restore', category: SNOW, index: 0 },
            restored: { ids: [], movedTo: 'others' },
        };
        const withCategory = (fields) => ({
            ...restoring,
            change: { ...restoring.change, category: { ...SNOW, ...fields } },
        });
        const cases = [
            [data, { ...owner, appCheck: false }, 'UNAUTHENTICATED'],
            [data, {}, 'UNAUTHENTICATED'],
            [{ ...data, clientVersion: 0 }, owner, 'FAILED_PRECONDITION'],
            ...[
                {},
                { change: { type: 'create', category: SNOW } },
                { change: { type: 'delete', id: 'others', moveTo: 'packs' } },
                { change: { type: 'delete', id: 'tools' } },
                { change: restoring.change },
                withCategory({ color: '#000000' }),
                withCategory({ icon: 'x' }),
                withCategory({ name: 'n'.repeat(21) }),
                withCategory({ name: ' ' }),
                withCategory({ extra: 1 }),
                { ...restoring, restored: { ids: ['a/b'], movedTo: 'packs' } },
            ].map((input) => [input, owner, 'INVALID_ARGUMENT']),
        ];
        for (const [input, user, status] of cases) {
            const { error } = await change(input, user);
            assert.equal(error?.status, status, JSON.stringify(input));
        }
        assert.equal(await readUserMeta(), undefined);
    });

    test('tells what the user has to decide, in their language', async () => {
        const restore = (name, locale) =>
            change({
                change: {
                    type: 'restore',
                    category: { ...SNOW, name },
                    index: 0,
                },
                restored: { ids: [], movedTo: 'others' },
                locale,
            });
        for (const [name, locale] of [
            ['工具配備', 'zh-tw'],
            ['tools', 'en'],
            ['Tools', 'unknown'],
        ]) {
            const { error } = await restore(name, locale);
            assert.equal(error?.status, 'FAILED_PRECONDITION', name);
            assert.deepEqual(error.details, {
                reason: 'category',
                code: 'name-taken',
                details: {},
            });
        }
        assert.equal(await readUserMeta(), undefined);
    });

    test('deletes the category of the caller', async () => {
        await emulator.db.doc('gear/cgc').set({
            name: 'g',
            category: 'tools',
            role: { [owner.uid]: 'owner' },
        });
        const { result } = await change({
            change: { type: 'delete', id: 'tools', moveTo: 'packs' },
        });
        assert.deepEqual(result.movedIds, ['cgc']);
        assert.equal((await emulator.read('gear/cgc')).category, 'packs');
        assert.deepEqual(
            (await readUserMeta()).gearCategories.list,
            result.list,
        );
    });
});
