<template>
    <PageLoading v-if="isFetchingGears" />
    <div v-else-if="visibleGears.length" class="grid grid-cols-12 gap-4">
        <div class="col-span-12 lg:col-span-10 lg:col-start-2">
            <div class="flex flex-col gap-2 lg:gap-4">
                <h1>⚠️ Working in Progress ⚠️</h1>
                <SectionPanel
                    v-for="category in displayGearCategories"
                    :id="`category-section-${category}`"
                    :key="category"
                    :class="{
                        'opacity-50': !gearsGroupByCategory[category],
                    }"
                    style="scroll-margin-top: var(--app-header-height)"
                >
                    <template #header>
                        <CategoryHeader
                            :category="category"
                            class="p-4 rounded-md"
                            sticky
                            sticky-theme="surface-glass"
                        />
                    </template>
                    <template v-if="gearsGroupByCategory[category]" #default>
                        <GearEditDataTable
                            :gears="gearsGroupByCategory[category]"
                            @gear-cell-edit-complete="onCellEditComplete"
                        />
                    </template>
                </SectionPanel>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});

// for display gears
const {
    visibleGears,
    isFetchingGears,
    gearsGroupByCategory,
    displayGearCategories,
} = useDisplayGears();

useSeoMeta({
    robots: 'noindex, nofollow',
});

const userGearsStore = useUserGearsStore();
const onCellEditComplete = async (e: {
    data: Gear;
    newValue: any;
    field: string;
}) => {
    const { data, newValue, field } = e;
    switch (field) {
        case 'name':
            await userGearsStore.updateGear({
                id: data.id,
                gearData: {
                    name: newValue,
                },
            });
            break;
        case 'weight':
            await userGearsStore.updateGear({
                id: data.id,
                gearData: {
                    // a cleared input gives null
                    weight: newValue ?? 0,
                },
            });
            break;
        // TODO: handle other fields
    }
};
</script>
