import { isEqual as _isEqual } from 'lodash-es';
import {
    GEAR_CATEGORY_COLORS,
    GEAR_CATEGORY_LIMIT,
} from './constants/gear-categories.ts';

export type GearCategoryFields = Pick<
    GearCategoryConfig,
    'name' | 'icon' | 'color'
>;
export type GearCategoryId = GearCategoryConfig['id'];

/**
 * One change of the user, applied to the latest saved list: it may have been
 * changed on another device since it was shown.
 */
export type GearCategoryChange =
    | { type: 'create'; category: GearCategoryConfig }
    | {
          type: 'update';
          id: GearCategoryId;
          /** The changed fields only. `name: undefined` is the default name. */
          fields: Partial<GearCategoryFields>;
          /** What the user saw before changing it, to find conflicts */
          base: GearCategoryFields;
          /** The category which had the picked color, to swap the colors */
          swapWith?: GearCategoryId;
      }
    | { type: 'reorder'; ids: GearCategoryId[] }
    | { type: 'delete'; id: GearCategoryId; moveTo: GearCategoryId | 'others' }
    | { type: 'restore'; category: GearCategoryConfig; index: number };

export type GearCategoryConflict = {
    [Field in keyof GearCategoryFields]-?: {
        field: Field;
        mine: GearCategoryFields[Field];
        latest: GearCategoryFields[Field];
    };
}[keyof GearCategoryFields];

export type GearCategoryErrorDetails = {
    /** The same field was changed on another device */
    conflict: { conflicts: GearCategoryConflict[]; latest: GearCategoryConfig };
    /** The category itself was deleted */
    deleted: {};
    limit: {};
    'name-taken': {};
    'color-taken': { by: GearCategoryConfig };
    /** The category to move the gears to was deleted */
    'target-deleted': {};
    'too-many-gears': GearCategoryCount;
};
export type GearCategoryCount = { total: number; archived: number };
export type GearCategoryErrorCode = keyof GearCategoryErrorDetails;

/** The change can't be saved, and the user has to decide what to do. */
export class GearCategoryError<
    Code extends GearCategoryErrorCode = GearCategoryErrorCode,
> extends Error {
    code: Code;
    details: GearCategoryErrorDetails[Code];
    constructor(code: Code, details: GearCategoryErrorDetails[Code]) {
        super(`Gear category: ${code}`);
        this.name = 'GearCategoryError';
        this.code = code;
        this.details = details;
    }
}

export const isGearCategoryError = <Code extends GearCategoryErrorCode>(
    error: unknown,
    code: Code,
): error is GearCategoryError<Code> =>
    error instanceof GearCategoryError && error.code === code;

const FIELDS = ['name', 'icon', 'color'] as const;

const toComparableName = (name: string) => name.trim().toLocaleLowerCase();

/**
 * Whether another category is shown with this name.
 * `getLabel` gives the shown name, which is translated for default categories.
 */
export const isGearCategoryNameTaken = (
    list: GearCategoryConfig[],
    name: string,
    getLabel: (category: { id: string; name?: string }) => string,
    ownId?: GearCategoryId,
): boolean =>
    [...list, { id: 'others' }].some(
        (category) =>
            category.id !== ownId &&
            toComparableName(getLabel(category)) === toComparableName(name),
    );

export const getFreeGearCategoryColors = (
    list: GearCategoryConfig[],
): string[] =>
    GEAR_CATEGORY_COLORS.filter(
        (color) => !list.some((category) => category.color === color),
    );

// Firestore rejects undefined
const withFields = (
    category: GearCategoryConfig,
    fields: Partial<GearCategoryFields>,
): GearCategoryConfig => {
    const result = { ...category, ...fields };
    if (result.name === undefined) delete result.name;
    return result;
};

const applyUpdate = (
    list: GearCategoryConfig[],
    { id, fields, base, swapWith }: GearCategoryChange & { type: 'update' },
): GearCategoryConfig[] => {
    const latest = list.find((category) => category.id === id);
    if (!latest) throw new GearCategoryError('deleted', {});

    const conflicts = FIELDS.filter(
        (field) =>
            field in fields &&
            latest[field] !== base[field] &&
            latest[field] !== fields[field],
    ).map(
        (field) =>
            ({
                field,
                mine: fields[field],
                latest: latest[field],
            }) as GearCategoryConflict,
    );
    if (conflicts.length) {
        throw new GearCategoryError('conflict', { conflicts, latest });
    }

    const colorOwner = fields.color
        ? list.find(
              (category) =>
                  category.id !== id && category.color === fields.color,
          )
        : undefined;
    if (colorOwner && colorOwner.id !== swapWith) {
        throw new GearCategoryError('color-taken', { by: colorOwner });
    }
    return list.map((category) => {
        if (category.id === id) return withFields(category, fields);
        if (category.id === colorOwner?.id) {
            return { ...category, color: latest.color };
        }
        return category;
    });
};

/**
 * Applies a change to the latest list and returns the new one, or throws a
 * `GearCategoryError`. Gears are left to `saveGearCategoryChange`.
 */
export const applyGearCategoryChange = (
    list: GearCategoryConfig[],
    change: GearCategoryChange,
    getLabel: (category: { id: string; name?: string }) => string,
): GearCategoryConfig[] => {
    const assertNameIsFree = (category: GearCategoryConfig) => {
        if (
            isGearCategoryNameTaken(
                list,
                getLabel(category),
                getLabel,
                category.id,
            )
        ) {
            throw new GearCategoryError('name-taken', {});
        }
    };

    switch (change.type) {
        case 'create': {
            const { category } = change;
            if (list.length >= GEAR_CATEGORY_LIMIT) {
                throw new GearCategoryError('limit', {});
            }
            assertNameIsFree(category);
            const colorOwner = list.find(
                ({ color }) => color === category.color,
            );
            if (colorOwner) {
                throw new GearCategoryError('color-taken', { by: colorOwner });
            }
            return [...list, category];
        }
        case 'update': {
            const result = applyUpdate(list, change);
            if ('name' in change.fields) {
                assertNameIsFree(result.find(({ id }) => id === change.id)!);
            }
            return result;
        }
        case 'reorder': {
            // deleted ones are gone, and new ones follow at the end
            const known = change.ids.flatMap(
                (id) => list.find((category) => category.id === id) ?? [],
            );
            return [
                ...known,
                ...list.filter((category) => !known.includes(category)),
            ];
        }
        case 'delete': {
            const { id, moveTo } = change;
            if (!list.some((category) => category.id === id)) {
                throw new GearCategoryError('deleted', {});
            }
            if (
                moveTo !== 'others' &&
                (moveTo === id ||
                    !list.some((category) => category.id === moveTo))
            ) {
                throw new GearCategoryError('target-deleted', {});
            }
            return list.filter((category) => category.id !== id);
        }
        case 'restore': {
            const { category, index } = change;
            if (list.some(({ id }) => id === category.id)) return list;
            const [freeColor] = getFreeGearCategoryColors(list);
            if (list.length >= GEAR_CATEGORY_LIMIT || !freeColor) {
                throw new GearCategoryError('limit', {});
            }
            assertNameIsFree(category);
            const isColorTaken = list.some(
                ({ color }) => color === category.color,
            );
            const restored = isColorTaken
                ? { ...category, color: freeColor }
                : category;
            return [...list.slice(0, index), restored, ...list.slice(index)];
        }
    }
};

/** Whether another device changed the list since it was shown. */
export const isGearCategoryListChanged = (
    shown: GearCategoryConfig[],
    latest: GearCategoryConfig[],
): boolean => !_isEqual(shown, latest);
