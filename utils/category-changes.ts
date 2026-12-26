import { isEqual as _isEqual } from 'lodash-es';
import {
    CATEGORY_LIMIT,
    CATEGORY_MAX_MOVED_ITEMS,
    GEAR_CATEGORY_COLORS,
} from './constants/gear-categories.ts';

/** A category of gears or, without a color, of consumables */
export type CategoryConfig = {
    id: string;
    name?: string;
    icon: string;
    color?: string;
};
export type CategoryFields = Pick<CategoryConfig, 'name' | 'icon' | 'color'>;

/**
 * One change of the user, applied to the latest saved list: it may have been
 * changed on another device since it was shown.
 */
export type CategoryChange =
    | { type: 'create'; category: CategoryConfig }
    | {
          type: 'update';
          id: string;
          /** The changed fields only. `name: undefined` is the default name. */
          fields: Partial<CategoryFields>;
          /** What the user saw before changing it, to find conflicts */
          base: CategoryFields;
          /** The category which had the picked color, to swap the colors */
          swapWith?: string;
      }
    | { type: 'reorder'; ids: string[] }
    | { type: 'delete'; id: string; moveTo: string }
    | { type: 'restore'; category: CategoryConfig; index: number };

export type CategoryConflict = {
    [Field in keyof CategoryFields]-?: {
        field: Field;
        mine: CategoryFields[Field];
        latest: CategoryFields[Field];
    };
}[keyof CategoryFields];

export type CategoryErrorDetails = {
    /** The same field was changed on another device */
    conflict: { conflicts: CategoryConflict[]; latest: CategoryConfig };
    /** The category itself was deleted */
    deleted: {};
    limit: {};
    'name-taken': {};
    'color-taken': { by: CategoryConfig };
    /** The category to move the items to was deleted */
    'target-deleted': {};
    'too-many-items': CategoryCount;
};
/** Gears or consumables in a category */
export type CategoryCount = {
    total: number;
    /** Archived gears */
    archived?: number;
    /** Trips with these consumables */
    trips?: number;
};
export type CategoryErrorCode = keyof CategoryErrorDetails;

/** The change can't be saved, and the user has to decide what to do. */
export class CategoryError<
    Code extends CategoryErrorCode = CategoryErrorCode,
> extends Error {
    code: Code;
    details: CategoryErrorDetails[Code];
    constructor(code: Code, details: CategoryErrorDetails[Code]) {
        super(`Category: ${code}`);
        this.name = 'CategoryError';
        this.code = code;
        this.details = details;
    }
}

export const isCategoryError = <Code extends CategoryErrorCode>(
    error: unknown,
    code: Code,
): error is CategoryError<Code> =>
    error instanceof CategoryError && error.code === code;

const FIELDS = ['name', 'icon', 'color'] as const;

const toComparableName = (name: string) => name.trim().toLocaleLowerCase();

/**
 * Whether another category is shown with this name.
 * `getLabel` gives the shown name, which is translated for default categories.
 */
export const isCategoryNameTaken = (
    list: CategoryConfig[],
    name: string,
    getLabel: (category: { id: string; name?: string }) => string,
    ownId?: string,
): boolean =>
    [...list, { id: 'others' }].some(
        (category) =>
            category.id !== ownId &&
            toComparableName(getLabel(category)) === toComparableName(name),
    );

export const getFreeGearCategoryColors = (list: CategoryConfig[]): string[] =>
    GEAR_CATEGORY_COLORS.filter(
        (color) => !list.some((category) => category.color === color),
    );

const findColorOwner = (list: CategoryConfig[], color: string | undefined) =>
    color ? list.find((category) => category.color === color) : undefined;

// Firestore rejects undefined
const withFields = (
    category: CategoryConfig,
    fields: Partial<CategoryFields>,
): CategoryConfig => {
    const result = { ...category, ...fields };
    if (result.name === undefined) delete result.name;
    return result;
};

const applyUpdate = (
    list: CategoryConfig[],
    { id, fields, base, swapWith }: CategoryChange & { type: 'update' },
): CategoryConfig[] => {
    const latest = list.find((category) => category.id === id);
    if (!latest) throw new CategoryError('deleted', {});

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
            }) as CategoryConflict,
    );
    if (conflicts.length) {
        throw new CategoryError('conflict', { conflicts, latest });
    }

    const colorOwner = fields.color
        ? list.find(
              (category) =>
                  category.id !== id && category.color === fields.color,
          )
        : undefined;
    if (colorOwner && colorOwner.id !== swapWith) {
        throw new CategoryError('color-taken', { by: colorOwner });
    }
    return list.map((category) => {
        if (category.id === id) return withFields(category, fields);
        if (category.id === colorOwner?.id) {
            return { ...category, color: latest.color };
        }
        return category;
    });
};

/** For `restore`: the items moved by deleting it, if they are still there */
export type RestoredItems = { ids: string[]; movedTo: string };

/** Which items a change moves, and where to */
export const getMovedItems = <T extends { id: string; category?: string }>(
    items: T[],
    change: CategoryChange,
    restored: RestoredItems | undefined,
    countItems: (items: T[]) => CategoryCount,
): { moved: T[]; category: string } => {
    if (change.type === 'delete') {
        const moved = items.filter(({ category }) => category === change.id);
        if (moved.length > CATEGORY_MAX_MOVED_ITEMS) {
            throw new CategoryError('too-many-items', countItems(moved));
        }
        return { moved, category: change.moveTo };
    }
    if (change.type === 'restore' && restored) {
        const ids = new Set(restored.ids);
        return {
            // the user may have moved some of them meanwhile
            moved: items.filter(
                ({ id, category }) =>
                    ids.has(id) && (category ?? 'others') === restored.movedTo,
            ),
            category: change.category.id,
        };
    }
    return { moved: [], category: 'others' };
};

/**
 * Applies a change to the latest list and returns the new one, or throws a
 * `CategoryError`. Moving items is left to whoever saves it.
 */
export const applyCategoryChange = (
    list: CategoryConfig[],
    change: CategoryChange,
    getLabel: (category: { id: string; name?: string }) => string,
): CategoryConfig[] => {
    const assertNameIsFree = (category: CategoryConfig) => {
        if (
            isCategoryNameTaken(list, getLabel(category), getLabel, category.id)
        ) {
            throw new CategoryError('name-taken', {});
        }
    };

    switch (change.type) {
        case 'create': {
            const { category } = change;
            if (list.length >= CATEGORY_LIMIT) {
                throw new CategoryError('limit', {});
            }
            assertNameIsFree(category);
            const colorOwner = findColorOwner(list, category.color);
            if (colorOwner) {
                throw new CategoryError('color-taken', { by: colorOwner });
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
                throw new CategoryError('deleted', {});
            }
            if (
                moveTo !== 'others' &&
                (moveTo === id ||
                    !list.some((category) => category.id === moveTo))
            ) {
                throw new CategoryError('target-deleted', {});
            }
            return list.filter((category) => category.id !== id);
        }
        case 'restore': {
            const { category, index } = change;
            if (list.some(({ id }) => id === category.id)) return list;
            const [freeColor] = getFreeGearCategoryColors(list);
            if (list.length >= CATEGORY_LIMIT || !freeColor) {
                throw new CategoryError('limit', {});
            }
            assertNameIsFree(category);
            const restored = findColorOwner(list, category.color)
                ? { ...category, color: freeColor }
                : category;
            return [...list.slice(0, index), restored, ...list.slice(index)];
        }
    }
};

/** Whether another device changed the list since it was shown. */
export const isCategoryListChanged = (
    shown: CategoryConfig[],
    latest: CategoryConfig[],
): boolean => !_isEqual(shown, latest);
