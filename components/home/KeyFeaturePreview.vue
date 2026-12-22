<template>
    <div
        class="w-full rounded-2xl bg-surface-ground border border-surface-border p-4 lg:p-6 select-none"
    >
        <!-- Variant 1: Gears Library -->
        <div
            v-if="variant === 'gears'"
            class="grid grid-cols-12 gap-4 items-start"
        >
            <!-- Mini category sidebar -->
            <div class="hidden sm:flex sm:col-span-4 flex-col gap-1">
                <div
                    v-for="(item, idx) in gearSidebarItems"
                    :key="item.category"
                    :class="[
                        'flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm',
                        idx === 0
                            ? 'bg-eg-brown-200/70 dark:bg-[#c4b299]/18 text-color font-medium'
                            : 'text-color-light',
                    ]"
                >
                    <span class="flex items-center gap-2.5 min-w-0">
                        <GearCategoryAvatar
                            :category="item.category"
                            size="small"
                        />
                        <span class="truncate">{{
                            gearCategoryToLabel(item.category)
                        }}</span>
                    </span>
                    <span class="text-color-lighter tabular-nums">
                        {{ item.count }}
                    </span>
                </div>
            </div>

            <!-- Main category + gear cards -->
            <div class="col-span-12 sm:col-span-8 flex flex-col gap-3">
                <div class="flex items-center gap-3">
                    <GearCategoryAvatar category="packs" size="medium" />
                    <span class="text-lg font-semibold text-color">
                        {{ gearCategoryToLabel('packs') }}
                    </span>
                    <span class="text-sm text-color-lighter tabular-nums">
                        (4)
                    </span>
                </div>

                <div
                    v-for="card in sampleGearCards"
                    :key="card.name"
                    class="rounded-xl bg-surface-card border border-surface-border p-3.5 flex flex-col gap-2.5"
                >
                    <div class="flex items-start gap-3">
                        <div
                            class="size-12 rounded-lg bg-surface-subtle border border-surface-border flex items-center justify-center text-color-lightest shrink-0"
                        >
                            <UIcon
                                name="i-material-symbols-light-backpack-outline"
                                class="size-6"
                            />
                        </div>
                        <div class="flex-1 min-w-0">
                            <div class="text-xs text-color-light truncate">
                                {{ card.brand }}
                            </div>
                            <div
                                class="text-base font-medium text-color truncate"
                            >
                                {{ card.name }}
                            </div>
                            <div class="text-sm text-color-light truncate">
                                {{ card.desc }}
                            </div>
                        </div>
                        <UIcon
                            name="i-material-symbols-light-more-vert"
                            class="size-6 text-color-lighter shrink-0"
                        />
                    </div>
                    <div
                        class="flex items-center justify-between gap-2 pt-2 border-t border-surface-border"
                    >
                        <GearWeightTag :weight="card.weight" size="sm" />
                        <span
                            class="inline-flex items-center gap-1 text-sm text-color-lighter tabular-nums"
                        >
                            <UIcon
                                name="i-material-symbols-light-landscape-outline-rounded"
                                class="size-4"
                            />
                            {{ card.usedCount }}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Variant 2: Trip Planning & Weight Analysis -->
        <div
            v-else-if="variant === 'trip'"
            class="grid grid-cols-12 gap-4 items-start"
        >
            <!-- Weight summary board (top on mobile, right on sm+) -->
            <div
                class="col-span-12 sm:col-span-5 order-1 sm:order-2 bg-surface-card rounded-xl overflow-hidden"
            >
                <div class="p-4 flex flex-col gap-3">
                    <div
                        class="flex items-baseline justify-between text-base font-semibold text-color"
                    >
                        <span>{{ $t('LABEL_PACK_WEIGHT') }}</span>
                        <span class="tabular-nums">6.48 kg</span>
                    </div>
                    <div class="flex flex-col gap-2">
                        <div
                            v-for="bar in sampleWeightBars"
                            :key="bar.category"
                            class="flex items-center gap-2 text-xs text-color"
                        >
                            <span
                                class="h-2.5 rounded-sm shrink-0"
                                :style="{
                                    width: bar.barWidth,
                                    backgroundColor: bar.color,
                                }"
                            />
                            <span class="truncate text-color-light">{{
                                gearCategoryToLabel(bar.category)
                            }}</span>
                            <DashedLine />
                            <span class="tabular-nums whitespace-nowrap">{{
                                bar.weight
                            }}</span>
                        </div>
                    </div>
                    <div class="flex flex-col gap-1 pt-1">
                        <div
                            class="bg-surface-subtle/70 px-3 py-2 rounded-t-lg flex justify-between text-xs"
                        >
                            <span class="text-color-light">{{
                                $t('LABEL_BASE_WEIGHT')
                            }}</span>
                            <span class="font-medium text-color tabular-nums"
                                >4.62 kg</span
                            >
                        </div>
                        <div
                            class="bg-surface-subtle/70 px-3 py-2 rounded-b-lg flex justify-between text-xs"
                        >
                            <span class="text-color-light">{{
                                $t('LABEL_CONSUMABLES')
                            }}</span>
                            <span class="font-medium text-color tabular-nums"
                                >1.86 kg</span
                            >
                        </div>
                    </div>
                </div>
                <div class="p-4 border-t border-surface-border">
                    <div
                        class="bg-surface-subtle/70 px-3 py-2 rounded-lg flex justify-between text-xs"
                    >
                        <span class="text-color-light">{{
                            $t('LABEL_WORN_GEARS')
                        }}</span>
                        <span class="font-medium text-color tabular-nums"
                            >1.15 kg</span
                        >
                    </div>
                </div>
            </div>

            <!-- Gear list board (bottom on mobile, left on sm+) -->
            <div
                class="col-span-12 sm:col-span-7 order-2 sm:order-1 bg-surface-card rounded-xl p-4 flex flex-col gap-4"
            >
                <div class="flex items-center justify-between">
                    <span class="text-lg font-semibold text-color">
                        {{ $t('LABEL_BASE') }}
                    </span>
                    <span
                        class="inline-flex items-center gap-1 text-sm text-color-light"
                    >
                        <UIcon
                            name="i-material-symbols-light-add-rounded"
                            class="size-4"
                        />
                        {{ $t('ACTION_ADD_FROM_GEARS') }}
                    </span>
                </div>

                <div
                    v-for="group in sampleTripGroups"
                    :key="group.category"
                    class="flex flex-col gap-2"
                >
                    <div class="flex items-center gap-2.5">
                        <GearCategoryAvatar
                            :category="group.category"
                            size="small"
                        />
                        <span class="text-sm font-semibold text-color">
                            {{ gearCategoryToLabel(group.category) }}
                        </span>
                        <DashedLine />
                        <span class="text-sm text-color-light tabular-nums">
                            {{ formatWeight(group.totalWeight) }}
                        </span>
                    </div>
                    <div
                        v-for="item in group.items"
                        :key="item.name"
                        class="flex items-center justify-between gap-2 py-2 border-b border-surface-border last:border-b-0"
                    >
                        <div class="min-w-0">
                            <div class="text-xs text-color-light">
                                {{ item.brand }}
                            </div>
                            <div
                                class="text-sm font-medium text-color truncate"
                            >
                                {{ item.name }}
                            </div>
                        </div>
                        <span
                            class="text-sm text-color tabular-nums whitespace-nowrap"
                        >
                            {{ formatWeight(item.weight) }}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Variant 3: Trip Cards + Share Action Highlight -->
        <div v-else class="flex flex-col gap-4">
            <!-- Share Action Bar -->
            <div
                class="bg-surface-card rounded-xl border border-surface-border p-4 flex flex-col gap-3"
            >
                <div class="flex items-center justify-between gap-2">
                    <div
                        class="flex items-center gap-2 text-sm font-semibold text-color"
                    >
                        <UIcon
                            name="i-material-symbols-light-language"
                            class="size-6 text-eg-blue-600 dark:text-[#9eb2c9]"
                        />
                        <span>{{ $t('INFO_TRIP_HAS_BEEN_PUBLISHED') }}</span>
                    </div>
                    <span
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-eg-blue-500 text-white dark:bg-[#9eb2c9] dark:text-[#141210] text-xs font-medium"
                    >
                        <UIcon
                            name="i-material-symbols-light-share-outline"
                            class="size-4"
                        />
                        {{ $t('ACTION_SHARE') }}
                    </span>
                </div>
                <div
                    class="flex items-center gap-2 rounded-lg bg-surface-subtle border border-surface-border px-3 py-2 text-xs text-color-light"
                >
                    <span class="truncate font-mono flex-1">
                        https://everygram.app/trip-share/46LstZnOvvRuYj5og0RT
                    </span>
                    <span
                        class="inline-flex items-center justify-center size-7 rounded-md bg-surface-card border border-surface-border text-color shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-content-copy-outline-rounded"
                            class="size-4"
                        />
                    </span>
                </div>
            </div>

            <!-- Trip List Cards (matching TripCard.vue) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                    v-for="trip in sampleTripCards"
                    :key="trip.title"
                    class="rounded-xl overflow-hidden bg-surface-card border border-surface-border flex flex-col"
                >
                    <div
                        class="relative aspect-16/10 bg-surface-subtle overflow-hidden"
                    >
                        <template
                            v-if="
                                trip.image ===
                                constants.DEFAULT_TRIP_BANNER_IMAGE_PATH
                            "
                        >
                            <img
                                :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                                :alt="trip.title"
                                class="w-full h-full object-cover dark:hidden"
                                loading="lazy"
                            />
                            <img
                                :src="
                                    constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH
                                "
                                :alt="trip.title"
                                class="w-full h-full object-cover hidden dark:block"
                                loading="lazy"
                            />
                        </template>
                        <img
                            v-else
                            :src="trip.image"
                            :alt="trip.title"
                            class="w-full h-full object-cover"
                            loading="lazy"
                        />
                        <span
                            class="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-normal bg-eg-blue-100 text-eg-blue-700 dark:bg-[#221f1c]/90 dark:text-[#9eb2c9]"
                        >
                            <UIcon
                                name="i-material-symbols-light-language"
                                class="size-3.5"
                            />
                            {{ $t('LABEL_PUBLIC') }}
                        </span>
                    </div>
                    <div
                        class="p-3.5 flex-1 flex flex-col justify-between gap-2.5"
                    >
                        <div class="flex flex-col gap-1">
                            <div
                                class="text-base font-semibold text-color line-clamp-1"
                            >
                                {{ trip.title }}
                            </div>
                            <div class="text-xs text-color-light tabular-nums">
                                {{ trip.date }} ·
                                {{
                                    $t(
                                        'INFO_DAYS',
                                        { num: trip.days },
                                        trip.days,
                                    )
                                }}
                            </div>
                        </div>
                        <div
                            class="flex items-center justify-between gap-2 pt-1"
                        >
                            <GearWeightTag :weight="trip.weight" size="sm" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    variant: 'gears' | 'trip' | 'share';
}>();

const { gearCategoryToLabel, formatWeight } = useLangUtils();

const gearSidebarItems: { category: GearCategory; count: number }[] = [
    { category: 'packs', count: 4 },
    { category: 'clothing', count: 14 },
    { category: 'shelter', count: 3 },
    { category: 'sleeping', count: 6 },
    { category: 'cooking', count: 5 },
    { category: 'hydration', count: 4 },
    { category: 'tools', count: 6 },
    { category: 'electronics', count: 3 },
];

const sampleGearCards = [
    {
        brand: 'Yamatomichi',
        name: 'THREE',
        desc: '45L Ultralight Frameless Pack',
        weight: 617,
        usedCount: 9,
    },
    {
        brand: 'Hyperlite Mountain Gear',
        name: 'Southwest 40',
        desc: 'Dyneema Composite Waterproof Pack',
        weight: 879,
        usedCount: 5,
    },
    {
        brand: 'Gossamer Gear',
        name: 'Mariposa 60',
        desc: 'Lightweight Thru-Hiking Backpack',
        weight: 912,
        usedCount: 12,
    },
];

const sampleTripGroups: {
    category: GearCategory;
    totalWeight: number;
    items: { brand: string; name: string; weight: number }[];
}[] = [
    {
        category: 'sleeping',
        totalWeight: 1055,
        items: [
            { brand: 'Montbell', name: 'Down Hugger 800 #3', weight: 531 },
            { brand: 'Therm-a-Rest', name: 'NeoAir XLite NXT', weight: 319 },
            {
                brand: 'Sea to Summit',
                name: 'Aeros Ultralight Pillow',
                weight: 60,
            },
        ],
    },
    {
        category: 'shelter',
        totalWeight: 540,
        items: [
            { brand: 'Durston Gear', name: 'X-Mid 1 Pro', weight: 440 },
            { brand: 'MSR', name: 'Groundhog Mini Stakes (6)', weight: 60 },
        ],
    },
];

const sampleWeightBars: {
    category: GearCategory;
    barWidth: string;
    color: string;
    weight: string;
}[] = [
    {
        category: 'clothing',
        barWidth: '42px',
        color: '#c48f5a',
        weight: '1.62 kg',
    },
    {
        category: 'sleeping',
        barWidth: '28px',
        color: '#6b7b9c',
        weight: '1.06 kg',
    },
    {
        category: 'shelter',
        barWidth: '22px',
        color: '#9d8b73',
        weight: '680 g',
    },
    { category: 'packs', barWidth: '18px', color: '#7a8a99', weight: '617 g' },
    {
        category: 'cooking',
        barWidth: '14px',
        color: '#b07d7d',
        weight: '380 g',
    },
    {
        category: 'electronics',
        barWidth: '10px',
        color: '#d4be74',
        weight: '265 g',
    },
];

const sampleTripCards = [
    {
        title: 'Kungsleden Ultralight',
        date: '2026/09/08 ~ 2026/09/12',
        days: 5,
        weight: 6480,
        image: constants.DEFAULT_TRIP_BANNER_IMAGE_PATH,
    },
    {
        title: '聖稜線 O 聖四日重裝',
        date: '2026/10/16 ~ 2026/10/19',
        days: 4,
        weight: 8120,
        image: '/image/home-hero-1x.jpg',
    },
];
</script>
