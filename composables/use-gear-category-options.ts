import { intersection as _intersection } from 'lodash-es';

/**
 * The categories a gear can be put in, in display order. Forms read them from
 * here only, so user defined categories have a single place to plug into.
 */
export default function useGearCategoryOptions() {
    const { gearCategoryToLabel } = useLangUtils();

    const isGearCategory = (value: unknown): value is GearCategory =>
        constants.GEAR_CATEGORY_KEYS.includes(value as GearCategory);

    const getCategoryOptions = (allowed?: GearCategory[]) =>
        (allowed
            ? _intersection(constants.GEAR_CATEGORY_KEYS, allowed)
            : constants.GEAR_CATEGORY_KEYS
        ).map((value) => ({ value, label: gearCategoryToLabel(value) }));

    return { isGearCategory, getCategoryOptions };
}
