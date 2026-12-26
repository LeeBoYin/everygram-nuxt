import {
    CONSUMABLE_CATEGORY_KEYS,
    resolveConsumableCategories,
} from '~/utils/constants/consumable-categories';

/** The consumable categories of the user, kept up to date with other devices. */
export const useUserConsumableCategoriesStore = defineStore(
    'userConsumableCategoriesStore',
    () => {
        const { trips } = storeToRefs(useUserTripsStore());
        const itemCategories = computed(() =>
            Object.fromEntries(
                trips.value.flatMap(({ id, consumables }) =>
                    Object.entries(consumables ?? {}).map(
                        ([key, { category }]) => [
                            toMovedConsumableId(id, key),
                            category,
                        ],
                    ),
                ),
            ),
        );
        const list = useUserCategoryList<ConsumableCategoryConfig>({
            itemCategories,
            field: 'consumableCategories',
            defaultIds: CONSUMABLE_CATEGORY_KEYS,
            labelPrefix: 'CONSUMABLE_CATEGORY',
            resolve: resolveConsumableCategories,
            save: (options) =>
                saveConsumableCategoryChange({
                    ...options,
                    tripIds: getTripIds(options.change, options.restored),
                }),
        });

        /** The consumables of all trips */
        const counts = computed(() => {
            const ids = new Set<string>(
                list.categories.value.map(({ id }) => id),
            );
            const result: Record<string, CategoryCount> = {};
            trips.value.forEach(({ id: tripId, consumables }) => {
                const idsInTrip = new Set<string>();
                Object.keys(consumables ?? {}).forEach((key) => {
                    const category =
                        list.shownItemCategories.value[
                            toMovedConsumableId(tripId, key)
                        ]!;
                    const id = ids.has(category) ? category : 'others';
                    const count = (result[id] ??= { total: 0, trips: 0 });
                    count.total += 1;
                    if (!idsInTrip.has(id)) count.trips! += 1;
                    idsInTrip.add(id);
                });
            });
            return result;
        });

        const getTripIds = (
            change: CategoryChange,
            restored?: RestoredItems,
        ) => {
            if (change.type === 'delete') {
                return trips.value
                    .filter(({ consumables }) =>
                        Object.values(consumables ?? {}).some(
                            ({ category }) => category === change.id,
                        ),
                    )
                    .map(({ id }) => id);
            }
            return [...new Set(restored?.ids.map(getTripIdOfMoved))];
        };

        return { ...list, counts };
    },
);
