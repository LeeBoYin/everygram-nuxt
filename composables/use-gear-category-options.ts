import { intersection as _intersection } from 'lodash-es';

/**
 * The categories a gear can be put in, in display order.
 */
export default function useGearCategoryOptions() {
    const { gearCategoryToLabel } = useLangUtils();
    const { categoryKeys } = useGearCategoryList();

    const getCategoryOptions = (allowed?: GearCategory[]) =>
        (allowed
            ? _intersection(categoryKeys.value, allowed)
            : categoryKeys.value
        ).map((value) => ({ value, label: gearCategoryToLabel(value) }));

    return { getCategoryOptions };
}
