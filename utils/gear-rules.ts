import {
    GEAR_CATEGORY_KEYS,
    isCustomGearCategoryId,
} from './constants/gear-categories.ts';
import { LIMIT } from './constants/limits.ts';

/**
 * The rules of the fields of a gear, for the frontend and the functions.
 * `firestore.rules` can't import them and has the same ones in
 * `hasValidGearFields`: `tests/gear-cases.mjs` is checked against both.
 */
type Check = (value: unknown) => boolean;

const isText =
    (max: number): Check =>
    (value) =>
        typeof value === 'string' && value.length <= max;
// NaN is refused, too
const isBetween =
    (min: number, max: number): Check =>
    (value) =>
        typeof value === 'number' && value >= min && value <= max;
const isOneOf =
    (values: string[]): Check =>
    (value) =>
        values.includes(value as string);
const isBool: Check = (value) => typeof value === 'boolean';
/** An object with some of these texts, and nothing else */
const isTextMap =
    (fields: Record<string, number>): Check =>
    (value) =>
        !!value &&
        typeof value === 'object' &&
        Object.entries(value).every(
            ([key, text]) =>
                Object.hasOwn(fields, key) && isText(fields[key]!)(text),
        );
// blocks `javascript:` and other protocols, the value is used as a link
const isWebUrl: Check = (value) =>
    isText(LIMIT.maxProductUrlLength)(value) &&
    /^https?:\/\/[^\s]+$/.test(value as string);

const CHECKS = {
    name: isText(LIMIT.maxNameLength),
    weight: isBetween(LIMIT.minWeight, LIMIT.maxWeight),
    category: (value) =>
        isOneOf(GEAR_CATEGORY_KEYS)(value) || isCustomGearCategoryId(value),
    brand: isTextMap({ key: 100, custom: LIMIT.maxNameLength }),
    isForOneTrip: isBool,
    isArchived: isBool,
    archiveReason: isOneOf([
        'unused',
        'sold',
        'given',
        'trashed',
        'lost',
        'broken',
        'other',
    ]),
    archiveNote: isText(LIMIT.maxGearArchiveNoteLength),
    description: isText(LIMIT.maxGearDescriptionLength),
    privateNote: isText(LIMIT.maxGearDescriptionLength),
    price: isBetween(0, LIMIT.maxPrice),
    currency: isText(3),
    acquiredDate: isText(40),
    imgUrl: isTextMap({ sm: 2048, lg: 2048 }),
    source: isOneOf(['csv', 'lp']),
    purchasedFrom: isText(LIMIT.maxPurchasedFromLength),
    productUrl: isWebUrl,
} satisfies Record<string, Check>;

export type CheckedGearField = keyof typeof CHECKS;
export const CHECKED_GEAR_FIELDS = Object.keys(CHECKS) as CheckedGearField[];

/**
 * The first field with a value that can't be saved. Fields which are removed
 * (`undefined`) are fine, and so are the ones without a rule here: the photo,
 * the role and the times.
 */
export const findInvalidGearField = (
    gearData: object,
): CheckedGearField | undefined =>
    CHECKED_GEAR_FIELDS.find((field) => {
        const value = (gearData as Record<string, unknown>)[field];
        return value !== undefined && !CHECKS[field](value);
    });

/** Throws before anything is written, or kept to be sent later */
export const assertValidGear = (gearData: object) => {
    const field = findInvalidGearField(gearData);
    if (field) throw new Error(`Invalid gear field: ${field}`);
};

/**
 * The fields to write for an update. `now` and `remove` are what stands for the
 * time of the server and for removing a field.
 */
export const toGearUpdateFields = (
    gearData: Record<string, unknown>,
    { now, remove }: { now: unknown; remove: unknown },
): Record<string, any> => {
    const fields: Record<string, unknown> = { ...gearData, updated: now };
    if (gearData.isArchived === true && !gearData.archived) {
        fields.archived = now;
    } else if (gearData.isArchived === false) {
        // nothing is left of the archive once it is taken back
        for (const field of [
            'isArchived',
            'archived',
            'archiveReason',
            'archiveNote',
        ]) {
            fields[field] = undefined;
        }
    }
    // the photo replaces the image of an import from an earlier version
    if (gearData.photo) fields.imgUrl = undefined;
    return Object.fromEntries(
        Object.entries(fields).map(([field, value]) => [
            field,
            value === undefined ? remove : value,
        ]),
    );
};
