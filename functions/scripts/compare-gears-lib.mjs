import { isDeepStrictEqual } from 'node:util';

// What the app shows for a field which is missing: `EMPTY_GEAR_DATA` in
// utils/constants.ts. `userGears` is saved with these filled in, `gear` is not.
const DEFAULTS = { name: '', weight: 0, category: 'others' };

const isPlainMap = (value) =>
    value !== null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype;

export const isSame = (a, b) => {
    if (typeof a?.isEqual === 'function') {
        // Timestamp and other Firestore types
        return a.constructor === b?.constructor && a.isEqual(b);
    }
    if (isPlainMap(a) && isPlainMap(b)) {
        const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
        return [...keys].every(
            (key) => key in a && key in b && isSame(a[key], b[key]),
        );
    }
    if (Array.isArray(a) && Array.isArray(b)) {
        return (
            a.length === b.length && a.every((item, i) => isSame(item, b[i]))
        );
    }
    return isDeepStrictEqual(a, b);
};

const toComparable = (gear) => {
    const { id, ...fields } = { ...DEFAULTS, ...gear };
    return fields;
};

/** The fields of a gear with another value in its copy in `userGears` */
export const getDifferentFields = (gear, copy) => {
    const a = toComparable(gear);
    const b = toComparable(copy);
    return [...new Set([...Object.keys(a), ...Object.keys(b)])]
        .filter((key) => !(key in a && key in b && isSame(a[key], b[key])))
        .sort();
};

const toMillis = (gear) => (gear.updated ?? gear.created)?.toMillis?.() ?? null;

const getNewer = (gear, copy) => {
    const [a, b] = [toMillis(gear), toMillis(copy)];
    if (a === null || b === null) return 'unknown';
    if (a === b) return 'same';
    return a > b ? 'gear' : 'userGears';
};

// same condition as src/utils/get-owner-uid.ts
const getOwnerUid = (role) => {
    const entries = Object.entries(role ?? {});
    return entries.length === 1 && entries[0][1] === 'owner'
        ? entries[0][0]
        : null;
};

const byteLength = (text) => Buffer.byteLength(text, 'utf8') + 1;

// https://firebase.google.com/docs/firestore/storage-size
const getSize = (value) => {
    if (typeof value === 'string') return byteLength(value);
    if (value === null || typeof value === 'boolean') return 1;
    if (Array.isArray(value)) {
        return value.reduce((sum, item) => sum + getSize(item), 0);
    }
    if (isPlainMap(value)) {
        return Object.entries(value).reduce(
            (sum, [key, item]) => sum + byteLength(key) + getSize(item),
            0,
        );
    }
    return 8;
};

// Each value in a map is indexed ascending and descending by default
const countIndexEntries = (value) =>
    isPlainMap(value)
        ? Object.values(value).reduce(
              (sum, item) => sum + countIndexEntries(item),
              0,
          )
        : 2;

/**
 * Compares every `gear` doc with its copy in `userGears` of its owner.
 * `gearDocs` and `userGearsDocs` are `{ id, data }[]`, read at the same time.
 */
export const compareGears = (gearDocs, userGearsDocs) => {
    const gearById = new Map(gearDocs.map(({ id, data }) => [id, data]));
    const copiesByUid = new Map(
        userGearsDocs.map(({ id, data }) => [id, data?.gears ?? {}]),
    );
    const result = {
        gearCount: gearDocs.length,
        copyCount: 0,
        userCount: userGearsDocs.length,
        sameCount: 0,
        /** In `gear` only: the app does not show it today, but would */
        onlyInGear: [],
        /** In `userGears` only: the app shows it today, but would not anymore */
        onlyInUserGears: [],
        /** In both, with other values */
        different: [],
        /** Without exactly one owner, which can't be compared */
        invalidRole: [],
        largest: { uid: null, gears: 0, bytes: 0, indexEntries: 0 },
    };

    for (const { id, data } of gearDocs) {
        const uid = getOwnerUid(data.role);
        if (!uid) {
            result.invalidRole.push({ gearId: id });
            continue;
        }
        const copies = copiesByUid.get(uid);
        if (!copies || !Object.hasOwn(copies, id)) {
            result.onlyInGear.push({
                uid,
                gearId: id,
                reason: copies ? 'no-copy' : 'no-user-gears-doc',
            });
            continue;
        }
        const fields = getDifferentFields(data, copies[id]);
        if (fields.length) {
            result.different.push({
                uid,
                gearId: id,
                fields,
                newer: getNewer(data, copies[id]),
            });
        } else {
            result.sameCount += 1;
        }
    }

    for (const { id: uid, data } of userGearsDocs) {
        const copies = copiesByUid.get(uid);
        const gearIds = Object.keys(copies);
        result.copyCount += gearIds.length;
        for (const gearId of gearIds) {
            const gear = gearById.get(gearId);
            // with an invalid role it is listed above
            const ownerUid = gear && getOwnerUid(gear.role);
            if (!gear || (ownerUid && ownerUid !== uid)) {
                result.onlyInUserGears.push({
                    uid,
                    gearId,
                    reason: gear ? 'other-owner' : 'no-gear-doc',
                });
            }
        }
        const bytes = getSize(data ?? {});
        if (bytes > result.largest.bytes) {
            result.largest = {
                uid,
                gears: gearIds.length,
                bytes,
                indexEntries: countIndexEntries(data ?? {}),
            };
        }
    }

    result.isIdentical =
        !result.onlyInGear.length &&
        !result.onlyInUserGears.length &&
        !result.different.length &&
        !result.invalidRole.length;
    return result;
};

const countBy = (items, getKeys) => {
    const counts = {};
    for (const key of items.flatMap(getKeys)) {
        counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
};

/** Counts and field names only, without ids or any content */
export const toSummary = (result) => {
    const affectedUids = new Set(
        [
            ...result.onlyInGear,
            ...result.onlyInUserGears,
            ...result.different,
        ].map(({ uid }) => uid),
    );
    const { gears, bytes, indexEntries } = result.largest;
    return {
        gears: result.gearCount,
        copies: result.copyCount,
        users: result.userCount,
        same: result.sameCount,
        onlyInGear: countBy(result.onlyInGear, ({ reason }) => reason),
        onlyInUserGears: countBy(
            result.onlyInUserGears,
            ({ reason }) => reason,
        ),
        different: {
            total: result.different.length,
            fields: countBy(result.different, ({ fields }) => fields),
            newer: countBy(result.different, ({ newer }) => newer),
        },
        invalidRole: result.invalidRole.length,
        affectedUsers: affectedUids.size,
        largestUserGears: { gears, bytes, indexEntries },
        isIdentical: result.isIdentical,
    };
};
