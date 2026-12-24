import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCsvGearRows, toCsvRows } from '../../utils/csv-gears.ts';
import { normalizeProductUrl } from '../../utils/product-url.ts';

const rules = {
    categories: [
        { id: 'packs', label: '包包' },
        { id: 'c_abc', label: 'Fishing Gear' },
        { id: 'others', label: '未分類' },
    ],
    currencyFractions: { TWD: 0, USD: 2 },
    limit: {
        rows: 3,
        name: 100,
        minWeight: 0,
        maxWeight: 100000,
        weightFractionDigits: 2,
        description: 200,
        brand: 100,
        purchasedFrom: 100,
        productUrl: 2048,
        privateNote: 200,
    },
    isValidDate: (value) => /^\d{4}-\d{2}-\d{2}$/.test(value),
    normalizeProductUrl,
};

const row = (category, ...rest) => [
    `gear ${category} ${rest.join('')}`,
    '100',
    category,
    '',
    '',
    '',
    '',
    ...rest,
];

test('categories are matched by the name shown, not by their code', () => {
    const { gears } = parseCsvGearRows(
        [row(' 包包 '), row('fishing gear'), row('packs')],
        rules,
    );
    assert.deepEqual(
        gears.map(({ category }) => category),
        ['packs', 'c_abc', 'others'],
    );
});

test('a file of the old template, without the new columns, still imports', () => {
    const { gears, invalidRows } = parseCsvGearRows(
        [['Tent', '1200', '', 'note', 'usd', '60.555', '2021-08-22']],
        rules,
    );
    assert.equal(invalidRows.length, 0);
    assert.equal(gears[0].price, 60.56);
    assert.equal(gears[0].currency, 'USD');
    assert.equal(gears[0].brand, undefined);
});

test('the new columns are read', () => {
    const { gears } = parseCsvGearRows(
        [row('包包', ' Acme ', 'shop', 'example.com/a', 'secret')],
        rules,
    );
    assert.equal(gears[0].brand, 'Acme');
    assert.equal(gears[0].purchasedFrom, 'shop');
    assert.equal(gears[0].productUrl, 'https://example.com/a');
    assert.equal(gears[0].privateNote, 'secret');
});

test('Excel cells are read like CSV cells', () => {
    const [row] = toCsvRows([
        ['Tent', 800, null, '', 'TWD', 100, new Date(Date.UTC(2026, 0, 15))],
    ]);
    assert.deepEqual(row, ['Tent', '800', '', '', 'TWD', '100', '2026-01-15']);
    assert.equal(toCsvRows([['Tent']])[0].length, 7);
});

test('only the name is required', () => {
    const { gears } = parseCsvGearRows(
        [['Tent', '', '', '', '', '', '']],
        rules,
    );
    assert.equal(gears[0].weight, 0);
});

test('invalid rows are reported with their place, empty lines are skipped', () => {
    const { gears, invalidRows } = parseCsvGearRows(
        [
            ['a', '1', '', '', '', '', ''],
            [''],
            ['a', '1', '', '', '', '', ''],
            ['b', 'x', '', '', '', '', ''],
            ['c', '1', '', '', '', '5', ''],
            ['d', '1', '', '', '', '', '', '', '', 'javascript:alert(1)'],
            ['e', '1'],
        ],
        rules,
    );
    assert.equal(gears.length, 1);
    assert.deepEqual(
        invalidRows.map(({ index, reason }) => [index, reason]),
        [
            [2, 'NAME_EXISTS'],
            [3, 'WEIGHT'],
            [4, 'PRICE_WITHOUT_CURRENCY'],
            [5, 'PRODUCT_URL'],
            [6, 'ROW_LENGTH'],
        ],
    );
});

test('rows past the limit are not imported', () => {
    const { gears, invalidRows } = parseCsvGearRows(
        [row('1'), row('2'), row('3'), row('4')],
        rules,
    );
    assert.equal(gears.length, 3);
    assert.equal(invalidRows[0].reason, 'LIMIT');
});
