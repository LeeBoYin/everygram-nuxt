/**
 * The categories a gear can be put in, in display order.
 */
export default function useGearCategoryOptions() {
    const { gearCategoryToLabel } = useLangUtils();
    const { categoryKeys } = useGearCategoryList();

    const getCategoryOptions = () =>
        categoryKeys.value.map((value) => ({
            value,
            label: gearCategoryToLabel(value),
        }));

    return { getCategoryOptions };
}
