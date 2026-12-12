<template>
    <SectionPanel v-if="visibleCategories.length > 0">
        <template #header>
            <SectionTitleBar class="px-3 py-2 lg:py-3 border-round-top-md">
                <h2 class="text-xl lg:text-2xl">{{ title }}</h2>
                <div
                    :class="[
                        'flex align-items-center gap-1 text-sm font-medium white-space-nowrap',
                        isSectionComplete
                            ? 'text-green-600'
                            : 'text-color-light',
                    ]"
                >
                    <i v-if="isSectionComplete" class="pi pi-check-circle" />
                    <span>
                        {{ sectionStats.packed }} / {{ sectionStats.total }}
                    </span>
                </div>
            </SectionTitleBar>
        </template>

        <div
            v-for="group in visibleCategories"
            :key="group.category"
            class="flex flex-column gap-2"
        >
            <CategoryHeader :category="group.category">
                <template #actions>
                    <div
                        :class="[
                            'flex align-items-center gap-1 text-sm white-space-nowrap',
                            group.isComplete
                                ? 'text-green-600 font-medium'
                                : 'text-color-light',
                        ]"
                    >
                        <i v-if="group.isComplete" class="pi pi-check" />
                        <span>{{ group.packed }} / {{ group.total }}</span>
                    </div>
                </template>
            </CategoryHeader>
            <div class="flex flex-column lg:ml-6">
                <TripPackingItemRow
                    v-for="gear in group.visibleItems"
                    :key="gear.id"
                    :gear="gear"
                    :quantity="gear.quantity"
                    :packed="isPacked(section, gear.id)"
                    @toggle="emit('toggle', section, gear.id)"
                />
            </div>
        </div>
    </SectionPanel>
</template>

<script setup lang="ts">
const props = defineProps<{
    title: string;
    section: 'gears' | 'wornGears';
    gears: GearWithQuantity[];
    isPacked: (section: TripPackingSection, itemId: string) => boolean;
    showUnpackedOnly: boolean;
}>();

const emit = defineEmits<{
    toggle: [section: TripPackingSection, itemId: string];
}>();

const gearsByCategory = computed(() =>
    dataUtils.groupGearsByCategory(props.gears),
);

const categoryGroups = computed(() =>
    constants.GEAR_CATEGORY_KEYS.filter(
        (category) => gearsByCategory.value[category]?.length,
    ).map((category) => {
        const sortedItems = dataUtils.getWeightSortedItems(
            gearsByCategory.value[category] || [],
        );
        const packed = sortedItems.filter((gear) =>
            props.isPacked(props.section, gear.id),
        ).length;
        const total = sortedItems.length;
        const visibleItems = props.showUnpackedOnly
            ? sortedItems.filter(
                  (gear) => !props.isPacked(props.section, gear.id),
              )
            : sortedItems;
        return {
            category,
            total,
            packed,
            isComplete: total > 0 && packed === total,
            visibleItems,
        };
    }),
);

const visibleCategories = computed(() =>
    categoryGroups.value.filter((group) => group.visibleItems.length > 0),
);

const sectionStats = computed(() => {
    const total = props.gears.length;
    const packed = props.gears.filter((gear) =>
        props.isPacked(props.section, gear.id),
    ).length;
    return { total, packed };
});

const isSectionComplete = computed(
    () =>
        sectionStats.value.total > 0 &&
        sectionStats.value.packed === sectionStats.value.total,
);
</script>
