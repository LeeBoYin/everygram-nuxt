import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import Papa from 'papaparse';
import {
    GEAR_BRANDS,
    resolveGearBrand,
} from '../../utils/constants/gear-brands.ts';
import {
    CSV_GEAR_COLUMNS,
    CSV_TEMPLATE_COLUMNS,
    csvDateToDate,
    decodeCsv,
    parseCsvDate,
    parseCsvGearRows,
    toCsvGearRows,
    toCsvRows,
} from '../../utils/csv-gears.ts';
import { normalizeProductUrl } from '../../utils/product-url.ts';

const LOCALES = ['zh-tw', 'en', 'ja', 'ko'];
const messages = Object.fromEntries(
    LOCALES.map((locale) => [
        locale,
        JSON.parse(
            readFileSync(
                new URL(`../../i18n/locales/${locale}.json`, import.meta.url),
                'utf8',
            ),
        ),
    ]),
);
const COLUMN_KEYS = {
    name: 'LABEL_NAME',
    weight: 'LABEL_WEIGHT',
    category: 'LABEL_CATEGORY',
    description: 'LABEL_DESCRIPTION',
    currency: 'LABEL_CURRENCY',
    price: 'LABEL_PRICE',
    acquiredDate: 'LABEL_ACQUIRED_DATE',
    brand: 'LABEL_BRAND',
    purchasedFrom: 'LABEL_PURCHASED_FROM',
    productUrl: 'LABEL_PRODUCT_URL',
    privateNote: 'LABEL_PRIVATE_NOTE',
    status: 'LABEL_GEAR_STATUS',
    archivedDate: 'LABEL_ARCHIVED_DATE',
    archiveReason: 'LABEL_ARCHIVE_REASON',
    archiveNote: 'LABEL_ARCHIVE_NOTE',
    id: 'LABEL_GEAR_ID',
};
const FISHING = 'c_aB3dE6gH9jK2mN5pQ8rS';
const DEFAULT_CATEGORIES = ['packs', 'cooking', 'tools', 'others'];
const REASONS = [
    'unused',
    'lost',
    'broken',
    'sold',
    'given',
    'trashed',
    'other',
];

const formatBrand = ({ key, custom }) => GEAR_BRANDS[key]?.name ?? custom ?? '';

/** The rules somebody using this language has */
const getRules = (locale = 'zh-tw', renamed = {}) => {
    const translate = (key) =>
        [locale, ...LOCALES.filter((other) => other !== locale)].map(
            (code) => messages[code][key],
        );
    return {
        categories: [
            { id: FISHING, label: 'Fishing Gear' },
            ...DEFAULT_CATEGORIES.map((id) => {
                const aliases = translate(`GEAR_CATEGORY_${id.toUpperCase()}`);
                return { id, label: renamed[id] ?? aliases[0], aliases };
            }),
        ],
        columns: Object.fromEntries(
            Object.entries(COLUMN_KEYS).map(([column, key]) => [
                column,
                [
                    column === 'weight'
                        ? `${messages[locale][key]} (g)`
                        : messages[locale][key],
                    ...translate(key),
                    ...(column === 'name' ? ['Gear Name'] : []),
                ],
            ]),
        ),
        status: {
            active: translate('LABEL_GEAR_STATUS_ACTIVE'),
            archived: translate('INFO_GEAR_ARCHIVED'),
        },
        archiveReasons: Object.fromEntries(
            REASONS.map((reason) => [
                reason,
                translate(`LABEL_ARCHIVE_REASON_${reason.toUpperCase()}`),
            ]),
        ),
        currencyFractions: { TWD: 0, USD: 2 },
        limit: {
            name: 100,
            minWeight: 0,
            maxWeight: 100000,
            weightFractionDigits: 1,
            maxPrice: 1e12,
            description: 200,
            brand: 100,
            purchasedFrom: 100,
            productUrl: 2048,
            privateNote: 200,
            archiveNote: 50,
        },
        normalizeProductUrl,
        normalizeBrand: (value) => formatBrand(resolveGearBrand(value) ?? {}),
        formatBrand,
    };
};
const rules = getRules();

const timestamp = (...date) => ({ toDate: () => new Date(...date) });
const brandKey = Object.keys(GEAR_BRANDS)[0];
const tent = {
    id: 'idTent',
    name: '帳篷, "雙人"',
    weight: 1200.5,
    category: 'packs',
    description: '第一行\n第二行',
    currency: 'USD',
    price: 60.5,
    acquiredDate: '2021-08-22',
    brand: { key: brandKey },
    purchasedFrom: '山友',
    productUrl: 'https://example.com/a',
    privateNote: 'secret',
};
const stove = {
    id: 'idStove',
    name: 'Stove',
    weight: 80,
    category: FISHING,
    isArchived: true,
    archived: timestamp(2024, 4, 6, 23, 30),
    archiveReason: 'sold',
    archiveNote: '賣給朋友',
};
const mug = { id: 'idMug', name: 'Mug', weight: 60, category: 'others' };
const library = [tent, stove, mug];

const column = (name) => CSV_GEAR_COLUMNS.indexOf(name);
/** Through the text of a real file, as it is downloaded and read again */
const saveAndRead = (rows) =>
    Papa.parse(
        decodeCsv(new TextEncoder().encode(`\uFEFF${Papa.unparse(rows)}`)),
    ).data;
const exportRows = (gears = library, from = rules) =>
    saveAndRead(toCsvGearRows(gears, from));
/** Exports the library, changes the cells of a gear, and compares the file */
const edit = (id, cells, gears = library) => {
    const rows = exportRows(gears);
    const row = rows.find((row) => row.at(-1) === id);
    for (const [name, value] of Object.entries(cells)) {
        row[column(name)] = value;
    }
    return parseCsvGearRows(rows, gears, rules);
};
/** New gears, with the columns of the template */
const templateRow = (cells) =>
    CSV_TEMPLATE_COLUMNS.map((name) => cells[name] ?? '');
const templateHeader = CSV_TEMPLATE_COLUMNS.map(
    (name) => rules.columns[name][0],
);
const compareTemplate = (rows, gears = []) =>
    parseCsvGearRows([templateHeader, ...rows.map(templateRow)], gears, rules);
const reasons = ({ invalidRows }) => invalidRows.map(({ reason }) => reason);
const assertNothing = (result, existingCount) => {
    assert.deepEqual(result, {
        creates: [],
        updates: [],
        existingCount,
        invalidRows: [],
        unknownCategories: [],
        unreadColumns: [],
    });
};

describe('export', () => {
    test('has 16 columns, the id is the last one', () => {
        const [header, ...rows] = exportRows();
        assert.equal(header.length, 16);
        assert.deepEqual(header.slice(0, 2), ['名稱', '重量 (g)']);
        assert.equal(header.at(-1), '裝備編號');
        assert.deepEqual(rows[1].slice(11), [
            '已封存',
            '2024-05-06',
            '已售出',
            '賣給朋友',
            'idStove',
        ]);
        assert.deepEqual(rows[2].slice(11), ['使用中', '', '', '', 'idMug']);
    });

    test('text is never a formula for a spreadsheet', () => {
        const gears = ['=1+1', '+886', '-10°C', '@me', "'=1", "'quoted"].map(
            (name, i) => ({ ...mug, id: `id${i}`, name }),
        );
        const rows = exportRows(gears);
        assert.deepEqual(
            rows.slice(1).map(([name]) => name),
            ["'=1+1", "'+886", "'-10°C", "'@me", "''=1", "'quoted"],
        );
        assertNothing(parseCsvGearRows(rows, gears, rules), 6);
        // restored for a new gear as well
        assert.deepEqual(
            parseCsvGearRows(rows, [], rules).creates.map(({ name }) => name),
            gears.map(({ name }) => name),
        );
    });
});

describe('the same file again', () => {
    test('has nothing to import', () => {
        assertNothing(parseCsvGearRows(exportRows(), library, rules), 3);
    });

    test('has nothing to import in any other language', () => {
        for (const from of LOCALES) {
            for (const to of LOCALES) {
                const rows = exportRows(library, getRules(from));
                assertNothing(parseCsvGearRows(rows, library, getRules(to)), 3);
            }
        }
    });

    test('has nothing to import after Excel changed how it is written', () => {
        assertNothing(
            edit('idTent', {
                acquiredDate: '2021/8/22',
                weight: '1200.50',
                price: '60.50',
                currency: 'usd',
                description: '第一行\r\n第二行 ',
            }),
            3,
        );
        assertNothing(edit('idStove', { archivedDate: '2024.5.6' }), 3);
    });

    test('has nothing to import for old data that would not be allowed', () => {
        const odd = {
            ...mug,
            name: '',
            weight: 12.345,
            category: 'c_deletedCategory000000',
            description: 'x'.repeat(300),
            price: 5,
            acquiredDate: '2021-08-22T10:00:00.000Z',
            productUrl: 'not a link',
        };
        assertNothing(parseCsvGearRows(exportRows([odd]), [odd], rules), 1);
    });

    test('has nothing to import once its gears were imported', () => {
        // two gears which only differ by their id are both kept
        const twin = { ...mug, id: 'idTwin' };
        const rows = exportRows([...library, twin]);
        const { creates } = parseCsvGearRows(rows, [], rules);
        assert.equal(creates.length, 4);
        const imported = creates.map((gear, i) => ({
            ...gear,
            id: `new${i}`,
            brand: resolveGearBrand(gear.brand),
            archived:
                gear.archivedDate &&
                timestamp(csvDateToDate(gear.archivedDate).getTime()),
        }));
        assertNothing(parseCsvGearRows(rows, imported, rules), 4);
        // only one of the two was imported
        const { creates: rest } = parseCsvGearRows(
            rows,
            imported.slice(0, 3),
            rules,
        );
        assert.deepEqual(
            rest.map(({ name }) => name),
            ['Mug'],
        );
    });
});

describe('updates', () => {
    test('only list what changed', () => {
        const { updates, creates, existingCount } = edit('idTent', {
            weight: '1100',
            privateNote: '',
        });
        assert.equal(existingCount, 2);
        assert.equal(creates.length, 0);
        assert.equal(updates.length, 1);
        const [{ id, before, after, changed }] = updates;
        assert.equal(id, 'idTent');
        assert.deepEqual(changed, ['weight', 'privateNote']);
        assert.deepEqual([before.weight, after.weight], [1200.5, 1100]);
        assert.equal(after.privateNote, undefined);
        assert.equal(after.description, tent.description);
    });

    test('are told apart by the id, not by the name', () => {
        const { updates, creates } = edit('idMug', { name: 'Stove' });
        assert.equal(creates.length, 0);
        assert.deepEqual(updates[0].changed, ['name']);
    });

    test('clear every optional field', () => {
        const optional = {
            description: '',
            currency: '',
            price: '',
            acquiredDate: '',
            brand: '',
            purchasedFrom: '',
            productUrl: '',
            privateNote: '',
        };
        const { updates } = edit('idTent', optional);
        assert.deepEqual(updates[0].changed, [
            'description',
            'price',
            'acquiredDate',
            'brand',
            'purchasedFrom',
            'productUrl',
            'privateNote',
        ]);
        for (const field of Object.keys(optional)) {
            assert.equal(updates[0].after[field], undefined, field);
        }
    });

    test('an empty name is refused, other required cells get a default', () => {
        assert.deepEqual(reasons(edit('idTent', { name: ' ' })), [
            'NAME_REQUIRED',
        ]);
        const { updates } = edit('idTent', { weight: '', category: '' });
        assert.equal(updates[0].after.weight, 0);
        assert.equal(updates[0].after.category, 'others');
    });

    test('a price of 0 is kept, a price needs a currency', () => {
        const { updates } = edit('idTent', { price: '0' });
        assert.equal(updates[0].after.price, 0);
        assert.equal(updates[0].after.currency, 'USD');
        const free = { ...tent, price: 0 };
        assertNothing(parseCsvGearRows(exportRows([free]), [free], rules), 1);
        assert.deepEqual(reasons(edit('idTent', { currency: '' })), [
            'PRICE_WITHOUT_CURRENCY',
        ]);
        assert.deepEqual(reasons(edit('idTent', { price: 'Infinity' })), [
            'PRICE',
        ]);
    });

    test('columns can be moved or left out', () => {
        const order = ['id', 'weight', 'price', 'name'];
        const rows = exportRows().map((row) =>
            order.map((name) => row[column(name)]),
        );
        assertNothing(parseCsvGearRows(rows, library, rules), 3);
        rows[1][1] = '1';
        rows[1][2] = '';
        const { updates } = parseCsvGearRows(rows, library, rules);
        assert.deepEqual(updates[0].changed, ['weight', 'price']);
        assert.equal(updates[0].after.description, tent.description);

        // not even the name is needed
        const { updates: withoutName } = parseCsvGearRows(
            rows.map((row) => row.slice(0, 2)),
            library,
            rules,
        );
        assert.deepEqual(withoutName[0].changed, ['weight']);
    });

    test('a price without its currency column uses the one of the gear', () => {
        const rows = exportRows([tent]).map((row) => [row[5], row.at(-1)]);
        rows[1][0] = '70';
        const { updates } = parseCsvGearRows(rows, [tent], rules);
        assert.equal(updates[0].after.price, 70);
        assert.equal(updates[0].after.currency, 'USD');
    });

    test('columns with other titles are named, not read', () => {
        const rows = exportRows();
        rows[0][column('weight')] = 'Weight (oz)';
        rows.forEach((row, i) => row.push(i ? 'x' : '我的備註'));
        rows[1][column('weight')] = '1';
        const result = parseCsvGearRows(rows, library, rules);
        assert.deepEqual(result.unreadColumns, ['Weight (oz)', '我的備註']);
        assert.equal(result.updates.length, 0);
        assert.equal(result.existingCount, 3);
    });

    test('an id used twice is refused, the same row twice is not', () => {
        const rows = exportRows();
        const changed = [...rows[1]];
        changed[column('weight')] = '5';
        const result = parseCsvGearRows([...rows, changed], library, rules);
        assert.deepEqual(
            result.invalidRows.map(({ index, reason }) => [index, reason]),
            [
                [0, 'DUPLICATE_ID'],
                [3, 'DUPLICATE_ID'],
            ],
        );
        assert.equal(result.updates.length, 0);
        assertNothing(parseCsvGearRows([...rows, rows[1]], library, rules), 3);
    });

    test('an unknown category is reported, the gear keeps its own', () => {
        const { updates, unknownCategories } = edit('idTent', {
            category: '攀岩',
            weight: '1',
        });
        assert.deepEqual(unknownCategories, [{ name: '攀岩', count: 1 }]);
        assert.deepEqual(updates[0].changed, ['weight']);
        // also if nothing else changed
        const result = edit('idTent', { category: '攀岩' });
        assert.equal(result.updates.length, 0);
        assert.equal(result.unknownCategories.length, 1);
    });
});

describe('archived gears', () => {
    test('stay archived, with their date, reason and note', () => {
        const { creates } = parseCsvGearRows(exportRows(), [], rules);
        const gear = creates.find(({ name }) => name === 'Stove');
        assert.equal(gear.isArchived, true);
        assert.equal(gear.archivedDate, '2024-05-06');
        assert.equal(gear.archiveReason, 'sold');
        assert.equal(gear.archiveNote, '賣給朋友');
        const date = csvDateToDate(gear.archivedDate);
        assert.deepEqual(
            [date.getFullYear(), date.getMonth(), date.getDate()],
            [2024, 4, 6],
        );
    });

    test('can be archived in the file, with or without a date', () => {
        const { updates } = edit('idMug', { status: 'archived' });
        assert.deepEqual(updates[0].changed, ['isArchived']);
        const { updates: dated } = edit('idMug', {
            status: '已封存',
            archivedDate: '2025/1/2',
            archiveReason: 'Lost',
        });
        assert.equal(dated[0].after.archivedDate, '2025-01-02');
        assert.equal(dated[0].after.archiveReason, 'lost');
    });

    test('an empty date is not a change, the same file has none again', () => {
        assertNothing(edit('idStove', { archivedDate: '' }), 3);
        const { updates } = edit('idStove', {
            archiveReason: '',
            archiveNote: '',
        });
        assert.deepEqual(updates[0].changed, ['archiveReason', 'archiveNote']);
    });

    test('an empty status is not a change', () => {
        assertNothing(edit('idStove', { status: '' }), 3);
    });

    test('nothing is left of the archive when it is taken back', () => {
        const { updates } = edit('idStove', { status: '使用中' });
        const { after } = updates[0];
        assert.equal(after.isArchived, false);
        assert.equal(after.archivedDate, undefined);
        assert.equal(after.archiveReason, undefined);
    });

    test('unknown words are refused', () => {
        assert.deepEqual(reasons(edit('idMug', { status: '不見了' })), [
            'STATUS',
        ]);
        assert.deepEqual(reasons(edit('idStove', { archiveReason: '?' })), [
            'ARCHIVE_REASON',
        ]);
        assert.deepEqual(reasons(edit('idStove', { archivedDate: '5/6' })), [
            'ARCHIVED_DATE',
        ]);
        assert.deepEqual(
            reasons(edit('idStove', { archiveNote: 'x'.repeat(51) })),
            ['ARCHIVE_NOTE_LENGTH'],
        );
    });
});

describe('new gears', () => {
    test('an id which is not in the library is a new gear', () => {
        const { creates, updates } = parseCsvGearRows(
            exportRows(),
            [mug],
            rules,
        );
        assert.equal(updates.length, 0);
        assert.equal(creates.length, 2);
    });

    test('the same name is fine, the same content is only taken once', () => {
        const { creates, existingCount } = compareTemplate(
            [
                { name: 'Mug', weight: '60' },
                { name: 'Mug', weight: '61' },
                { name: 'Mug', weight: '61.0' },
                { name: 'Mug', weight: '61' },
            ],
            library,
        );
        assert.equal(existingCount, 1);
        assert.deepEqual(
            creates.map(({ weight }) => weight),
            [61],
        );
    });

    test('all of them are returned, however many there are', () => {
        const rows = Array.from({ length: 450 }, (_, i) => ({
            name: `Gear ${i}`,
        }));
        const { creates, invalidRows } = compareTemplate(rows);
        assert.equal(creates.length, 450);
        assert.equal(invalidRows.length, 0);
        // the rest is still there after the first ones were imported
        const imported = creates
            .slice(0, 200)
            .map((gear, i) => ({ ...gear, id: `new${i}`, brand: undefined }));
        const second = compareTemplate(rows, imported);
        assert.equal(second.existingCount, 200);
        assert.equal(second.creates.length, 250);
    });

    test('categories are matched by name, the one of the user first', () => {
        const { creates, unknownCategories } = parseCsvGearRows(
            [
                templateHeader,
                ...[' 包包 ', 'fishing gear', 'Cooking', '炊事', ''].map(
                    (category, i) =>
                        templateRow({ name: `Gear ${i}`, category }),
                ),
            ],
            [],
            // the default name of one is the name of another one
            getRules('zh-tw', { packs: '背包', tools: 'Cooking' }),
        );
        assert.deepEqual(
            creates.map(({ category }) => category),
            ['packs', FISHING, 'tools', 'others', 'others'],
        );
        assert.deepEqual(unknownCategories, [{ name: '炊事', count: 1 }]);
    });

    test('brands are matched by their other names', () => {
        const { creates } = compareTemplate([
            { name: 'a', brand: brandKey.toUpperCase() },
            { name: 'b', brand: ' My brand ' },
        ]);
        assert.deepEqual(
            creates.map(({ brand }) => brand),
            [GEAR_BRANDS[brandKey].name, 'My brand'],
        );
    });

    test('invalid rows are reported with their place, empty ones skipped', () => {
        const result = compareTemplate([
            { name: 'a' },
            {},
            { name: 'b', weight: 'x' },
            { name: 'c', price: '5' },
            { name: 'd', productUrl: 'javascript:alert(1)' },
            { name: 'e', acquiredDate: '1/2/2026' },
            { weight: '5' },
        ]);
        assert.equal(result.creates.length, 1);
        assert.deepEqual(
            result.invalidRows.map(({ index, reason }) => [index, reason]),
            [
                [2, 'WEIGHT'],
                [3, 'PRICE_WITHOUT_CURRENCY'],
                [4, 'PRODUCT_URL'],
                [5, 'ACQUIRED_DATE'],
                [6, 'NAME_REQUIRED'],
            ],
        );
    });
});

describe('rows above the titles', () => {
    test('are skipped, and lines are still counted from the top', () => {
        const [header, ...rows] = exportRows();
        for (const above of [[''], ['表格 1']]) {
            const result = parseCsvGearRows(
                [above, header, ...rows, header.map(() => 'x')],
                library,
                rules,
            );
            assert.equal(result.existingCount, 3);
            assert.equal(result.creates.length, 0);
            // the line in the file is the index plus 2
            assert.deepEqual(
                result.invalidRows.map(({ index }) => index + 2),
                [rows.length + 3],
            );
        }
    });
});

describe('older files', () => {
    const cells = [
        'Tent',
        '1200',
        'packs',
        'note',
        'usd',
        '60.555',
        '2021/8/2',
    ];

    test('the first template, with 7 columns', () => {
        const header =
            'Gear Name,Weight (g),Category,Description,Currency,Price,Acquired Date';
        for (const titles of [header.split(','), Array(7).fill('?')]) {
            const { creates, invalidRows, unreadColumns } = parseCsvGearRows(
                [titles, cells],
                [],
                rules,
            );
            assert.equal(invalidRows.length, 0);
            assert.deepEqual(unreadColumns, []);
            assert.equal(creates[0].category, 'packs');
            assert.equal(creates[0].price, 60.56);
            assert.equal(creates[0].currency, 'USD');
            assert.equal(creates[0].acquiredDate, '2021-08-02');
            assert.equal(creates[0].isArchived, false);
        }
    });

    test('the template with 11 columns', () => {
        for (const titles of [templateHeader, Array(11).fill('?')]) {
            const { creates } = parseCsvGearRows(
                [titles, [...cells, 'Acme', 'shop', 'example.com/a', 'secret']],
                [],
                rules,
            );
            assert.equal(creates[0].brand, 'Acme');
            assert.equal(creates[0].purchasedFrom, 'shop');
            assert.equal(creates[0].productUrl, 'https://example.com/a');
            assert.equal(creates[0].privateNote, 'secret');
        }
    });

    test('rows of another length, without titles to go by', () => {
        const result = parseCsvGearRows(
            [
                ['?'],
                ['Tent', '1'],
                [...Array(16).fill(''), 'x'],
                [...cells, ...Array(20).fill('')],
            ],
            [],
            rules,
        );
        assert.deepEqual(reasons(result), ['ROW_LENGTH', 'ROW_LENGTH']);
        assert.equal(result.creates.length, 1);
    });
});

describe('reading files', () => {
    test('dates have the year first', () => {
        for (const text of ['2026-01-15', '2026/1/15', '2026.1.15']) {
            assert.equal(parseCsvDate(text), '2026-01-15');
        }
        assert.equal(parseCsvDate('2026. 1. 15.'), '2026-01-15');
        assert.equal(parseCsvDate('2024/2/29'), '2024-02-29');
        for (const text of [
            '1/2/2026',
            '2026-02-30',
            '2026-13-01',
            '2026/1-5',
            '46037',
            '',
        ]) {
            assert.equal(parseCsvDate(text), undefined, text);
        }
    });

    test('Excel cells are read like CSV cells', () => {
        const [row, short] = toCsvRows([
            ['Tent', 800, null, '', 'TWD', 1, new Date(Date.UTC(2026, 0, 15))],
            ['Tent'],
        ]);
        assert.deepEqual(row, [
            'Tent',
            '800',
            '',
            '',
            'TWD',
            '1',
            '2026-01-15',
        ]);
        assert.equal(short.length, 7);
    });

    test('text in another encoding is refused', () => {
        // 帳篷 in Big5, as saved by some versions of Excel
        const big5 = new Uint8Array([0xb1, 0x62, 0xc5, 0xef]);
        assert.throws(() => decodeCsv(big5));
        assert.throws(() =>
            decodeCsv(new TextEncoder().encode('\uFFFD\uFFFD')),
        );
        assert.equal(decodeCsv(new TextEncoder().encode('\uFEFF帳篷')), '帳篷');
    });

    test('no title or word means two things in the four languages', () => {
        for (const locale of LOCALES) {
            const { columns, status, archiveReasons } = getRules(locale);
            for (const labels of [columns, status, archiveReasons]) {
                const owner = new Map();
                for (const [id, all] of Object.entries(labels)) {
                    for (const label of all) {
                        const key = label.toLowerCase();
                        assert.ok([undefined, id].includes(owner.get(key)));
                        owner.set(key, id);
                    }
                }
            }
        }
    });

    test('every reason has a text in the four languages', () => {
        const source = readFileSync(
            new URL('../../utils/csv-gears.ts', import.meta.url),
            'utf8',
        );
        const [, union] = source.match(/CsvInvalidReason =([^;]+);/);
        for (const [, reason] of union.matchAll(/'(\w+)'/g)) {
            for (const locale of LOCALES) {
                assert.ok(
                    messages[locale][`INFO_INVALID_GEAR_REASON_${reason}`],
                    `${locale} ${reason}`,
                );
            }
        }
    });
});
