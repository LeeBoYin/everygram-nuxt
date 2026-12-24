import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import {
    CONSUMABLE_CATEGORIES,
    CONSUMABLE_CATEGORY_ICONS,
    CONSUMABLE_CATEGORY_KEYS,
} from '../../utils/constants/consumable-categories.ts';
import { getCategoryIconName } from '../../utils/category-icon.ts';

const read = (path) =>
    readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('there are 31 icons without duplicates, with the default ones', () => {
    assert.equal(CONSUMABLE_CATEGORY_ICONS.length, 31);
    assert.equal(new Set(CONSUMABLE_CATEGORY_ICONS).size, 31);
    for (const key of CONSUMABLE_CATEGORY_KEYS) {
        assert.equal(
            CONSUMABLE_CATEGORY_ICONS.includes(CONSUMABLE_CATEGORIES[key].icon),
            key !== 'others',
        );
    }
});

test('every icon is listed for bundling and exists in the icon set', () => {
    const source = read('utils/category-icon.ts');
    const { icons, aliases } = createRequire(import.meta.url)(
        '@iconify-json/material-symbols-light/icons.json',
    );
    for (const icon of CONSUMABLE_CATEGORY_ICONS) {
        const name = getCategoryIconName(icon);
        assert.ok(source.includes(`'${name}'`), `${name} is not bundled`);
        const key = name.replace('i-material-symbols-light-', '');
        assert.ok(icons[key] ?? aliases[key], `${name} does not exist`);
    }
});

test('firestore.rules accept the same icons', () => {
    const [, icons] = read('firestore.rules').match(
        /\.matches\('\^\((restaurant\|[a-z_|]+)\) /,
    );
    assert.deepEqual(
        icons.split('|').sort(),
        [...CONSUMABLE_CATEGORY_ICONS].sort(),
    );
});
