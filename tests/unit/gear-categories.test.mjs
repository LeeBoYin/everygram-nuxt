import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import {
    GEAR_CATEGORIES,
    GEAR_CATEGORY_COLORS,
    GEAR_CATEGORY_ICONS,
    GEAR_CATEGORY_LIMIT,
    findGearCategory,
    getDefaultGearCategories,
    isCustomGearCategoryId,
    resolveGearCategories,
} from '../../utils/constants/gear-categories.ts';
import { getCategoryIconName } from '../../utils/category-icon.ts';

const read = (path) =>
    readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const CUSTOM_ID = 'c_aB3dE6gH9jK2mN5pQ8rS';

test('there is one color per category, and 49 icons, without duplicates', () => {
    assert.equal(GEAR_CATEGORY_COLORS.length, GEAR_CATEGORY_LIMIT);
    assert.equal(new Set(GEAR_CATEGORY_COLORS).size, GEAR_CATEGORY_LIMIT);
    assert.ok(!GEAR_CATEGORY_COLORS.includes(GEAR_CATEGORIES.others.color));
    assert.equal(GEAR_CATEGORY_ICONS.length, 49);
    assert.equal(new Set(GEAR_CATEGORY_ICONS).size, 49);
});

test('every icon is listed for bundling and exists in the icon set', () => {
    const source = read('utils/category-icon.ts');
    const { icons, aliases } = createRequire(import.meta.url)(
        '@iconify-json/material-symbols-light/icons.json',
    );
    for (const icon of GEAR_CATEGORY_ICONS) {
        const name = getCategoryIconName(icon);
        assert.ok(source.includes(`'${name}'`), `${name} is not bundled`);
        const key = name.replace('i-material-symbols-light-', '');
        assert.ok(icons[key] ?? aliases[key], `${name} does not exist`);
    }
});

test('firestore.rules accept the same colors and icons', () => {
    const rules = read('firestore.rules');
    const [, colors, icons] = rules.match(
        /\.matches\('\^\((#[^)]+)\) \(([a-z_|]+)\) /,
    );
    assert.deepEqual(
        colors.split('|').sort(),
        [...GEAR_CATEGORY_COLORS].sort(),
    );
    assert.deepEqual(icons.split('|').sort(), [...GEAR_CATEGORY_ICONS].sort());
});

test('a missing list means the 10 default categories, an empty one none', () => {
    const defaults = getDefaultGearCategories();
    assert.equal(defaults.length, 10);
    assert.equal(findGearCategory(defaults, 'others'), undefined);
    assert.ok(defaults.every((category) => !('name' in category)));
    assert.deepEqual(resolveGearCategories(undefined), defaults);
    assert.deepEqual(resolveGearCategories(null), defaults);
    assert.deepEqual(resolveGearCategories([]), []);
});

test('deleted and unknown ids are not found', () => {
    const list = [
        { id: CUSTOM_ID, name: 'Ice', icon: 'ac_unit', color: '#3F8580' },
    ];
    assert.equal(findGearCategory(list, CUSTOM_ID), list[0]);
    for (const id of ['packs', 'constructor', undefined, null]) {
        assert.equal(findGearCategory(list, id), undefined);
    }
});

test('custom ids are `c_` and 20 letters or digits', () => {
    assert.ok(isCustomGearCategoryId(CUSTOM_ID));
    for (const id of ['packs', 'c_abcdefgh', `${CUSTOM_ID}x`, 1, undefined]) {
        assert.ok(!isCustomGearCategoryId(id));
    }
});
