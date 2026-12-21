<template>
    <div v-if="displayMode !== 'hidden'" class="trip-packing-card mt-4">
        <!-- Entry card: 0% not started or past trip -->
        <NuxtLink
            v-if="displayMode === 'button'"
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

        <!-- In-progress card (1%-99%, upcoming/ongoing/dateless) -->
        <div
            v-else-if="displayMode === 'progress'"
            class="trip-packing-card__panel p-3 lg:p-5 bg-surface-card rounded-xl flex flex-col gap-4"
        >
            <div class="flex items-center justify-between gap-2">
                <NuxtLink
                    :to="packingRoute"
                    class="flex items-center gap-2 text-color flex-1 min-w-0"
                >
                    <UIcon
                        name="i-material-symbols-light-checklist-rounded"
                        class="size-6 text-color-light shrink-0"
                    />
                    <span class="font-semibold text-base">
                        {{ $t('LABEL_PACKING_PROGRESS') }}
                    </span>
                    <span
                        class="text-sm text-color-light tabular-nums whitespace-nowrap"
                    >
                        {{ summary.packedCount }} / {{ summary.totalCount }}
                    </span>
                </NuxtLink>
                <UButton
                    :aria-label="
                        isCollapsed
                            ? $t('ACTION_EXPAND')
                            : $t('ACTION_COLLAPSE')
                    "
                    variant="ghost"
                    size="sm"
                    color="neutral"
                    :icon="
                        isCollapsed
                            ? 'i-material-symbols-light-keyboard-arrow-down-rounded'
                            : 'i-material-symbols-light-keyboard-arrow-up-rounded'
                    "
                    square
                    @click="toggleCollapse"
                />
            </div>

            <template v-if="!isCollapsed">
                <div class="flex flex-col gap-2">
                    <div
                        class="trip-packing-card__bar-track"
                        role="progressbar"
                        :aria-valuenow="summary.percentage"
                        aria-valuemin="0"
                        aria-valuemax="100"
                    >
                        <div
                            class="trip-packing-card__bar-fill"
                            :style="{ width: `${summary.percentage}%` }"
                        />
                    </div>
                    <div
                        class="flex justify-between text-sm text-color-light tabular-nums"
                    >
                        <span>
                            {{
                                $t(
                                    'INFO_PACKING_REMAINING',
                                    { count: summary.remainingCount },
                                    summary.remainingCount,
                                )
                            }}
                        </span>
                        <span>{{ summary.percentage }}%</span>
                    </div>
                </div>

                <NuxtLink :to="packingRoute" class="block w-full">
                    <UButton
                        :label="$t('ACTION_CONTINUE_PACKING')"
                        color="secondary"
                        variant="outline"
                        icon="i-material-symbols-light-checklist-rounded"
                        class="w-full justify-center"
                    />
                </NuxtLink>
            </template>
        </div>

        <!-- Completed card (100%, upcoming/ongoing/dateless) -->
        <div
            v-else-if="displayMode === 'complete'"
            class="trip-packing-card__panel p-3 lg:p-5 bg-surface-card rounded-xl flex items-center justify-between gap-2"
        >
            <div class="flex items-center gap-2.5 min-w-0">
                <UIcon
                    name="i-material-symbols-light-check-circle-outline-rounded"
                    class="size-6 text-success shrink-0"
                />
                <div class="flex flex-col min-w-0">
                    <span class="font-semibold text-base">
                        {{ $t('INFO_PACKING_ALL_PACKED') }}
                    </span>
                    <span class="text-sm text-color-light tabular-nums">
                        {{ summary.packedCount }} / {{ summary.totalCount }}
                    </span>
                </div>
            </div>
            <NuxtLink :to="packingRoute" class="shrink-0">
                <UButton
                    :label="$t('ACTION_VIEW_PACKING_CHECKLIST')"
                    color="secondary"
                    variant="ghost"
                />
            </NuxtLink>
        </div>
    </div>
</template>

<script setup lang="ts">
const COLLAPSED_STORAGE_KEY = 'eg_packing_card_collapsed';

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
const isPast = computed(() => tripPacking.isTripPast(props.trip));
const displayMode = computed(() =>
    tripPacking.getPackingCardDisplayMode(summary.value, isPast.value),
);

const isCollapsed = ref(false);

const readCollapsedIds = (): Set<string> => {
    try {
        const raw = localStorage.getItem(COLLAPSED_STORAGE_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
        return new Set();
    }
};

const syncCollapsedState = () => {
    if (!import.meta.client) return;
    isCollapsed.value = readCollapsedIds().has(props.trip.id);
};

const toggleCollapse = () => {
    const next = !isCollapsed.value;
    isCollapsed.value = next;
    try {
        const ids = readCollapsedIds();
        if (next) {
            ids.add(props.trip.id);
        } else {
            ids.delete(props.trip.id);
        }
        localStorage.setItem(
            COLLAPSED_STORAGE_KEY,
            JSON.stringify(Array.from(ids)),
        );
    } catch {
        // ignore storage errors
    }
};

onMounted(syncCollapsedState);
watch(() => props.trip.id, syncCollapsedState);
</script>

<style lang="scss">
@import '~/assets/theme/_eg-colors.scss';

.trip-packing-card {
    &__bar-track {
        width: 100%;
        height: 8px;
        border-radius: 999px;
        background-color: $eg-c-primary-lighter;
        overflow: hidden;
    }

    &__bar-fill {
        height: 100%;
        border-radius: 999px;
        background-color: var(--primary-color);
        transition: width 0.2s ease;
    }
}

.dark .trip-packing-card__bar-track {
    background-color: var(--surface-hover);
}
</style>
