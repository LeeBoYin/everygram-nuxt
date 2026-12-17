<!-- a page to list all gear the user has -->
<template>
    <PageLoading v-if="isFetchingGears" />
    <div v-else-if="visibleGears.length" class="flex flex-col gap-2 lg:gap-4">
        <!-- header -->
        <div class="grid grid-cols-12 gap-4 items-center">
            <!-- left -->
            <div :class="sidebarClass">
                <GearNum
                    :num="displayGears.length"
                    :lang-key="
                        isFiltered ? 'INFO_GEAR_NUM_FILTERED' : undefined
                    "
                    class="px-6"
                />
            </div>
            <!-- right -->
            <div :class="mainClass">
                <div
                    :class="[
                        'flex flex-col gap-4',
                        'md:flex-row-reverse md:justify-between md:items-center',
                    ]"
                >
                    <div class="flex justify-between items-center">
                        <GearNum
                            :num="displayGears.length"
                            :lang-key="
                                isFiltered
                                    ? 'INFO_GEAR_NUM_FILTERED'
                                    : undefined
                            "
                            class="md:hidden"
                        />
                        <div class="flex items-center gap-2">
                            <!-- view archive -->
                            <NuxtLink to="/archived-gears">
                                <UButton
                                    color="secondary"
                                    :variant="
                                        isLargeScreen ? 'ghost' : 'outline'
                                    "
                                    :square="!isLargeScreen"
                                    class="rounded-full"
                                    :label="
                                        isLargeScreen
                                            ? $t('ACTION_VIEW_ARCHIVES')
                                            : undefined
                                    "
                                >
                                    <template #leading>
                                        <i class="pi pi-box" />
                                    </template>
                                </UButton>
                            </NuxtLink>
                            <!-- import gears -->
                            <ImportGearsButton
                                :type="isLargeScreen ? 'text' : 'icon'"
                            />
                            <!-- create gear -->
                            <UButton
                                color="secondary"
                                class="rounded-full"
                                :label="
                                    isLargeScreen
                                        ? $t('ACTION_CREATE_GEAR')
                                        : $t('ACTION_CREATE')
                                "
                                @click="() => onCreateGear()"
                            >
                                <template #leading>
                                    <i class="pi pi-plus" />
                                </template>
                            </UButton>
                        </div>
                    </div>
                    <SearchTextInput
                        v-model="filterValue"
                        :placeholder="$t('ACTION_SEARCH_GEARS')"
                        class="flex-1 md:flex-none bg-surface-200 dark:bg-surface-600 border-0"
                    />
                </div>
            </div>
        </div>
        <!-- body -->
        <EmptyState
            v-if="isFiltered && !displayGears.length"
            :title="$t('INFO_NO_GEARS_FOUND')"
            image-src="/image/empty-gear.jpg"
        />
        <div v-else class="grid grid-cols-12 gap-4">
            <!-- sidebar -->
            <div :class="sidebarClass">
                <div
                    class="flex flex-col gap-1 items-start sticky z-10"
                    style="top: var(--app-header-height)"
                >
                    <UButton
                        v-for="category in displayGearCategories"
                        :key="category"
                        :label="`${gearCategoryToLabel(category)} (${gearsGroupByCategory[category]?.length || 0})`"
                        variant="ghost"
                        size="sm"
                        :class="[
                            'py-2 text-color justify-start text-left w-full',
                            { 'opacity-50': !gearsGroupByCategory[category] },
                        ]"
                        @click="scrollToCategory(category)"
                    >
                        <template #leading>
                            <GearCategoryAvatar
                                :category="category"
                                size="medium"
                                class="mr-3 flex-none"
                            />
                        </template>
                    </UButton>
                </div>
            </div>
            <!-- main -->
            <div :class="mainClass">
                <div class="flex flex-col gap-6">
                    <TapePanel
                        v-if="
                            !isFiltered &&
                            (anniversaryGearList.length > 0 ||
                                upcomingAnniversaryGears.length > 0)
                        "
                    >
                        <AnniversaryGearList
                            @gear-clicked="scrollGearCardIntoView"
                        />
                    </TapePanel>
                    <div
                        v-for="category in displayGearCategories"
                        :id="`category-section-${category}`"
                        :key="category"
                        class="flex flex-col gap-4"
                        style="scroll-margin-top: var(--app-header-height)"
                    >
                        <CategoryHeader
                            :class="{
                                'opacity-50': !gearsGroupByCategory[category],
                            }"
                            :category="category"
                            class="py-2"
                            sticky
                            sticky-theme="app-background"
                        >
                            <template #actions>
                                <ActionButtonsGroup
                                    text
                                    type="icon"
                                    size="small"
                                    :actions="[
                                        {
                                            icon: 'pi pi-plus',
                                            label: $t('ACTION_CREATE_GEAR'),
                                            onClick: () =>
                                                onCreateGear({ category }),
                                        },
                                    ]"
                                />
                            </template>
                        </CategoryHeader>
                        <GearCardList
                            v-if="gearsGroupByCategory[category]"
                            class="pb-2"
                            :gears="
                                dataUtils.getWeightSortedItems(
                                    gearsGroupByCategory[category],
                                )
                            "
                        >
                            <!-- pb-2 for avoiding card shadow from leaking -->
                            <template #gear-card="{ gear }">
                                <GearCardHorizontal
                                    :id="`gear-card-${gear.id}`"
                                    :gear="gear"
                                    :action-items="[
                                        'edit',
                                        'archive',
                                        'delete',
                                    ]"
                                    photoClickable
                                    @gear-edit="onEditGear"
                                    @gear-archive="onArchiveGear"
                                    @gear-delete="confirmDeleteGear"
                                >
                                    <template #info-left>
                                        <GearInfos
                                            :gear="gear"
                                            :infos="['weight']"
                                        />
                                    </template>
                                    <template #info-right>
                                        <GearInfos
                                            :gear="gear"
                                            :infos="[
                                                'usedCount',
                                                'price',
                                                'age',
                                            ]"
                                            class="text-color-lighter"
                                        />
                                    </template>
                                </GearCardHorizontal>
                            </template>
                        </GearCardList>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <EmptyState
        v-else
        :title="$t('INFO_NO_USER_GEARS')"
        :description="$t('INFO_NO_USER_GEARS_DESC')"
        image-src="/image/empty-gear.jpg"
    >
        <template #actions>
            <UButton
                color="secondary"
                class="rounded-full"
                :label="$t('ACTION_CREATE_GEAR')"
                @click="() => onCreateGear()"
            >
                <template #leading>
                    <i class="pi pi-plus" />
                </template>
            </UButton>
            <ImportGearsButton type="text" />
        </template>
    </EmptyState>
    <GearEditorDialog />
    <GearArchiveDialog />
</template>

<script setup lang="ts">
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'user-page',
});

const { gearCategoryToLabel } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();
const i18n = useI18n();

// for GearEditor
const { onCreateGear, onEditGear } = useEditGear();
// for GearArchive
const { onArchiveGear } = useArchiveGear();
// for delete gear
const { confirmDeleteGear } = useDeleteGear();

// for display gears
const {
    visibleGears,
    isFetchingGears,
    filterValue,
    isFiltered,
    displayGears,
    gearsGroupByCategory,
    displayGearCategories,
    anniversaryGearList,
    upcomingAnniversaryGears,
} = useDisplayGears();

onMounted(() => {
    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_GEARS_PAGE);
});

// for scroll into view
const scrollToCategory = (category: string) => {
    const sectionElement = document.getElementById(
        `category-section-${category}`,
    );
    if (!sectionElement) {
        return;
    }
    sectionElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
    });
};

const scrollGearCardIntoView = (gear: Gear) => {
    const gearCardElement = document.getElementById(`gear-card-${gear.id}`);
    if (!gearCardElement) {
        return;
    }
    gearCardElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
    });
};

const sidebarClass = 'hidden md:block md:col-span-3 lg:col-span-2';
const mainClass = 'col-span-12 md:col-span-9 lg:col-span-10';

useHead({
    title: i18n.t('PAGE_GEARS'),
});
</script>
