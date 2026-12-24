// Turns values of the app into the fixed ones the analytics schema accepts.
// Never an id, a name or a raw count.
import { CONSUMABLE_CATEGORY_KEYS } from './constants/consumable-categories.ts';
import { isCustomGearCategoryId } from './constants/gear-categories.ts';

export const toImportSize = (num: number) => {
    if (num <= 10) return '1-10';
    return num <= 30 ? '11-30' : '31+';
};

export const toGearCategoryParam = (category: string) =>
    isCustomGearCategoryId(category) ? 'custom' : category;

export const toConsumableCategoryParam = (category: string) =>
    (CONSUMABLE_CATEGORY_KEYS as string[]).includes(category)
        ? category
        : 'custom';

/** Whether the next gear is the first one of the library */
export const isFirstLibraryGear = (gears: readonly Gear[]) =>
    gears.every(({ isForOneTrip }) => isForOneTrip);
