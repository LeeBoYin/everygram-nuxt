<template>
    <div v-if="displayMode !== 'hidden'" class="trip-packing-card mt-4">
        <!-- Lightweight button: 0% not started or past trip -->
        <NuxtLink
            v-if="displayMode === 'button'"
            :to="packingRoute"
            class="block w-full"
        >
            <UButton
                :label="$t('ACTION_PACKING_CHECKLIST')"
                color="neutral"
                class="rounded-full w-full justify-center shadow-sm"
            >
                <template #leading>
                    <span class="material-symbols-outlined mr-1">
                        checklist
                    </span>
                </template>
            </UButton>
        </NuxtLink>

        <!-- In-progress card (1%-99%, upcoming/ongoing/dateless) -->
        <div
            v-else-if="displayMode === 'progress'"
            class="trip-packing-card__panel p-4 bg-white lg:rounded-md flex flex-col gap-4"
        >
            <div class="flex items-center justify-between gap-2">
                <NuxtLink
                    :to="packingRoute"
                    class="flex items-center gap-2 text-color flex-1 min-w-0"
                >
                    <span
                        class="material-symbols-outlined text-color-light shrink-0"
                    >
                        checklist
                    </span>
                    <span class="font-bold text-base">
                        {{ $t('LABEL_PACKING_PROGRESS') }}
                    </span>
                    <span class="text-sm text-color-light whitespace-nowrap">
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
                    color="secondary"
                    square
                    class="rounded-full"
                    @click="toggleCollapse"
                >
                    <i
                        :class="
                            isCollapsed
                                ? 'pi pi-chevron-down'
                                : 'pi pi-chevron-up'
                        "
                    />
                </UButton>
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
                    <div class="flex justify-between text-xs text-color-light">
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
                        size="sm"
                        class="rounded-full w-full justify-center"
                    >
                        <template #leading>
                            <span class="material-symbols-outlined mr-1">
                                checklist
                            </span>
                        </template>
                    </UButton>
                </NuxtLink>
            </template>
        </div>

        <!-- Completed card (100%, upcoming/ongoing/dateless) -->
        <div
            v-else-if="displayMode === 'complete'"
            class="trip-packing-card__panel p-4 bg-white lg:rounded-md flex items-center justify-between gap-2"
        >
            <div class="flex items-center gap-2 min-w-0">
                <i class="pi pi-check-circle text-green-600 text-lg" />
                <div class="flex flex-col min-w-0">
                    <span class="font-bold text-sm lg:text-base">
                        {{ $t('INFO_PACKING_ALL_PACKED') }}
                    </span>
                    <span class="text-xs text-color-light">
                        {{ summary.packedCount }} / {{ summary.totalCount }}
                    </span>
                </div>
            </div>
            <NuxtLink :to="packingRoute" class="shrink-0">
                <UButton
                    :label="$t('ACTION_VIEW_PACKING_CHECKLIST')"
                    color="secondary"
                    variant="ghost"
                    size="sm"
                    class="rounded-full"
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
@import '~/assets/theme/_breakpoints.scss';
@import '~/assets/theme/_eg-colors.scss';

.trip-packing-card {
    &__panel {
        margin: 0 calc(-1 * var(--page-container-padding));
        @media (min-width: $lg) {
            margin: 0;
        }
    }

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
        background-color: $eg-c-primary;
        transition: width 0.2s ease;
    }
}
</style>
