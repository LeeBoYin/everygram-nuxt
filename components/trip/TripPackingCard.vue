<template>
    <div v-if="!summary.isEmpty" class="trip-packing-card mt-4">
        <NuxtLink
            :to="packingRoute"
            class="flex items-center justify-between gap-3 p-3 lg:p-4 rounded-xl bg-surface-card border border-surface-border hover:border-surface-border-strong hover:bg-eg-brown-50 dark:hover:bg-surface-hover transition-colors"
        >
            <div class="flex items-center gap-3 min-w-0">
                <!-- Complete: green bg + white check -->
                <div
                    v-if="summary.isComplete"
                    class="size-10 rounded-xl bg-[#4a7c59] text-white flex items-center justify-center shrink-0"
                >
                    <UIcon
                        name="i-material-symbols-light-check-rounded"
                        class="size-6"
                    />
                </div>
                <!-- Partial: tinted blue bg + circular progress ring -->
                <div
                    v-else-if="summary.packedCount > 0"
                    class="size-10 rounded-xl bg-eg-blue-500/12 text-eg-blue-600 dark:bg-[#9eb2c9]/15 dark:text-[#9eb2c9] flex items-center justify-center shrink-0 relative"
                >
                    <svg
                        class="size-7 -rotate-90"
                        viewBox="0 0 28 28"
                        aria-hidden="true"
                    >
                        <circle
                            cx="14"
                            cy="14"
                            r="11"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.25"
                            class="opacity-20"
                        />
                        <circle
                            cx="14"
                            cy="14"
                            r="11"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.25"
                            stroke-linecap="round"
                            :stroke-dasharray="ringCircumference"
                            :stroke-dashoffset="ringDashOffset"
                        />
                    </svg>
                    <UIcon
                        name="i-material-symbols-light-check-rounded"
                        class="size-4 absolute"
                    />
                </div>
                <!-- 0 packed: neutral gray bg + gray check -->
                <div
                    v-else
                    class="size-10 rounded-xl bg-surface-subtle text-color-lighter flex items-center justify-center shrink-0"
                >
                    <UIcon
                        name="i-material-symbols-light-check-rounded"
                        class="size-6"
                    />
                </div>
                <div class="flex flex-col min-w-0">
                    <span class="font-semibold text-base text-color truncate">
                        {{ $t('ACTION_PACKING_CHECKLIST') }}
                    </span>
                    <span
                        class="text-sm text-color-light tabular-nums truncate"
                    >
                        <template v-if="summary.isComplete">
                            {{ $t('INFO_PACKING_ALL_COMPLETED') }}
                        </template>
                        <template v-else-if="summary.packedCount > 0">
                            {{
                                $t('INFO_PACKING_PACKED_SUMMARY', {
                                    packed: summary.packedCount,
                                    total: summary.totalCount,
                                })
                            }}
                        </template>
                        <template v-else>
                            {{ $t('INFO_PACKING_NOT_STARTED') }}
                        </template>
                    </span>
                </div>
            </div>
            <UIcon
                name="i-material-symbols-light-chevron-right-rounded"
                class="size-6 text-color-lighter shrink-0"
            />
        </NuxtLink>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    trip: Trip;
    gearMap: Record<string, Gear>;
}>();

const packingRoute = computed(() => `/trip/${props.trip.id}/packing`);

const summary = computed(() =>
    tripPacking.getTripPackingSummary(props.trip, props.gearMap),
);
const ringCircumference = 2 * Math.PI * 11;
const ringDashOffset = computed(
    () => ringCircumference * (1 - summary.value.percentage / 100),
);
</script>
