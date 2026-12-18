<!-- Interactive 1:1 visual preview of /gears with mock data (no auth/emulator required) -->
<template>
    <div class="flex flex-col gap-4 lg:gap-6">
        <!-- Preview notice bar -->
        <div
            class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-eg-blue-100/80 border border-eg-blue-200 text-sm text-eg-blue-800"
        >
            <div class="flex items-center gap-2">
                <UIcon
                    name="i-material-symbols-light-visibility-outline-rounded"
                    class="size-4 text-eg-blue-600 shrink-0"
                />
                <span>
                    <strong>/gears 視覺預覽模式</strong>（使用範例裝備資料，搜尋、卡片 Hover 與左側分類跳轉皆可實際操作）
                </span>
            </div>
            <NuxtLink
                to="/design-system"
                class="inline-flex items-center gap-1 text-eg-blue-700 hover:underline"
            >
                <UIcon name="i-material-symbols-light-arrow-back-rounded" class="size-4" />
                <span>返回 Design System</span>
            </NuxtLink>
        </div>

        <!-- header toolbar (matches pages/gears.vue) -->
        <div class="grid grid-cols-12 gap-4 lg:gap-6 items-center">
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
                            <UButton
                                color="neutral"
                                :variant="isLargeScreen ? 'ghost' : 'outline'"
                                size="lg"
                                icon="i-material-symbols-light-archive-outline-rounded"
                                :square="!isLargeScreen"
                                :label="
                                    isLargeScreen
                                        ? $t('ACTION_VIEW_ARCHIVES')
                                        : undefined
                                "
                            />
                            <UButton
                                color="neutral"
                                variant="outline"
                                size="lg"
                                icon="i-material-symbols-light-upload-rounded"
                                :square="!isLargeScreen"
                                :label="
                                    isLargeScreen
                                        ? $t('ACTION_IMPORT_GEARS')
                                        : undefined
                                "
                            />
                            <UButton
                                color="secondary"
                                size="lg"
                                icon="i-material-symbols-light-add-rounded"
                                :label="
                                    isLargeScreen
                                        ? $t('ACTION_CREATE_GEAR')
                                        : $t('ACTION_CREATE')
                                "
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
            image-src="/image/empty-gear.jpg"
        />
        <div v-else class="grid grid-cols-12 gap-4 lg:gap-6">
            <!-- left category index sidebar -->
            <aside :class="[sidebarClass, 'md:pr-4 lg:pr-6']">
                <nav
                    class="flex flex-col gap-0.5 sticky z-10"
                    style="top: calc(var(--app-header-height) + 1rem)"
                >
                    <button
                        v-for="category in displayGearCategories"
                        :key="category"
                        type="button"
                        :class="[
                            'flex items-center justify-between gap-2 w-full px-2.5 py-2 rounded-lg text-left text-base transition-colors duration-150 cursor-pointer',
                            'text-color hover:bg-eg-brown-200/60',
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
                    <section
                        v-for="(category, index) in displayGearCategories"
                        :id="`preview-category-${category}`"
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
                                class="flex items-center justify-between gap-3 py-2 sticky z-10 bg-surface-ground/95 backdrop-blur-sm"
                                style="top: var(--app-header-height)"
                            >
                                <div class="flex items-center gap-3 min-w-0">
                                    <GearCategoryAvatar
                                        :category="category"
                                        size="medium"
                                        class="shrink-0"
                                    />
                                    <h2
                                        class="text-lg font-semibold text-color truncate"
                                    >
                                        {{ gearCategoryToLabel(category) }}
                                    </h2>
                                    <span
                                        class="text-sm text-color-lighter tabular-nums shrink-0"
                                    >
                                        ({{
                                            gearsGroupByCategory[category]
                                                .length
                                        }})
                                    </span>
                                </div>
                                <div class="flex items-center shrink-0">
                                    <UButton
                                        color="neutral"
                                        variant="ghost"
                                        size="md"
                                        square
                                        icon="i-material-symbols-light-add-rounded"
                                        class="text-color-light hover:text-color"
                                        :aria-label="$t('ACTION_CREATE_GEAR')"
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
                                        :gear="gear"
                                        :photo-clickable="false"
                                    >
                                        <template #actions>
                                            <UButton
                                                color="neutral"
                                                variant="ghost"
                                                size="sm"
                                                square
                                                icon="i-material-symbols-light-more-horiz"
                                                class="text-color-lighter hover:text-color"
                                                aria-label="More actions"
                                            />
                                        </template>
                                        <template #info-left>
                                            <GearWeightTag
                                                :weight="gear.weight"
                                                size="sm"
                                            />
                                        </template>
                                        <template #info-right>
                                            <span
                                                class="text-sm text-color-lighter tabular-nums"
                                            >
                                                {{ gear.privateNote }}
                                            </span>
                                        </template>
                                    </GearCardHorizontal>
                                </template>
                            </GearCardList>
                        </div>

                        <!-- Empty category -->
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
                            />
                        </div>
                    </section>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { groupBy as _groupBy } from 'lodash-es';

definePageMeta({
    layout: 'public-page',
});

useHead({
    title: 'Gears Preview — Everygram Design System',
});

const { gearCategoryToLabel } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();

const filterValue = ref('');
const isFiltered = computed(() => filterValue.value.trim().length > 0);

const mockGears: Gear[] = [
    // packs
    {
        id: 'p1',
        name: 'Mariposa 60 Backpack',
        brand: { custom: 'Gossamer Gear' },
        category: 'packs',
        weight: 890,
        role: {},
        description: '輕量化主背包，含鋁條與坐墊背板',
        privateNote: '使用 11 次 · NT$ 8,900 · 2 年',
    },
    {
        id: 'p2',
        name: 'Pack Liner Waterproof 50L',
        brand: { custom: 'Nylofume' },
        category: 'packs',
        weight: 28,
        role: {},
        description: '背包內防水袋',
        privateNote: '使用 14 次 · NT$ 120',
    },
    // shelter
    {
        id: 'sh1',
        name: 'X-Mid 1 Solid',
        brand: { custom: 'Durston Gear' },
        category: 'shelter',
        weight: 825,
        role: {},
        description: '雙登山杖搭設單人四季帳，含營繩',
        privateNote: '使用 8 次 · NT$ 9,600 · 1 年',
    },
    {
        id: 'sh2',
        name: 'Mini Groundhog Stakes (×6)',
        brand: { custom: 'MSR' },
        category: 'shelter',
        weight: 60,
        role: {},
        description: 'Y 型輕量鋁合金營釘 6 支',
        privateNote: '使用 16 次 · NT$ 780',
    },
    {
        id: 'sh3',
        name: 'Tyvek Groundsheet',
        brand: { custom: 'DuPont' },
        category: 'shelter',
        weight: 112,
        role: {},
        description: '防潮地布 210 × 90 cm',
        privateNote: '使用 10 次',
    },
    // sleeping
    {
        id: 'sl1',
        name: 'Down Hugger 800 #3',
        brand: { custom: 'Montbell' },
        category: 'sleeping',
        weight: 531,
        role: {},
        description: '800 FP 羽絨睡袋，三季高山適用',
        privateNote: '使用 9 次 · NT$ 9,200 · 2 年',
    },
    {
        id: 'sl2',
        name: 'NeoAir XLite NXT Regular',
        brand: { custom: 'Therm-a-Rest' },
        category: 'sleeping',
        weight: 370,
        role: {},
        description: 'R 值 4.5 充氣睡墊，含打氣袋',
        privateNote: '使用 12 次 · NT$ 6,800 · 1 年',
    },
    {
        id: 'sl3',
        name: 'Aeros Ultralight Pillow Regular',
        brand: { custom: 'Sea to Summit' },
        category: 'sleeping',
        weight: 60,
        role: {},
        description: '超輕量充氣枕頭',
        privateNote: '使用 15 次 · NT$ 1,150',
    },
    {
        id: 'sl4',
        name: 'Thinlight Foam Pad 1/8"',
        brand: { custom: 'Gossamer Gear' },
        category: 'sleeping',
        weight: 64,
        role: {},
        description: '薄蛋殼墊，防刺穿與營地坐墊',
        privateNote: '使用 6 次 · NT$ 850',
    },
    // clothing
    {
        id: 'cl1',
        name: 'Plasma 1000 Down Jacket',
        brand: { custom: 'Montbell' },
        category: 'clothing',
        weight: 130,
        role: {},
        description: '1000 FP 超輕量羽絨中層',
        privateNote: '使用 13 次 · NT$ 7,800 · 3 年',
    },
    {
        id: 'cl2',
        name: 'Versalite Rain Jacket',
        brand: { custom: 'Montbell' },
        category: 'clothing',
        weight: 182,
        role: {},
        description: 'GORE-TEX Infinium 風雨衣，含腋下拉鍊',
        privateNote: '使用 10 次 · NT$ 6,200 · 2 年',
    },
    {
        id: 'cl3',
        name: 'Alpha Direct 90 Hoodie',
        brand: { custom: 'Senchi Designs' },
        category: 'clothing',
        weight: 124,
        role: {},
        description: '高透氣行進保暖中層',
        privateNote: '使用 7 次 · NT$ 3,100',
    },
    // cooking
    {
        id: 'ck1',
        name: 'Ti-Lite 550ml Pot',
        brand: { custom: 'TOAKS' },
        category: 'cooking',
        weight: 72,
        role: {},
        description: '超輕鈦鍋含蓋，單人煮水用',
        privateNote: '使用 18 次 · NT$ 1,050 · 3 年',
    },
    {
        id: 'ck2',
        name: 'BRS-3000T Ultralight Stove',
        brand: { custom: 'BRS' },
        category: 'cooking',
        weight: 25,
        role: {},
        description: '25g 鈦合金攻頂爐頭',
        privateNote: '使用 18 次 · NT$ 450 · 3 年',
    },
];

const displayGears = computed(() => {
    const keyword = filterValue.value.trim().toLowerCase();
    if (!keyword) return mockGears;
    return mockGears.filter(
        (gear) =>
            gear.name.toLowerCase().includes(keyword) ||
            (gear.brand?.custom?.toLowerCase().includes(keyword) ?? false) ||
            (gear.description?.toLowerCase().includes(keyword) ?? false),
    );
});

const gearsGroupByCategory = computed(() =>
    _groupBy(displayGears.value, 'category'),
);

const displayGearCategories = computed(() => {
    if (isFiltered.value) {
        return constants.GEAR_CATEGORY_KEYS.filter(
            (category) => gearsGroupByCategory.value[category]?.length,
        );
    }
    return constants.GEAR_CATEGORY_KEYS;
});

const hasExtraBottomGap = (category: GearCategory, index: number) => {
    const nextCategory = displayGearCategories.value[index + 1];
    return !!(
        gearsGroupByCategory.value[category]?.length &&
        nextCategory &&
        gearsGroupByCategory.value[nextCategory]?.length
    );
};

const scrollToCategory = (category: string) => {
    const el = document.getElementById(`preview-category-${category}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const sidebarClass = 'hidden md:block md:col-span-3 lg:col-span-2';
const mainClass = 'col-span-12 md:col-span-9 lg:col-span-10';
</script>
