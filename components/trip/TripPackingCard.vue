<template>
    <div v-if="displayMode !== 'hidden'" class="trip-packing-card mt-3">
        <!-- Lightweight button: 0% not started or past trip -->
        <NuxtLink
            v-if="displayMode === 'button'"
            :to="packingRoute"
            class="block w-full"
        >
            <PrimeButton
                :label="$t('ACTION_PACKING_CHECKLIST')"
                severity="contrast"
                raised
                rounded
                class="w-full"
            >
                <template #icon>
                    <span class="material-symbols-outlined mr-2">
                        checklist
                    </span>
                </template>
            </PrimeButton>
        </NuxtLink>

        <!-- In-progress card (1%-99%, upcoming/ongoing/dateless) -->
        <div
            v-else-if="displayMode === 'progress'"
            class="trip-packing-card__panel p-3 bg-white lg:border-round-md flex flex-column gap-3"
        >
            <div class="flex align-items-center justify-content-between gap-2">
                <NuxtLink
                    :to="packingRoute"
                    class="flex align-items-center gap-2 text-color flex-1 min-w-0"
                >
                    <span
                        class="material-symbols-outlined text-color-light flex-shrink-0"
                    >
                        checklist
                    </span>
                    <span class="font-bold text-base">
                        {{ $t('LABEL_PACKING_PROGRESS') }}
                    </span>
                    <span class="text-sm text-color-light white-space-nowrap">
                        {{ summary.packedCount }} / {{ summary.totalCount }}
                    </span>
                </NuxtLink>
                <PrimeButton
                    :icon="
                        isCollapsed ? 'pi pi-chevron-down' : 'pi pi-chevron-up'
                    "
                    :aria-label="
                        isCollapsed
                            ? $t('ACTION_EXPAND')
                            : $t('ACTION_COLLAPSE')
                    "
                    text
                    rounded
                    size="small"
                    severity="secondary"
                    @click="toggleCollapse"
                />
            </div>

            <template v-if="!isCollapsed">
                <div class="flex flex-column gap-2">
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
                        class="flex justify-content-between text-xs text-color-light"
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
                    <PrimeButton
                        :label="$t('ACTION_CONTINUE_PACKING')"
                        severity="secondary"
                        rounded
                        outlined
                        size="small"
                        class="w-full"
                    >
                        <template #icon>
                            <span class="material-symbols-outlined mr-2">
                                checklist
                            </span>
                        </template>
                    </PrimeButton>
                </NuxtLink>
            </template>
        </div>

        <!-- Completed card (100%, upcoming/ongoing/dateless) -->
        <div
            v-else-if="displayMode === 'complete'"
            class="trip-packing-card__panel p-3 bg-white lg:border-round-md flex align-items-center justify-content-between gap-2"
        >
            <div class="flex align-items-center gap-2 min-w-0">
                <i class="pi pi-check-circle text-green-600 text-lg" />
                <div class="flex flex-column min-w-0">
                    <span class="font-bold text-sm lg:text-base">
                        {{ $t('INFO_PACKING_ALL_PACKED') }}
                    </span>
                    <span class="text-xs text-color-light">
                        {{ summary.packedCount }} / {{ summary.totalCount }}
                    </span>
                </div>
            </div>
            <NuxtLink :to="packingRoute" class="flex-shrink-0">
                <PrimeButton
                    :label="$t('ACTION_VIEW_PACKING_CHECKLIST')"
                    severity="secondary"
                    text
                    rounded
                    size="small"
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
@import '~/assets/theme/primeflex/core/_variables.scss';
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
