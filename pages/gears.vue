<!-- a page to list all gear the user has -->
<template>
    <PageLoading v-if="isFetchingGears" />
    <div v-else-if="visibleGears.length" class="flex flex-col gap-4 lg:gap-6">
        <!-- mobile header actions & subtitle -->
        <UserPageMobileHeader>
            <template #subtitle>
                <GearNum
                    :num="displayGears.length"
                    :lang-key="
                        isFiltered ? 'INFO_GEAR_NUM_FILTERED' : undefined
                    "
                    class="text-sm tabular-nums"
                />
            </template>
            <template #actions>
                <UButton
                    :color="isMobileSearchActive ? 'primary' : 'neutral'"
                    :variant="isMobileSearchActive ? 'soft' : 'ghost'"
                    size="md"
                    square
                    class="rounded-full"
                    icon="i-material-symbols-light-search-rounded"
                    :aria-label="$t('ACTION_SEARCH_GEARS')"
                    :aria-expanded="isMobileSearchActive"
                    @click="toggleMobileSearch"
                />
                <NuxtLink to="/archived-gears">
                    <UButton
                        color="neutral"
                        variant="ghost"
                        size="md"
                        square
                        icon="i-material-symbols-light-archive-outline-rounded"
                        :aria-label="$t('ACTION_VIEW_ARCHIVES')"
                    />
                </NuxtLink>
                <ImportGearsButton type="icon" variant="ghost" size="md" />
                <UButton
                    color="secondary"
                    variant="soft"
                    size="md"
                    square
                    class="rounded-full"
                    icon="i-material-symbols-light-add-rounded"
                    :aria-label="$t('ACTION_CREATE_GEAR')"
                    @click="() => onCreateGear()"
                />
            </template>
        </UserPageMobileHeader>

        <!-- mobile focused search bar (pinned at very top, covers AppHeader) -->
        <div
            v-if="isMobileSearchActive"
            ref="mobileSearchWrapRef"
            class="lg:hidden fixed top-0 left-0 right-0 z-[1200] bg-surface-ground px-4 flex items-center gap-2"
            style="height: var(--app-header-height)"
        >
            <SearchTextInput
                v-model="filterValue"
                size="large"
                :placeholder="$t('ACTION_SEARCH_GEARS')"
                class="flex-1 min-w-0"
            />
            <UButton
                color="neutral"
                variant="outline"
                size="lg"
                square
                icon="i-material-symbols-light-close-rounded"
                :aria-label="$t('ACTION_CANCEL')"
                class="shrink-0 bg-surface-card"
                @click="closeMobileSearch"
            />
        </div>

        <!-- header toolbar (desktop, sticky) -->
        <div
            class="hidden lg:grid grid-cols-12 gap-4 lg:gap-6 items-center lg:sticky lg:z-20 lg:bg-surface-ground/95 lg:backdrop-blur-sm lg:py-3 lg:-my-3"
            style="top: var(--app-header-height)"
        >
            <!-- left count (desktop) -->
            <div :class="sidebarClass">
                <GearNum
                    :num="displayGears.length"
                    :lang-key="
                        isFiltered ? 'INFO_GEAR_NUM_FILTERED' : undefined
                    "
                    class="px-2.5 text-base tabular-nums"
                />
            </div>
            <!-- right search & actions -->
            <div :class="mainClass">
                <div
                    :class="[
                        'flex flex-col gap-3',
                        'md:flex-row-reverse md:justify-between md:items-center',
                    ]"
                >
                    <div class="flex justify-between items-center gap-2.5">
                        <GearNum
                            :num="displayGears.length"
                            :lang-key="
                                isFiltered
                                    ? 'INFO_GEAR_NUM_FILTERED'
                                    : undefined
                            "
                            class="md:hidden text-base tabular-nums"
                        />
                        <div class="flex items-center gap-2.5">
                            <!-- view archive -->
                            <NuxtLink to="/archived-gears">
                                <UButton
                                    color="neutral"
                                    :variant="
                                        isLargeScreen ? 'ghost' : 'outline'
                                    "
                                    size="lg"
                                    icon="i-material-symbols-light-archive-outline-rounded"
                                    :square="!isLargeScreen"
                                    :label="
                                        isLargeScreen
                                            ? $t('ACTION_VIEW_ARCHIVES')
                                            : undefined
                                    "
                                />
                            </NuxtLink>
                            <!-- import gears -->
                            <ImportGearsButton
                                :type="isLargeScreen ? 'text' : 'icon'"
                            />
                            <!-- create gear (Primary CTA: Sky Blue) -->
                            <UButton
                                color="secondary"
                                size="lg"
                                icon="i-material-symbols-light-add-rounded"
                                :label="
                                    isLargeScreen
                                        ? $t('ACTION_CREATE_GEAR')
                                        : $t('ACTION_CREATE')
                                "
                                @click="() => onCreateGear()"
                            />
                        </div>
                    </div>
                    <SearchTextInput
                        v-model="filterValue"
                        size="large"
                        :placeholder="$t('ACTION_SEARCH_GEARS')"
                        class="flex-1 md:flex-none md:w-80"
                    />
                </div>
            </div>
        </div>

        <!-- body -->
        <EmptyState
            v-if="isFiltered && !displayGears.length"
            :title="$t('INFO_NO_GEARS_FOUND')"
            image-src="/image/empty-gear.png"
        />
        <div v-else class="grid grid-cols-12 gap-4 lg:gap-6">
            <!-- left category index sidebar -->
            <aside :class="[sidebarClass, 'md:pr-4 lg:pr-6']">
                <nav
                    class="flex flex-col gap-0.5 sticky z-10"
                    style="top: calc(var(--app-header-height) + 4.5rem)"
                >
                    <button
                        v-for="category in displayGearCategories"
                        :key="category"
                        type="button"
                        :class="[
                            'flex items-center justify-between gap-2 w-full px-2.5 py-2 rounded-lg text-left text-base transition-colors duration-150 cursor-pointer',
                            'text-color hover:bg-eg-brown-200/60 dark:hover:bg-surface-hover',
                            { 'opacity-45': !gearsGroupByCategory[category] },
                        ]"
                        @click="scrollToCategory(category)"
                    >
                        <span class="flex items-center gap-3 min-w-0">
                            <GearCategoryAvatar
                                :category="category"
                                size="medium"
                                class="shrink-0"
                            />
                            <span class="truncate">
                                {{ gearCategoryToLabel(category) }}
                            </span>
                        </span>
                        <span
                            class="text-sm text-color-lighter tabular-nums shrink-0"
                        >
                            {{ gearsGroupByCategory[category]?.length || 0 }}
                        </span>
                    </button>
                </nav>
            </aside>

            <!-- main grouped gear lists -->
            <div :class="mainClass">
                <div class="flex flex-col gap-4">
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

                    <section
                        v-for="(category, index) in displayGearCategories"
                        :id="`category-section-${category}`"
                        :key="category"
                        style="
                            scroll-margin-top: calc(
                                var(--app-header-height) + 1rem
                            );
                        "
                    >
                        <!-- Populated category: clean section header (no bottom line) + bordered card grid -->
                        <div
                            v-if="gearsGroupByCategory[category]?.length"
                            :class="[
                                'flex flex-col gap-3',
                                {
                                    'mb-5 lg:mb-6': hasExtraBottomGap(
                                        category,
                                        index,
                                    ),
                                },
                            ]"
                        >
                            <div
                                v-sticky-near-top
                                :class="[
                                    'gears-category-sticky flex items-center justify-between gap-2.5 lg:gap-3 py-1.5 lg:py-2 sticky z-10 bg-surface-ground/95 backdrop-blur-sm transition-[top] duration-300 ease-out',
                                    {
                                        'gears-category-sticky--with-search':
                                            isMobileSearchActive,
                                    },
                                ]"
                            >
                                <div
                                    class="flex items-center gap-2 lg:gap-3 min-w-0"
                                >
                                    <GearCategoryAvatar
                                        :category="category"
                                        :size="
                                            isLargeScreen ? 'medium' : 'small'
                                        "
                                        class="shrink-0"
                                    />
                                    <h2
                                        class="text-base lg:text-lg font-semibold text-color truncate"
                                    >
                                        {{ gearCategoryToLabel(category) }}
                                    </h2>
                                    <span
                                        class="text-xs lg:text-sm text-color-lighter tabular-nums shrink-0"
                                    >
                                        ({{
                                            gearsGroupByCategory[category]
                                                .length
                                        }})
                                    </span>
                                </div>
                                <div class="hidden lg:flex items-center shrink-0">
                                    <UButton
                                        color="neutral"
                                        variant="ghost"
                                        size="md"
                                        square
                                        icon="i-material-symbols-light-add-rounded"
                                        class="text-color-light hover:text-color"
                                        :aria-label="$t('ACTION_CREATE_GEAR')"
                                        @click="onCreateGear({ category })"
                                    />
                                </div>
                            </div>

                            <GearCardList
                                :gears="
                                    dataUtils.getWeightSortedItems(
                                        gearsGroupByCategory[category],
                                    )
                                "
                            >
                                <template #gear-card="{ gear }">
                                    <GearCardHorizontal
                                        :id="`gear-card-${gear.id}`"
                                        :gear="gear"
                                        :action-items="[
                                            'edit',
                                            'archive',
                                            'delete',
                                        ]"
                                        photo-clickable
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

                        <!-- Empty category: compact unobtrusive bar -->
                        <div
                            v-else
                            class="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 rounded-xl border border-dashed border-surface-border bg-surface-card/40 text-color-lighter"
                        >
                            <div
                                class="flex items-center gap-3 opacity-60 min-w-0"
                            >
                                <GearCategoryAvatar
                                    :category="category"
                                    size="medium"
                                    class="shrink-0"
                                />
                                <h2 class="text-base font-normal truncate">
                                    {{ gearCategoryToLabel(category) }}
                                </h2>
                            </div>
                            <UButton
                                color="neutral"
                                variant="ghost"
                                size="md"
                                square
                                icon="i-material-symbols-light-add-rounded"
                                class="text-color-lighter hover:text-color"
                                :aria-label="$t('ACTION_CREATE_GEAR')"
                                @click="onCreateGear({ category })"
                            />
                        </div>
                    </section>
                </div>
            </div>
        </div>
    </div>
    <EmptyState
        v-else
        :title="$t('INFO_NO_USER_GEARS')"
        :description="$t('INFO_NO_USER_GEARS_DESC')"
        image-src="/image/empty-gear.png"
    >
        <template #actions>
            <UButton
                color="secondary"
                icon="i-material-symbols-light-add-rounded"
                class="rounded-lg"
                :label="$t('ACTION_CREATE_GEAR')"
                @click="() => onCreateGear()"
            />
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

const hasExtraBottomGap = (category: GearCategory, index: number) => {
    const nextCategory = displayGearCategories.value[index + 1];
    return !!(
        gearsGroupByCategory.value[category]?.length &&
        nextCategory &&
        gearsGroupByCategory.value[nextCategory]?.length
    );
};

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

const isMobileSearchOpen = ref(false);
const mobileSearchWrapRef = ref<HTMLElement | null>(null);
const isMobileSearchActive = computed(
    () => isMobileSearchOpen.value || !!filterValue.value,
);

const toggleMobileSearch = async () => {
    if (isMobileSearchActive.value) {
        closeMobileSearch();
        return;
    }
    isMobileSearchOpen.value = true;
    await nextTick();
    mobileSearchWrapRef.value?.querySelector('input')?.focus();
};

const closeMobileSearch = () => {
    filterValue.value = '';
    isMobileSearchOpen.value = false;
};

useHead({
    title: i18n.t('PAGE_GEARS'),
});
</script>

<style scoped>
.gears-category-sticky {
    top: var(--sticky-header-offset, var(--app-header-height));
}

.gears-category-sticky--with-search {
    top: var(--app-header-height);
}

@media (min-width: 1024px) {
    .gears-category-sticky,
    .gears-category-sticky--with-search {
        top: calc(var(--app-header-height) + 4rem);
    }
}
</style>
