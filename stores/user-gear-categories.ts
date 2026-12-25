import {
    GEAR_CATEGORY_KEYS,
    findGearCategory,
    resolveGearCategories,
} from '~/utils/constants/gear-categories';

/** The gear categories of the user, kept up to date with other devices. */
export const useUserGearCategoriesStore = defineStore(
    'userGearCategoriesStore',
    () => {
        const { gears } = storeToRefs(useUserGearsStore());
        const itemCategories = computed(() =>
            Object.fromEntries(
                gears.value.map(({ id, category }) => [
                    id,
                    category ?? 'others',
                ]),
            ),
        );
        const list = useUserCategoryList<GearCategoryConfig>({
            itemCategories,
            field: 'gearCategories',
            defaultIds: GEAR_CATEGORY_KEYS,
            labelPrefix: 'GEAR_CATEGORY',
            resolve: resolveGearCategories,
            save: saveGearCategoryChange,
        });

        /** Including archived gears and the ones for a single trip */
        const counts = computed(() => {
            const result: Record<string, CategoryCount> = {};
            gears.value.forEach(({ id: gearId, isArchived }) => {
                const category = list.shownItemCategories.value[gearId];
                const id =
                    findGearCategory(list.categories.value, category)?.id ??
                    'others';
                const count = (result[id] ??= { total: 0, archived: 0 });
                count.total += 1;
                if (isArchived) count.archived! += 1;
            });
            return result;
        });

        return { ...list, counts };
    },
);
