<template>
    <EmptyState
        v-if="isFiltered && !sections.length"
        :title="$t('INFO_NO_GEARS_FOUND')"
        image-src="/image/empty-search.webp"
    />
    <div v-else class="@container">
        <div class="grid grid-cols-12 gap-4 lg:gap-6">
            <!-- left category index sidebar -->
            <aside class="hidden lg:@min-[60rem]:block col-span-2 pr-6">
                <nav
                    class="library-index flex flex-col sticky z-10"
                    :style="{
                        '--index-top': stickyToolbar
                            ? 'calc(var(--app-header-height) + 4.5rem)'
                            : 'calc(var(--app-header-height) + 1rem)',
                    }"
                >
                    <!-- scrolls on its own when the screen is too low -->
                    <div
                        class="library-index__list min-h-0 flex flex-col gap-0.5 overflow-y-auto overscroll-contain"
                    >
                        <button
                            v-for="{ category, gears } in sections"
                            :key="category"
                            type="button"
                            :class="[
                                'flex items-center justify-between gap-2 w-full shrink-0 px-2.5 py-2 rounded-lg text-left text-base transition-colors duration-150 cursor-pointer',
                                'text-color hover:bg-eg-brown-200/60 dark:hover:bg-surface-hover',
                                { 'opacity-45': !gears.length },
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
                                {{ gears.length }}
                            </span>
                        </button>
                    </div>
                    <UButton
                        v-if="canManageCategories"
                        to="/gear-categories"
                        color="neutral"
                        variant="outline"
                        block
                        class="mt-4 shrink-0"
                        icon="i-material-symbols-light-folder-managed-outline-rounded"
                        :label="$t('PAGE_GEAR_CATEGORIES')"
                    />
                </nav>
            </aside>

            <!-- main grouped gear lists -->
            <div class="col-span-12 lg:@min-[60rem]:col-span-10">
                <div class="flex flex-col gap-4">
                    <slot name="before-categories" />
                    <section
                        v-for="(
                            { category, gears, startIndex }, index
                        ) in sections"
                        :id="`${idPrefix}-${category}`"
                        :key="category"
                        style="
                            scroll-margin-top: calc(
                                var(--app-header-height) + 1rem
                            );
                        "
                    >
                        <!-- Populated category: clean section header (no bottom line) + bordered card grid -->
                        <div
                            v-if="gears.length"
                            :class="[
                                'flex flex-col gap-3',
                                {
                                    'mb-5 lg:mb-6':
                                        sections[index + 1]?.gears.length,
                                },
                            ]"
                        >
                            <div
                                v-sticky-near-top
                                :class="[
                                    'gears-category-sticky flex items-center justify-between gap-2.5 lg:gap-3 py-1.5 lg:py-2 sticky z-10 bg-surface-ground transition-[top] duration-300 ease-out',
                                    {
                                        'gears-category-sticky--with-search':
                                            isMobileSearchActive ||
                                            !stickyToolbar,
                                        'gears-category-sticky--with-toolbar':
                                            stickyToolbar,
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
                                        ({{ gears.length }})
                                    </span>
                                </div>
                                <div
                                    class="hidden lg:flex items-center shrink-0"
                                >
                                    <UButton
                                        color="neutral"
                                        variant="ghost"
                                        size="md"
                                        square
                                        icon="i-material-symbols-light-add-rounded"
                                        class="text-color-light hover:text-color"
                                        :aria-label="$t('ACTION_CREATE_GEAR')"
                                        @click="emit('create', category)"
                                    />
                                </div>
                            </div>

                            <GearCardList :gears="gears">
                                <template
                                    #gear-card="{ gear, index: gearIndex }"
                                >
                                    <!-- as tall as a card, so nothing moves -->
                                    <div
                                        v-if="
                                            startIndex + gearIndex >=
                                            renderedNum
                                        "
                                        :data-gear-id="gear.id"
                                        class="h-[5.75rem] lg:h-[8.25rem] rounded-xl border border-surface-border bg-surface-card"
                                    ></div>
                                    <GearCardHorizontal
                                        v-else
                                        :id="`gear-card-${gear.id}`"
                                        :gear="gear"
                                        :action-items="[
                                            'edit',
                                            'archive',
                                            'delete',
                                        ]"
                                        clickable
                                        :is-active="gear.id === activeGearId"
                                        @gear-click="emit('gear-click', $event)"
                                        @gear-edit="emit('gear-edit', $event)"
                                        @gear-archive="
                                            emit('gear-archive', $event)
                                        "
                                        @gear-delete="
                                            emit('gear-delete', $event)
                                        "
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
                                                :used-count="
                                                    usageCounts.get(gear.id)
                                                "
                                                :infos="
                                                    isLargeScreen
                                                        ? [
                                                              'usedCount',
                                                              'price',
                                                              'age',
                                                          ]
                                                        : ['usedCount']
                                                "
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
                                @click="emit('create', category)"
                            />
                        </div>
                    </section>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = withDefaults(
    defineProps<{
        categories: GearCategory[];
        groups: Partial<Record<GearCategory, Gear[]>>;
        usageCounts: ReadonlyMap<string, number>;
        isFiltered: boolean;
        idPrefix?: string;
        stickyToolbar?: boolean;
        isMobileSearchActive?: boolean;
        canManageCategories?: boolean;
        /** The gear that is open in the docked panel */
        activeGearId?: string;
    }>(),
    {
        idPrefix: 'category-section',
    },
);
const emit = defineEmits<{
    create: [category: GearCategory];
    'gear-click': [gear: Gear];
    'gear-edit': [gear: Gear];
    'gear-archive': [gear: Gear];
    'gear-delete': [gear: Gear];
}>();
const { gearCategoryToLabel } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();

const sections = computed(() => {
    let startIndex = 0;
    return props.categories.map((category) => {
        const group = props.groups[category];
        const gears = group ? dataUtils.getWeightSortedItems(group) : [];
        const section = { category, gears, startIndex };
        startIndex += gears.length;
        return section;
    });
});
const renderedNum = useGradualRendering(() =>
    sections.value.reduce((sum, { gears }) => sum + gears.length, 0),
);

const scrollToCategory = (category: GearCategory) => {
    document.getElementById(`${props.idPrefix}-${category}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
    });
};
</script>

<style scoped>
.library-index {
    top: var(--index-top);
    /* it starts a bit lower before the page is scrolled */
    max-height: calc(100dvh - var(--index-top) - 2.5rem);
}

.library-index__list {
    scrollbar-width: thin;
}

.gears-category-sticky {
    top: var(--sticky-header-offset, var(--app-header-height));
}

.gears-category-sticky--with-search {
    top: var(--app-header-height);
}

@media (min-width: 1024px) {
    .gears-category-sticky--with-toolbar {
        top: calc(var(--app-header-height) + 4rem);
    }
}
</style>
