<!-- a page to list all gear the user has -->
<template>
    <GearListSkeleton v-if="isFetchingGears" />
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
                    size="lg"
                    square
                    icon="i-material-symbols-light-search-rounded"
                    :aria-label="$t('ACTION_SEARCH_GEARS')"
                    :aria-expanded="isMobileSearchActive"
                    @click="toggleMobileSearch"
                />
                <NuxtLink to="/archived-gears">
                    <UButton
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        square
                        icon="i-material-symbols-light-inventory-2-outline-rounded"
                        :aria-label="$t('ACTION_VIEW_ARCHIVES')"
                    />
                </NuxtLink>
                <ImportGearsButton
                    @import-csv="isImportDialogOpen = true"
                    type="icon"
                    variant="ghost"
                    size="lg"
                />
                <UButton
                    color="secondary"
                    size="lg"
                    square
                    class="rounded-full"
                    icon="i-material-symbols-light-add-rounded"
                    :aria-label="$t('ACTION_CREATE_GEAR')"
                    @click="onCreateGear()"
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

        <GearLibraryToolbar
            v-model="filterValue"
            :count="displayGears.length"
            :is-filtered="isFiltered"
            v-slot="{ isNarrow }"
        >
            <!-- view archive: only an icon next to an open gear -->
            <UTooltip
                :text="$t('ACTION_VIEW_ARCHIVES')"
                :content="{ side: 'bottom' }"
                :disabled="!isNarrow"
            >
                <NuxtLink to="/archived-gears">
                    <UButton
                        color="neutral"
                        :variant="isLargeScreen ? 'ghost' : 'outline'"
                        size="lg"
                        icon="i-material-symbols-light-inventory-2-outline-rounded"
                        :square="!isLargeScreen || isNarrow"
                        :label="
                            isLargeScreen && !isNarrow
                                ? $t('ACTION_VIEW_ARCHIVES')
                                : undefined
                        "
                        :aria-label="$t('ACTION_VIEW_ARCHIVES')"
                    />
                </NuxtLink>
            </UTooltip>
            <!-- import gears -->
            <ImportGearsButton
                @import-csv="isImportDialogOpen = true"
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
                @click="onCreateGear()"
            />
        </GearLibraryToolbar>
        <GearLibrarySections
            :categories="displayGearCategories"
            :groups="gearsGroupByCategory"
            :is-filtered="isFiltered"
            :is-mobile-search-active="isMobileSearchActive"
            :usage-counts="usageCounts"
            sticky-toolbar
            can-manage-categories
            :active-gear-id="gearId"
            @gear-click="toggleGear"
            @gear-edit="openGear($event, { edit: true })"
            @gear-archive="onArchiveGear"
            @gear-delete="confirmDeleteGear"
            @create="onCreateGear({ category: $event })"
        >
            <template #before-categories>
                <TapePanel
                    v-if="
                        !isFiltered &&
                        (anniversaryGearList.length > 0 ||
                            upcomingAnniversaryGears.length > 0)
                    "
                >
                    <AnniversaryGearList
                        :anniversary-gear-list="anniversaryGearList"
                        :upcoming-anniversary-gears="upcomingAnniversaryGears"
                        @gear-clicked="scrollGearCardIntoView"
                    />
                </TapePanel>
            </template>
        </GearLibrarySections>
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
                @click="onCreateGear()"
            />
            <ImportGearsButton
                @import-csv="isImportDialogOpen = true"
                type="text"
            />
        </template>
    </EmptyState>
    <ImportGearsDialog
        :is-open="isImportDialogOpen"
        @close="isImportDialogOpen = false"
    />
    <GearPanel ref="gearPanel" docked />
    <GearArchiveDialog />
</template>

<script setup lang="ts">
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'user-page',
});

const isImportDialogOpen = ref(false);
const usageCounts = useGearUsageCounts();
const { isLargeScreen } = useDeviceMeta();
const i18n = useI18n();

// for GearPanel
const { gearId, openCreate, openGear, toggleGear } = useGearPanel();
const gearPanel = useTemplateRef('gearPanel');
const onCreateGear = (options?: Parameters<typeof openCreate>[0]) =>
    gearPanel.value?.closeThen(() => openCreate(options));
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
