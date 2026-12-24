import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    applyCategoryChange,
    getFreeGearCategoryColors,
    isCategoryListChanged,
    isCategoryNameTaken,
} from '../../utils/category-changes.ts';
import {
    GEAR_CATEGORY_COLORS,
    getDefaultGearCategories,
} from '../../utils/constants/gear-categories.ts';

const LABELS = { packs: 'Packs', tools: 'Tools', others: 'Uncategorized' };
const getLabel = ({ id, name }) => name || LABELS[id] || id;
const [GRAY, ORANGE, BROWN, BLUE] = GEAR_CATEGORY_COLORS;
const packs = { id: 'packs', icon: 'backpack', color: GRAY };
const tools = { id: 'tools', icon: 'hardware', color: ORANGE };
const snow = { id: 'c_snow', name: 'Snow', icon: 'ac_unit', color: BROWN };
const list = [packs, tools, snow];

const apply = (change, latest = list) =>
    applyCategoryChange(latest, change, getLabel);
const update = (category, fields, options = {}, latest = list) =>
    apply(
        { type: 'update', id: category.id, fields, base: category, ...options },
        latest,
    );
const fails = (run, code, details) =>
    assert.throws(run, (error) => {
        assert.equal(error.code, code);
        if (details) assert.deepEqual(error.details, details);
        return true;
    });

test('only the changed fields are replaced', () => {
    const latest = [{ ...packs, color: BLUE }, tools, snow];
    assert.deepEqual(update(packs, { name: 'Bags' }, {}, latest), [
        { ...packs, name: 'Bags', color: BLUE },
        tools,
        snow,
    ]);
    assert.ok(isCategoryListChanged(list, latest));
    assert.ok(!isCategoryListChanged(list, structuredClone(list)));
});

test('going back to the default name removes it', () => {
    const renamed = { ...packs, name: 'Bags' };
    const [result] = update(renamed, { name: undefined }, {}, [renamed, tools]);
    assert.ok(!('name' in result));
});

test('the same field changed elsewhere is a conflict, unless it is equal', () => {
    const latest = [{ ...packs, name: 'Rucksacks' }, tools, snow];
    fails(() => update(packs, { name: 'Bags' }, {}, latest), 'conflict', {
        conflicts: [{ field: 'name', mine: 'Bags', latest: 'Rucksacks' }],
        latest: latest[0],
    });
    assert.deepEqual(update(packs, { name: 'Rucksacks' }, {}, latest), latest);
    // choosing the own one: what is replaced is known now
    assert.equal(
        update(packs, { name: 'Bags' }, { base: latest[0] }, latest)[0].name,
        'Bags',
    );
});

test('a deleted category can not be changed', () => {
    fails(() => update(snow, { name: 'Ice' }, {}, [packs]), 'deleted');
    fails(
        () =>
            apply({ type: 'delete', id: 'c_snow', moveTo: 'others' }, [packs]),
        'deleted',
    );
});

test('names are unique, ignoring case and spaces, also translated ones', () => {
    fails(() => update(snow, { name: ' packs ' }), 'name-taken');
    fails(() => update(snow, { name: 'Uncategorized' }), 'name-taken');
    fails(() => update({ ...packs }, { name: 'SNOW' }), 'name-taken');
    assert.equal(update(snow, { name: 'SNOW' })[2].name, 'SNOW');
    // the default name is free once the category was renamed
    const renamed = [{ ...packs, name: 'Bags' }, tools, snow];
    assert.equal(update(snow, { name: 'Packs' }, {}, renamed)[2].name, 'Packs');
    assert.ok(isCategoryNameTaken(list, 'tools', getLabel));
    assert.ok(!isCategoryNameTaken(list, 'tools', getLabel, 'tools'));
});

test('a used color is swapped with the category the user saw', () => {
    const swapped = update(packs, { color: ORANGE }, { swapWith: 'tools' });
    assert.deepEqual(swapped, [
        { ...packs, color: ORANGE },
        { ...tools, color: GRAY },
        snow,
    ]);
    // undo
    assert.deepEqual(
        update(swapped[0], { color: GRAY }, { swapWith: 'tools' }, swapped),
        list,
    );
    fails(() => update(packs, { color: ORANGE }), 'color-taken', { by: tools });
    fails(
        () => update(packs, { color: ORANGE }, { swapWith: 'c_snow' }),
        'color-taken',
    );
    // it became free meanwhile
    assert.deepEqual(
        update(packs, { color: ORANGE }, { swapWith: 'tools' }, [packs, snow]),
        [{ ...packs, color: ORANGE }, snow],
    );
});

test('creating needs room, a free name and a free color', () => {
    const ice = { id: 'c_ice', name: 'Ice', icon: 'ac_unit', color: BLUE };
    const create = (category, latest) =>
        apply({ type: 'create', category }, latest);
    assert.deepEqual(create(ice), [...list, ice]);
    fails(() => create({ ...ice, name: 'snow' }), 'name-taken');
    fails(() => create({ ...ice, color: GRAY }), 'color-taken', { by: packs });
    const full = GEAR_CATEGORY_COLORS.map((color, i) => ({
        id: `c_${i}`,
        name: `n${i}`,
        icon: 'atr',
        color,
    }));
    fails(() => create(ice, full), 'limit');
    assert.deepEqual(getFreeGearCategoryColors(full), []);
    assert.equal(
        getFreeGearCategoryColors(getDefaultGearCategories()).length,
        4,
    );
});

test('sorting keeps categories added elsewhere, and skips deleted ones', () => {
    const ids = ['c_snow', 'gone', 'packs'];
    assert.deepEqual(apply({ type: 'reorder', ids }), [snow, packs, tools]);
});

test('deleting needs an existing category to move the gears to', () => {
    const remove = (moveTo) => apply({ type: 'delete', id: 'tools', moveTo });
    assert.deepEqual(remove('others'), [packs, snow]);
    assert.deepEqual(remove('packs'), [packs, snow]);
    fails(() => remove('gone'), 'target-deleted');
    fails(() => remove('tools'), 'target-deleted');
});

test('restoring puts it back in place, with another color if it was taken', () => {
    const restore = (latest) =>
        apply({ type: 'restore', category: tools, index: 1 }, latest);
    assert.deepEqual(restore([packs, snow]), list);
    assert.deepEqual(restore(list), list);
    const [, restored] = restore([packs, { ...snow, color: ORANGE }]);
    assert.equal(restored.color, BROWN);
    fails(() => restore([{ ...packs, name: 'Tools' }]), 'name-taken');
});

test('categories without a color never conflict on it', () => {
    const food = { id: 'food', name: 'Food', icon: 'restaurant' };
    const fuel = { id: 'fuel', name: 'Fuel', icon: 'candle' };
    const drinks = { id: 'c_drinks', name: 'Drinks', icon: 'coffee' };
    const consumables = [food, fuel];
    assert.deepEqual(apply({ type: 'create', category: drinks }, consumables), [
        food,
        fuel,
        drinks,
    ]);
    assert.deepEqual(update(fuel, { icon: 'egg' }, {}, consumables), [
        food,
        { ...fuel, icon: 'egg' },
    ]);
    assert.deepEqual(
        apply({ type: 'restore', category: food, index: 0 }, [fuel, drinks]),
        [food, fuel, drinks],
    );
});
