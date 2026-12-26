import { computed, unref, type MaybeRef } from 'vue';
import {
    GEAR_CATEGORY_KEYS,
    resolveGearCategories,
} from '../utils/constants/gear-categories.ts';
import {
    CONSUMABLE_CATEGORY_KEYS,
    resolveConsumableCategories,
} from '../utils/constants/consumable-categories.ts';
import dataUtils from '../utils/data-utils.ts';

type TripItem = GearWithQuantity | Consumable;

type CategoryGroup<T extends TripItem> = {
    category: T['category'];
    items: T[];
    weight: number;
};

export type TripSection<T extends TripItem> = {
    categories: CategoryGroup<T>[];
    chartCategories: CategoryGroup<T>[];
    weight: number;
};

function summarize<T extends TripItem>(
    items: T[],
    order: T['category'][],
    getWeight: (item: T) => number,
): TripSection<T> {
    const groups = new Map<T['category'], CategoryGroup<T>>();
    let weight = 0;
    for (const item of items) {
        const category = order.includes(item.category)
            ? item.category
            : 'others';
        let group = groups.get(category);
        if (!group) {
            group = { category, items: [], weight: 0 };
            groups.set(category, group);
        }
        const itemWeight = getWeight(item);
        group.items.push(item);
        group.weight += itemWeight;
        weight += itemWeight;
    }

    // Tables follow the configured order. Equal chart weights retain input order.
    return {
        categories: order.flatMap((category) => groups.get(category) ?? []),
        chartCategories: [...groups.values()],
        weight,
    };
}

export default function useTripSections(
    gears: MaybeRef<GearWithQuantity[]>,
    wornGears: MaybeRef<GearWithQuantity[]>,
    consumables: MaybeRef<Consumable[]>,
    categoryKeys: MaybeRef<GearCategory[]> = GEAR_CATEGORY_KEYS,
    consumableCategoryKeys: MaybeRef<
        ConsumableCategory[]
    > = CONSUMABLE_CATEGORY_KEYS,
) {
    const gearSection = (items: MaybeRef<GearWithQuantity[]>) =>
        computed(() =>
            summarize(
                unref(items),
                unref(categoryKeys),
                (gear) => (+gear.weight || 0) * gear.quantity,
            ),
        );

    const base = gearSection(gears);
    const worn = gearSection(wornGears);
    const supplies = computed(() =>
        summarize(
            unref(consumables),
            unref(consumableCategoryKeys),
            dataUtils.getConsumableWeight,
        ),
    );

    return computed(() => ({
        gears: base.value,
        wornGears: worn.value,
        consumables: supplies.value,
        packWeight: base.value.weight + supplies.value.weight,
    }));
}

export type TripSections = ReturnType<typeof useTripSections>['value'];

// Both public routes use only the published snapshot, including its quantities.
export function useTripShareSections(share: TripShare | null) {
    return useTripSections(
        Object.values(share?.gears ?? {}),
        Object.values(share?.wornGears ?? {}),
        Object.values(share?.consumables ?? {}),
        [
            ...resolveGearCategories(share?.gearCategories).map(({ id }) => id),
            'others',
        ],
        [
            ...resolveConsumableCategories(share?.consumableCategories).map(
                ({ id }) => id,
            ),
            'others',
        ],
    );
}
