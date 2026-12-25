import { compareGears, isSame } from './compare-gears-lib.mjs';

const isText = (max) => (value) =>
    typeof value === 'string' && value.length <= max;
const isNumber = (max) => (value) =>
    typeof value === 'number' && value >= 0 && value <= max;

// The fields which may be copied from `userGears` to `gear`. Nothing checked them
// when they were written, so they have to follow firestore.rules. A gear with
// any other field is left to a person, e.g. another `photo` would make
// onGearUpdated delete the file of the old one.
const COPIED_FIELDS = {
    name: (value) => isText(100)(value) && value.trim() !== '',
    weight: isNumber(100000),
    category: (value) => isText(30)(value) && /^[A-Za-z0-9_]+$/.test(value),
    brand: (value) =>
        value !== null &&
        typeof value === 'object' &&
        Object.entries(value).every(
            ([key, item]) =>
                ['key', 'custom'].includes(key) && isText(100)(item),
        ),
    description: isText(200),
    privateNote: isText(200),
    price: isNumber(1000000000000),
    currency: isText(3),
    acquiredDate: isText(40),
    updated: (value) => typeof value?.toMillis === 'function',
};
// without these there is no gear, so they are never removed
const REQUIRED_FIELDS = ['name', 'weight', 'category'];
// Always right in `gear`, where the rules checked them. `role` decides who may
// read a gear: it must never come from `userGears`.
const GEAR_ONLY_FIELDS = ['role', 'created'];

// `EMPTY_GEAR_DATA` in utils/constants.ts, filled in for missing fields: nothing
// is lost by replacing these with the value of the gear.
const EMPTY_VALUES = { name: '', weight: 0, category: 'others' };
const isEmpty = (copy, field) =>
    !(field in copy) || copy[field] === EMPTY_VALUES[field];

const pick = (data, fields) =>
    Object.fromEntries(
        fields.filter((field) => field in data).map((f) => [f, data[f]]),
    );

/**
 * How to make a gear and its copy the same, `null` where it is not certain.
 * `gear` and `copy` are the changes of each side: a field which is missing in
 * `after` gets removed.
 */
export const planRepair = (gear, copy, { fields, newer }) => {
    const isCopyIncomplete =
        newer === 'same' &&
        fields.every(
            (field) => GEAR_ONLY_FIELDS.includes(field) || isEmpty(copy, field),
        );
    const isFromGear = (field) =>
        isCopyIncomplete || GEAR_ONLY_FIELDS.includes(field);
    const toCopy = fields.filter(isFromGear);
    const toGear = fields.filter((field) => !isFromGear(field));
    // with the same time there is no telling which content is right
    if (toGear.length && newer !== 'userGears') return null;
    const isAllowed = toGear.every((field) =>
        field in copy
            ? COPIED_FIELDS[field]?.(copy[field])
            : field in COPIED_FIELDS && !REQUIRED_FIELDS.includes(field),
    );
    if (!isAllowed) return null;
    return {
        gear: { before: pick(gear, toGear), after: pick(copy, toGear) },
        copy: { before: pick(copy, toCopy), after: pick(gear, toCopy) },
    };
};

export const planRepairs = (gearDocs, userGearsDocs) => {
    const result = compareGears(gearDocs, userGearsDocs);
    const gearById = new Map(gearDocs.map(({ id, data }) => [id, data]));
    const copiesByUid = new Map(
        userGearsDocs.map(({ id, data }) => [id, data?.gears ?? {}]),
    );
    const repairs = [];
    const manual = [
        ...result.onlyInGear,
        ...result.onlyInUserGears,
        ...result.invalidRole,
    ];
    for (const difference of result.different) {
        const { uid, gearId } = difference;
        const gear = gearById.get(gearId);
        const copy = copiesByUid.get(uid)[gearId];
        const plan = planRepair(gear, copy, difference);
        if (plan) repairs.push({ ...difference, ...plan });
        else manual.push({ ...difference, gear, copy });
    }
    return { repairs, manual };
};

const getFields = ({ before, after }) => [
    ...new Set([...Object.keys(before), ...Object.keys(after)]),
];

/** Whether `data` still has the values of `before` */
export const isUnchanged = (data, change) =>
    getFields(change).every((field) =>
        field in change.before
            ? field in data && isSame(data[field], change.before[field])
            : !(field in data),
    );

/** `[field, value]` to write, `undefined` to remove the field */
export const toWrites = (change) =>
    getFields(change).map((field) => [field, change.after[field]]);

const swap = ({ before, after }) => ({ before: after, after: before });

/** Takes a repair back */
export const invert = (repair) => ({
    ...repair,
    gear: swap(repair.gear),
    copy: swap(repair.copy),
});

const describe = ({ before, after }) =>
    getFields({ before, after }).map((field) =>
        field in before
            ? field in after
                ? field
                : `${field} (removed)`
            : `${field} (added)`,
    );

/** One line for each kind of repair, without ids or any content */
export const toPreview = ({ repairs, manual }) => {
    const lines = {};
    const count = (line) => {
        lines[line] = (lines[line] ?? 0) + 1;
    };
    for (const { gear, copy } of repairs) {
        const parts = [
            ['gear', describe(gear)],
            ['userGears', describe(copy)],
        ]
            .filter(([, fields]) => fields.length)
            .map(([name, fields]) => `write ${name}: ${fields.join(', ')}`);
        count(parts.join(' | '));
    }
    for (const { reason, fields, newer } of manual) {
        count(
            `manual: ${reason ?? (fields ? `${fields.join(', ')} (newer: ${newer})` : 'invalid-role')}`,
        );
    }
    return Object.entries(lines)
        .sort(([, a], [, b]) => b - a)
        .map(([line, total]) => `${total} x ${line}`);
};

const TIMESTAMP_KEY = '__timestamp';

/** For the backup file: JSON has no Timestamp */
export const encode = (value) => {
    if (typeof value?.toMillis === 'function') {
        return { [TIMESTAMP_KEY]: [value.seconds, value.nanoseconds] };
    }
    if (Array.isArray(value)) return value.map(encode);
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, encode(item)]),
    );
};

export const decode = (value, Timestamp) => {
    if (Array.isArray(value)) return value.map((v) => decode(v, Timestamp));
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value[TIMESTAMP_KEY])) {
        return new Timestamp(...value[TIMESTAMP_KEY]);
    }
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
            key,
            decode(item, Timestamp),
        ]),
    );
};
