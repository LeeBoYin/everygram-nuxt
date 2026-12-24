<template>
    <SectionPanel v-if="visibleCategories.length > 0">
        <template #header>
            <SectionTitleBar class="px-3 lg:px-4 py-2 lg:py-4 rounded-t-xl">
                <h2 class="text-xl font-semibold text-color">{{ title }}</h2>
                <div
                    :class="[
                        'flex items-center gap-1.5 text-sm font-medium tabular-nums whitespace-nowrap',
                        sectionProgress.isComplete
                            ? 'text-success'
                            : 'text-color-light',
                    ]"
                >
                    <UIcon
                        v-if="sectionProgress.isComplete"
                        name="i-material-symbols-light-check-circle-outline-rounded"
                        class="size-6 shrink-0"
                    />
                    <span>
                        {{ sectionProgress.packed }} /
                        {{ sectionProgress.total }}
                    </span>
                </div>
            </SectionTitleBar>
        </template>

        <div
            v-for="group in visibleCategories"
            :key="group.category"
            class="flex flex-col gap-2"
        >
            <CategoryHeader
                :kind="section === 'consumables' ? 'consumable' : 'gear'"
                :category="group.category"
                show-dashed-line
            >
                <template #actions>
                    <div
                        :class="[
                            'flex items-center gap-1 text-sm tabular-nums whitespace-nowrap',
                            group.isComplete
                                ? 'text-success font-medium'
                                : 'text-color-light',
                        ]"
                    >
                        <UIcon
                            v-if="group.isComplete"
                            name="i-material-symbols-light-check-rounded"
                            class="size-4 shrink-0"
                        />
                        <span>{{ group.packed }} / {{ group.total }}</span>
                    </div>
                </template>
            </CategoryHeader>
            <div class="flex flex-col lg:ml-12">
                <TripPackingItemRow
                    v-for="row in group.rows"
                    :key="row.item.id"
                    :gear="row.item.gear"
                    :name="row.item.name"
                    :quantity="row.item.quantity"
                    :packed="row.packed"
                    @toggle="emit('toggle', section, row.item.id)"
                />
            </div>
        </div>
    </SectionPanel>
</template>

<script setup lang="ts">
type PackingItem = Pick<Consumable, 'id' | 'name' | 'quantity'> & {
    gear?: Gear;
};
type PackingCategory = GearCategory | ConsumableCategory;

const props = defineProps<
    {
        title: string;
        isPacked: (section: TripPackingSection, itemId: string) => boolean;
        showUnpackedOnly: boolean;
    } & (
        | { section: 'gears' | 'wornGears'; items: GearWithQuantity[] }
        | { section: 'consumables'; items: Consumable[] }
    )
>();

const emit = defineEmits<{
    toggle: [section: TripPackingSection, itemId: string];
}>();

const { categoryKeys } = useGearCategoryList();
const { categoryKeys: consumableCategoryKeys } = useConsumableCategoryList();
const getSortedGroups = <
    Category extends PackingCategory,
    Item extends GearWithQuantity | Consumable,
>(
    categories: Category[],
    groupedItems: Partial<Record<Category, Item[]>>,
    toPackingItem: (item: Item) => PackingItem,
) =>
    categories.flatMap((category) => {
        const items = groupedItems[category];
        return items?.length
            ? [
                  {
                      category,
                      items: dataUtils
                          .getWeightSortedItems(items)
                          .map(toPackingItem),
                  },
              ]
            : [];
    });

const sortedCategories = computed(() =>
    props.section === 'consumables'
        ? getSortedGroups(
              consumableCategoryKeys.value,
              dataUtils.groupConsumablesByCategory(
                  props.items,
                  consumableCategoryKeys.value,
              ),
              (item) => item,
          )
        : getSortedGroups(
              categoryKeys.value,
              dataUtils.groupGearsByCategory(props.items, categoryKeys.value),
              (gear) => ({
                  id: gear.id,
                  name: gear.name,
                  quantity: gear.quantity,
                  gear,
              }),
          ),
);

const sectionProgress = computed(() => {
    const { section, isPacked } = props;
    let total = 0;
    let packed = 0;
    const categories = sortedCategories.value.map(({ category, items }) => {
        let packedCount = 0;
        const rows = items.map((item) => {
            const checked = isPacked(section, item.id);
            if (checked) packedCount += 1;
            return { item, packed: checked };
        });

        total += items.length;
        packed += packedCount;
        return {
            category,
            rows,
            total: items.length,
            packed: packedCount,
            isComplete: packedCount === items.length,
        };
    });
    return {
        categories,
        total,
        packed,
        isComplete: total > 0 && packed === total,
    };
});

const visibleCategories = computed(() => {
    const { categories } = sectionProgress.value;
    if (!props.showUnpackedOnly) return categories;

    return categories
        .filter((group) => !group.isComplete)
        .map((group) => ({
            ...group,
            rows: group.rows.filter((row) => !row.packed),
        }));
});
</script>
