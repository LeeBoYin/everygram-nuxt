<template>
    <div class="relative max-w-5xl mx-auto pt-2 pb-4 md:pb-6 select-none">
        <!-- Desktop Monitor (Center) -->
        <div class="w-[88%] md:w-[76%] mx-auto">
            <div
                class="rounded-2xl border-[6px] lg:border-[10px] border-eg-brown-300 bg-surface-ground overflow-hidden"
            >
                <!-- Mini browser/app header -->
                <div
                    class="bg-surface-card border-b border-surface-border px-3 py-1.5 flex items-center justify-between"
                >
                    <div
                        class="flex items-center gap-1.5 text-[10px] text-color-light"
                    >
                        <UIcon
                            name="i-material-symbols-light-arrow-back-rounded"
                            class="size-3"
                        />
                        <span>{{ $t('ACTION_BACK_TO_TRIPS') }}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <span
                            class="size-4 rounded-full bg-eg-brown-200 dark:bg-surface-border inline-block"
                        />
                        <span class="text-[10px] font-medium text-color">
                            Everygram
                        </span>
                    </div>
                </div>

                <!-- Desktop Trip Content -->
                <div class="p-3 lg:p-4 flex flex-col gap-3">
                    <!-- Banner + Header -->
                    <div class="bg-surface-card rounded-lg overflow-hidden">
                        <div
                            class="relative h-20 lg:h-28 bg-surface-subtle overflow-hidden"
                        >
                            <img
                                :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                                alt="Trip Banner"
                                class="w-full h-full object-cover dark:hidden"
                                loading="lazy"
                            />
                            <img
                                :src="
                                    constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH
                                "
                                alt="Trip Banner"
                                class="w-full h-full object-cover hidden dark:block"
                                loading="lazy"
                            />
                            <span
                                class="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-card border border-surface-border text-[9px] text-color"
                            >
                                <UIcon
                                    name="i-material-symbols-light-image-outline-rounded"
                                    class="size-2.5"
                                />
                                {{ $t('ACTION_CHANGE_PHOTO') }}
                            </span>
                        </div>
                        <div
                            class="px-3 py-2.5 flex items-center justify-between gap-2"
                        >
                            <div>
                                <div
                                    class="text-xs lg:text-sm font-semibold text-color"
                                >
                                    Kungsleden Ultralight
                                </div>
                                <div
                                    class="inline-flex items-center gap-1 text-[9px] text-color-light bg-surface-subtle rounded px-1.5 py-0.5 mt-1 tabular-nums"
                                >
                                    2026/09/08 ~ 2026/09/12 · 5D
                                </div>
                            </div>
                            <div class="hidden sm:flex items-center gap-1.5">
                                <span
                                    class="inline-flex items-center gap-1 px-2 py-1 rounded border border-surface-border text-[9px] text-color"
                                >
                                    <UIcon
                                        name="i-material-symbols-light-share-outline"
                                        class="size-2.5"
                                    />
                                    {{ $t('ACTION_SHARE') }}
                                </span>
                                <span
                                    class="inline-flex items-center justify-center size-5 rounded border border-surface-border text-color-light"
                                >
                                    <UIcon
                                        name="i-material-symbols-light-more-vert"
                                        class="size-3"
                                    />
                                </span>
                            </div>
                        </div>
                    </div>

                    <!-- 2-col Main + Side -->
                    <div class="grid grid-cols-12 gap-3 items-start">
                        <!-- Main gear list -->
                        <div
                            class="col-span-12 sm:col-span-7 bg-surface-card rounded-lg p-3 flex flex-col gap-2"
                        >
                            <div class="flex items-center justify-between">
                                <span
                                    class="text-[11px] font-semibold text-color"
                                >
                                    {{ $t('LABEL_BASE') }}
                                </span>
                                <span class="text-[9px] text-color-light">
                                    + {{ $t('ACTION_ADD_FROM_GEARS') }}
                                </span>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <GearCategoryAvatar
                                    category="packs"
                                    size="small"
                                />
                                <span
                                    class="text-[10px] font-semibold text-color"
                                >
                                    {{ gearCategoryToLabel('packs') }}
                                </span>
                                <DashedLine />
                                <span
                                    class="text-[9px] text-color-light tabular-nums"
                                >
                                    617 g
                                </span>
                            </div>
                            <div
                                v-for="item in desktopSampleItems"
                                :key="item.name"
                                class="flex items-center justify-between gap-2 py-1.5 border-b border-surface-border last:border-b-0"
                            >
                                <div class="min-w-0">
                                    <div class="text-[8px] text-color-light">
                                        {{ item.brand }}
                                    </div>
                                    <div
                                        class="text-[10px] font-medium text-color truncate"
                                    >
                                        {{ item.name }}
                                    </div>
                                </div>
                                <span
                                    class="text-[9px] text-color tabular-nums shrink-0"
                                >
                                    {{ item.weight }}
                                </span>
                            </div>
                        </div>

                        <!-- Side weight info -->
                        <div
                            class="hidden sm:flex sm:col-span-5 bg-surface-card rounded-lg p-3 flex-col gap-2"
                        >
                            <div
                                class="flex items-baseline justify-between text-[11px] font-semibold text-color"
                            >
                                <span>{{ $t('LABEL_PACK_WEIGHT') }}</span>
                                <span class="tabular-nums">6.48 kg</span>
                            </div>
                            <div class="flex flex-col gap-1.5">
                                <div
                                    v-for="bar in sampleBars"
                                    :key="bar.category"
                                    class="flex items-center gap-1.5 text-[8px] text-color"
                                >
                                    <span
                                        class="h-2 rounded-sm shrink-0"
                                        :style="{
                                            width: bar.w,
                                            backgroundColor: bar.color,
                                        }"
                                    />
                                    <span class="truncate text-color-light">{{
                                        gearCategoryToLabel(bar.category)
                                    }}</span>
                                    <DashedLine />
                                    <span
                                        class="tabular-nums whitespace-nowrap"
                                        >{{ bar.weight }}</span
                                    >
                                </div>
                            </div>
                            <div class="flex flex-col gap-0.5 pt-1">
                                <div
                                    class="bg-surface-subtle/70 px-2 py-1 rounded-t flex justify-between text-[8px]"
                                >
                                    <span class="text-color-light">{{
                                        $t('LABEL_BASE_WEIGHT')
                                    }}</span>
                                    <span
                                        class="font-medium text-color tabular-nums"
                                        >4.62 kg</span
                                    >
                                </div>
                                <div
                                    class="bg-surface-subtle/70 px-2 py-1 rounded-b flex justify-between text-[8px]"
                                >
                                    <span class="text-color-light">{{
                                        $t('LABEL_CONSUMABLES')
                                    }}</span>
                                    <span
                                        class="font-medium text-color tabular-nums"
                                        >1.86 kg</span
                                    >
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Tablet (Bottom Left, md+) -->
        <div
            class="hidden md:block absolute left-0 bottom-2 w-[27%] z-10 rounded-2xl border-[6px] border-eg-brown-300 bg-surface-ground overflow-hidden"
        >
            <div
                class="bg-surface-card border-b border-surface-border px-2.5 py-1 flex items-center justify-between"
            >
                <UIcon
                    name="i-material-symbols-light-arrow-back-rounded"
                    class="size-3 text-color-light"
                />
                <div class="flex items-center gap-1">
                    <UIcon
                        name="i-material-symbols-light-share-outline"
                        class="size-3 text-color-light"
                    />
                    <UIcon
                        name="i-material-symbols-light-more-vert"
                        class="size-3 text-color-light"
                    />
                </div>
            </div>
            <div class="p-2.5 flex flex-col gap-2">
                <div class="bg-surface-card rounded-lg overflow-hidden">
                    <img
                        :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                        alt="Tablet Preview"
                        class="w-full h-14 object-cover dark:hidden"
                        loading="lazy"
                    />
                    <img
                        :src="constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH"
                        alt="Tablet Preview"
                        class="w-full h-14 object-cover hidden dark:block"
                        loading="lazy"
                    />
                    <div class="p-2">
                        <div
                            class="text-[10px] font-semibold text-color truncate"
                        >
                            Kungsleden Ultralight
                        </div>
                        <div
                            class="text-[8px] text-color-light mt-0.5 tabular-nums"
                        >
                            2026/09/08 · 5D
                        </div>
                    </div>
                </div>
                <div
                    class="bg-surface-card rounded-lg p-2.5 flex flex-col gap-1.5"
                >
                    <div
                        class="flex items-baseline justify-between text-[10px] font-semibold text-color"
                    >
                        <span>{{ $t('LABEL_PACK_WEIGHT') }}</span>
                        <span class="tabular-nums">6.48 kg</span>
                    </div>
                    <div
                        v-for="bar in sampleBars.slice(0, 4)"
                        :key="bar.category"
                        class="flex items-center gap-1 text-[8px]"
                    >
                        <span
                            class="h-1.5 rounded-sm shrink-0"
                            :style="{
                                width: bar.w,
                                backgroundColor: bar.color,
                            }"
                        />
                        <span class="truncate text-color-light">{{
                            gearCategoryToLabel(bar.category)
                        }}</span>
                        <DashedLine />
                        <span class="tabular-nums">{{ bar.weight }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Phone (Bottom Right) -->
        <div
            class="absolute right-0 bottom-0 w-[36%] sm:w-[24%] md:w-[19%] z-10 rounded-[1.25rem] border-[5px] border-eg-brown-300 bg-surface-ground overflow-hidden flex flex-col"
        >
            <div class="bg-surface-card px-2 py-1 flex justify-center shrink-0">
                <span
                    class="w-8 h-1 rounded-full bg-eg-brown-200 dark:bg-surface-border"
                />
            </div>
            <div class="p-1.5 flex flex-col gap-1.5">
                <div class="bg-surface-card rounded-lg overflow-hidden">
                    <img
                        :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                        alt="Mobile Preview"
                        class="w-full h-9 object-cover dark:hidden"
                        loading="lazy"
                    />
                    <img
                        :src="constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH"
                        alt="Mobile Preview"
                        class="w-full h-9 object-cover hidden dark:block"
                        loading="lazy"
                    />
                    <div class="p-1.5">
                        <div
                            class="text-[8px] font-semibold text-color truncate"
                        >
                            Kungsleden Ultralight
                        </div>
                        <div class="text-[7px] text-color-light tabular-nums">
                            6.48 kg
                        </div>
                    </div>
                </div>
                <div
                    class="bg-surface-card rounded-lg p-1.5 flex flex-col gap-1"
                >
                    <div
                        class="flex items-baseline justify-between text-[8px] font-semibold text-color"
                    >
                        <span>{{ $t('LABEL_PACK_WEIGHT') }}</span>
                        <span class="tabular-nums">6.48 kg</span>
                    </div>
                    <div
                        v-for="bar in sampleBars.slice(0, 3)"
                        :key="bar.category"
                        class="flex items-center gap-1 text-[7px]"
                    >
                        <span
                            class="h-1.5 rounded-sm shrink-0"
                            :style="{
                                width: bar.w,
                                backgroundColor: bar.color,
                            }"
                        />
                        <span class="truncate text-color-light">{{
                            gearCategoryToLabel(bar.category)
                        }}</span>
                    </div>
                    <div class="flex flex-col gap-0.5 pt-0.5">
                        <div
                            class="bg-surface-subtle/70 px-1.5 py-0.5 rounded flex justify-between text-[7px]"
                        >
                            <span class="text-color-light">{{
                                $t('LABEL_BASE_WEIGHT')
                            }}</span>
                            <span class="font-medium text-color tabular-nums"
                                >4.62 kg</span
                            >
                        </div>
                    </div>
                </div>
                <div
                    class="bg-surface-card rounded-lg p-1.5 flex flex-col gap-1"
                >
                    <div class="text-[8px] font-semibold text-color">
                        {{ $t('LABEL_BASE') }}
                    </div>
                    <div
                        v-for="item in desktopSampleItems.slice(0, 2)"
                        :key="item.name"
                        class="flex items-center justify-between gap-1 py-0.5 border-b border-surface-border last:border-b-0 text-[7px]"
                    >
                        <span class="text-color truncate">{{ item.name }}</span>
                        <span class="text-color-light tabular-nums shrink-0">{{
                            item.weight
                        }}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const { gearCategoryToLabel } = useLangUtils();

const desktopSampleItems = [
    { brand: 'Yamatomichi', name: 'THREE', weight: '617 g' },
    { brand: 'Durston Gear', name: 'X-Mid 1 Pro', weight: '440 g' },
    { brand: 'Montbell', name: 'Down Hugger 800 #3', weight: '531 g' },
];

const sampleBars: {
    category: GearCategory;
    w: string;
    color: string;
    weight: string;
}[] = [
    { category: 'clothing', w: '28px', color: '#c48f5a', weight: '1.62 kg' },
    { category: 'sleeping', w: '20px', color: '#6b7b9c', weight: '1.06 kg' },
    { category: 'shelter', w: '16px', color: '#9d8b73', weight: '680 g' },
    { category: 'packs', w: '14px', color: '#7a8a99', weight: '617 g' },
    { category: 'cooking', w: '10px', color: '#b07d7d', weight: '380 g' },
];
</script>
