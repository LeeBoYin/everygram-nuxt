// 列出 gear / trip / userGears / tripShare 實際有哪些欄位、型別，以及不符合
// firestore.rules 限制的筆數。唯讀，不會修改資料；只印欄位名與數量，不印內容。
// 用法：npm --prefix functions run check:fields
import { readFileSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

// 限制要和 firestore.rules 一致
const isString = (max) => (value) =>
    typeof value === 'string' && value.length <= max;
const isNumber = (min, max) => (value) =>
    typeof value === 'number' && value >= min && value <= max;
const isEnum =
    (...values) =>
    (value) =>
        values.includes(value);
const isBool = (value) => typeof value === 'boolean';
const isTimestamp = (value) => value instanceof Timestamp;
const isMap = (value) => typeOf(value) === 'map';
const isIdMap = (value) => isMap(value) && Object.keys(value).length <= 500;
const hasShape = (shape) => (value) =>
    isMap(value) &&
    Object.entries(value).every(([key, item]) => shape[key]?.(item));
const isStorageImage = hasShape({
    url: isString(2048),
    fileName: isString(200),
    thumbnails: isMap,
});
const isTripPacking = hasShape({
    gears: isIdMap,
    wornGears: isIdMap,
    consumables: isIdMap,
});

const GEAR_RULES = {
    name: isString(100),
    role: isMap,
    weight: isNumber(0, 100000),
    brand: hasShape({ key: isString(100), custom: isString(100) }),
    category: isEnum(
        'accessories',
        'packs',
        'clothing',
        'cooking',
        'electronics',
        'photography',
        'hydration',
        'shelter',
        'sleeping',
        'tools',
        'others',
    ),
    isForOneTrip: isBool,
    isArchived: isBool,
    archiveReason: isEnum(
        'unused',
        'sold',
        'given',
        'trashed',
        'lost',
        'broken',
        'other',
    ),
    archiveNote: isString(50),
    created: isTimestamp,
    updated: isTimestamp,
    archived: isTimestamp,
    photo: isStorageImage,
    description: isString(200),
    privateNote: isString(200),
    price: isNumber(0, 1000000000000),
    currency: isString(3),
    acquiredDate: isString(40),
    imgUrl: hasShape({ sm: isString(2048), lg: isString(2048) }),
    source: isEnum('csv', 'lp'),
};

const TRIP_RULES = {
    title: isString(100),
    description: isString(2000),
    dateMode: isEnum('single', 'multi'),
    startDate: isString(40),
    endDate: isString(40),
    created: isTimestamp,
    updated: isTimestamp,
    published: isTimestamp,
    role: isMap,
    gears: isIdMap,
    wornGears: isIdMap,
    consumables: isIdMap,
    isPublished: isBool,
    bannerImage: isStorageImage,
    packing: isTripPacking,
};

function typeOf(value) {
    if (value === null) return 'null';
    if (Array.isArray(value)) return 'array';
    if (value instanceof Timestamp) return 'timestamp';
    if (Number.isNaN(value)) return 'NaN';
    return typeof value === 'object' ? 'map' : typeof value;
}

// `rules` 為 null 時只統計欄位與型別
const report = (title, items, rules) => {
    const fields = new Map();
    for (const { path, data } of items) {
        for (const [name, value] of Object.entries(data ?? {})) {
            const field = fields.get(name) ?? { types: {}, invalid: [] };
            const type = typeOf(value);
            field.types[type] = (field.types[type] ?? 0) + 1;
            if (rules && !rules[name]?.(value)) {
                field.invalid.push(path);
            }
            fields.set(name, field);
        }
    }
    console.log(`\n${title}: ${items.length} items`);
    for (const [name, { types, invalid }] of [...fields].sort()) {
        const notes = [];
        if (rules && !rules[name]) {
            notes.push('不在 rules 允許的欄位');
        } else if (invalid.length) {
            notes.push(
                `${invalid.length} 筆不符限制，例如 ${invalid.slice(0, 3).join(', ')}`,
            );
        }
        console.log(
            `  ${name} ${JSON.stringify(types)}${notes.length ? `  <- ${notes}` : ''}`,
        );
    }
};

const serviceAccount = JSON.parse(
    readFileSync(
        new URL('../src/everygram-firebase-adminsdk.json', import.meta.url),
        'utf8',
    ),
);
initializeApp({ credential: cert(serviceAccount) });

try {
    console.log(`Project: ${serviceAccount.project_id}`);
    const read = async (name) =>
        (await getFirestore().collection(name).get()).docs.map((doc) => ({
            path: doc.ref.path,
            data: doc.data(),
        }));

    report('gear', await read('gear'), GEAR_RULES);
    report('trip', await read('trip'), TRIP_RULES);

    const userGears = await read('userGears');
    report('userGears', userGears, null);
    report(
        'userGears.gears.*',
        userGears.flatMap(({ path, data }) =>
            Object.entries(data.gears ?? {}).map(([id, gear]) => ({
                path: `${path} gears.${id}`,
                data: gear,
            })),
        ),
        // 副本比 gear 多一個 `id`
        { ...GEAR_RULES, id: isString(100) },
    );

    report('tripShare', await read('tripShare'), null);
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
