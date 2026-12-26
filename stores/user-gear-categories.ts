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
        const { callFunction } = useCallable();
        const { $i18n } = useNuxtApp();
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
            save: async ({ change, restored, ...options }) => {
                if (change.type !== 'delete' && change.type !== 'restore') {
                    return saveGearCategoryChange({ ...options, change });
                }
                // the backend moves the gears together with it
                try {
                    return await callFunction<SavedCategoryChange>(
                        'changeGearCategory',
                        { change, restored, locale: $i18n.locale.value },
                    );
                } catch (error) {
                    throw toCategoryError(error);
                }
            },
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
