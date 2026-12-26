<template>
    <div
        ref="root"
        :class="[
            '@container grid-cols-12 gap-4 lg:gap-6 items-center',
            mobileCount
                ? 'grid'
                : 'hidden lg:grid lg:sticky lg:z-20 lg:bg-surface-ground/95 lg:backdrop-blur-sm lg:py-3 lg:-my-3',
        ]"
        style="top: var(--app-header-height)"
    >
        <!-- above the categories of `GearLibrarySections`, and hides with them -->
        <div
            class="hidden md:block md:col-span-3 lg:hidden lg:@min-[60rem]:block lg:col-span-2"
        >
            <GearNum
                :num="count"
                :lang-key="isFiltered ? 'INFO_GEAR_NUM_FILTERED' : undefined"
                class="px-2.5 text-base tabular-nums"
            />
        </div>
        <div
            class="col-span-12 md:col-span-9 lg:col-span-12 lg:@min-[60rem]:col-span-10"
        >
            <div
                class="flex flex-col gap-3 md:flex-row-reverse md:justify-between md:items-center"
            >
                <div class="flex justify-between items-center gap-2.5">
                    <GearNum
                        v-if="mobileCount"
                        :num="count"
                        :lang-key="
                            isFiltered ? 'INFO_GEAR_NUM_FILTERED' : undefined
                        "
                        class="md:hidden text-base tabular-nums"
                    />
                    <div class="flex items-center gap-2.5">
                        <slot :is-narrow="isNarrow" />
                    </div>
                </div>
                <SearchTextInput
                    v-model="filterValue"
                    size="large"
                    :placeholder="$t('ACTION_SEARCH_GEARS')"
                    class="flex-1 min-w-0 md:max-w-80"
                />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    count: number;
    isFiltered: boolean;
    mobileCount?: boolean;
}>();
const filterValue = defineModel<string>({ required: true });

// same width as `@min-[60rem]` above, for tooltips that only then are needed
const root = useTemplateRef('root');
const isNarrow = ref(false);
watch(root, (element, _, onCleanup) => {
    if (!element) return;
    const observer = new ResizeObserver(() => {
        const rem = parseFloat(
            getComputedStyle(document.documentElement).fontSize,
        );
        isNarrow.value = element.clientWidth < 60 * rem;
    });
    observer.observe(element);
    onCleanup(() => observer.disconnect());
});
</script>
