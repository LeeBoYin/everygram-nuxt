<template>
    <SectionPanel v-if="visibleCategories.length > 0">
        <template #header>
            <SectionTitleBar class="px-4 py-2 lg:py-4 rounded-t-xl">
                <h2 class="text-xl font-semibold text-color">{{ title }}</h2>
                <div
                    :class="[
                        'flex items-center gap-1.5 text-sm font-medium tabular-nums whitespace-nowrap',
                        isSectionComplete
                            ? 'text-[#4a7c59]'
                            : 'text-color-light',
                    ]"
                >
                    <UIcon
                        v-if="isSectionComplete"
                        name="i-material-symbols-light-check-circle-outline-rounded"
                        class="size-5 shrink-0"
                    />
                    <span>
                        {{ sectionStats.packed }} / {{ sectionStats.total }}
                    </span>
                </div>
            </SectionTitleBar>
        </template>

        <div
            v-for="group in visibleCategories"
            :key="group.category"
            class="flex flex-col gap-2"
        >
            <CategoryHeader :category="group.category" show-dashed-line>
                <template #actions>
                    <div
                        :class="[
                            'flex items-center gap-1 text-sm tabular-nums whitespace-nowrap',
                            group.isComplete
                                ? 'text-[#4a7c59] font-medium'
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
