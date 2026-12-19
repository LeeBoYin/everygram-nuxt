<!-- A dedicated packing checklist page for a trip -->
<template>
    <SubPageAppHeader v-if="trip">
        <template #navigation>
            <div
                :class="[
                    'text-base font-semibold text-color truncate px-1 transition-all duration-200',
                    isPastTitle
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 pointer-events-none',
                ]"
                :aria-hidden="!isPastTitle"
            >
                {{ trip.title }}
            </div>
        </template>
    </SubPageAppHeader>
    <div v-if="trip" class="trip-packing-page flex flex-col gap-6">
        <!-- header -->
        <div class="flex flex-col gap-1.5 pt-2">
            <div class="flex items-center gap-1.5 text-color-light text-sm">
                <UIcon
                    name="i-material-symbols-light-checklist-rounded"
                    class="size-4 shrink-0"
                />
                <span>{{ $t('LABEL_PACKING_CHECKLIST') }}</span>
            </div>
            <h1 ref="titleRef" class="text-2xl font-semibold text-color">
                {{ trip.title }}
            </h1>
            <TripDate :trip="trip" class="mt-1" />
        </div>

        <!-- empty trip (0 items) -->
        <EmptyState
            v-if="summary.isEmpty"
            :title="$t('INFO_PACKING_EMPTY_TITLE')"
            :description="$t('INFO_PACKING_EMPTY_DESC')"
            image-src="/image/illustration/illu-camping.svg"
        >
            <template #actions>
                <NuxtLink :to="`/trip/${trip.id}`">
                    <UButton
                        :label="$t('ACTION_BACK_TO_TRIP')"
                        color="secondary"
                    />
                </NuxtLink>
            </template>
        </EmptyState>

        <template v-else>
            <!-- sticky progress & filter bar -->
            <div
                class="trip-packing-page__toolbar surface-glass sticky z-20 p-4 lg:rounded-xl flex flex-col gap-4"
            >
                <!-- progress row -->
                <div class="flex flex-col gap-2">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span
                                v-if="summary.isComplete"
                                class="flex items-center gap-1.5 font-semibold text-success"
                            >
                                <UIcon
                                    name="i-material-symbols-light-check-circle-outline-rounded"
                                    class="size-5 shrink-0"
                                />
                                {{ $t('INFO_PACKING_ALL_PACKED') }}
                            </span>
                            <span v-else class="font-semibold text-color">
                                {{
                                    $t(
                                        'INFO_PACKING_REMAINING',
                                        { count: summary.remainingCount },
                                        summary.remainingCount,
                                    )
                                }}
                            </span>
                        </div>
                        <span
                            class="text-sm text-color-light tabular-nums whitespace-nowrap"
                        >
                            {{ summary.packedCount }} /
                            {{ summary.totalCount }} ({{ summary.percentage }}%)
                        </span>
                    </div>
                    <div
                        class="trip-packing-page__bar-track"
                        role="progressbar"
                        :aria-valuenow="summary.percentage"
                        aria-valuemin="0"
                        aria-valuemax="100"
                    >
                        <div
                            :class="[
                                'trip-packing-page__bar-fill',
                                {
                                    'trip-packing-page__bar-fill--complete':
                                        summary.isComplete,
                                },
                            ]"
                            :style="{ width: `${summary.percentage}%` }"
                        />
                    </div>
                </div>

                <!-- controls row -->
                <div class="flex items-center justify-between gap-2 flex-wrap">
                    <SegmentedSelect
                        v-model="filterMode"
                        :options="filterOptions"
                        class="trip-packing-page__filter"
                    />
                    <UButton
                        v-if="summary.packedCount > 0"
                        :label="$t('ACTION_RESET_PACKING')"
                        color="neutral"
                        variant="ghost"
                        size="md"
                        icon="i-material-symbols-light-refresh-rounded"
                        @click="confirmResetAll"
                    />
                </div>
            </div>

            <!-- completion banner when all items are packed -->
            <div
                v-if="showUnpackedOnly && summary.isComplete"
                class="trip-packing-page__complete-card bg-surface-card lg:rounded-xl p-6 flex flex-col items-center text-center gap-4"
            >
                <UIcon
                    name="i-material-symbols-light-check-circle-outline-rounded"
                    class="size-10 text-success"
                />
                <div class="flex flex-col gap-1">
                    <div class="font-semibold text-lg text-color">
                        {{ $t('INFO_PACKING_COMPLETED_TITLE') }}
                    </div>
                    <div class="text-sm text-color-light">
                        {{ $t('INFO_PACKING_COMPLETED_DESC') }}
                    </div>
                </div>
                <div class="flex gap-2.5 flex-wrap justify-center">
                    <UButton
                        v-if="showUnpackedOnly"
                        :label="$t('ACTION_SHOW_ALL_ITEMS')"
                        color="neutral"
                        variant="outline"
                        @click="filterMode = 'all'"
                    />
                    <NuxtLink :to="`/trip/${trip.id}`">
                        <UButton
                            :label="$t('ACTION_BACK_TO_TRIP')"
                            color="secondary"
                        />
                    </NuxtLink>
                </div>
            </div>

            <!-- checklist sections -->
            <TripPackingGearSection
                :title="$t('LABEL_BASE')"
                section="gears"
                :gears="gearsInTrip"
                :is-packed="isPacked"
                :show-unpacked-only="showUnpackedOnly"
                @toggle="toggleItem"
            />

            <TripPackingConsumableSection
                :title="$t('LABEL_CONSUMABLES')"
                :consumables="consumablesInTrip"
                :is-packed="isPacked"
                :show-unpacked-only="showUnpackedOnly"
                @toggle="toggleItem"
            />

            <TripPackingGearSection
                :title="$t('LABEL_WORN_GEARS')"
                section="wornGears"
                :gears="wornGearsInTrip"
                :is-packed="isPacked"
                :show-unpacked-only="showUnpackedOnly"
                @toggle="toggleItem"
            />
        </template>
    </div>

    <PageLoading v-else-if="isFetchingTrips" />

    <EmptyState
        v-else
        :title="$t('INFO_TRIP_NOT_FOUND')"
        :description="$t('INFO_TRIP_NOT_FOUND_DESC')"
        image-src="/image/illustration/illu-camping.svg"
    >
        <template #actions>
            <UButton
                color="secondary"
                :label="$t('ACTION_BACK_TO_TRIPS')"
                @click="$router.push('/trips')"
            />
        </template>
    </EmptyState>
</template>

<script setup lang="ts">
import { map as _map, values as _values } from 'lodash-es';

definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});

const userTripsStore = useUserTripsStore();
const { trips, isFetchingTrips } = storeToRefs(userTripsStore);
const userGearsStore = useUserGearsStore();
const { gearMap } = storeToRefs(userGearsStore);
const i18n = useI18n();
const route = useRoute();
const titleRef = ref<HTMLElement | null>(null);
const { isPast: isPastTitle } = useScrollPastElement(titleRef);

const tripId = computed(() => route.params.id as string);
const trip = computed(() =>
    trips.value.find((item: Trip) => item.id === tripId.value),
);

const gearsInTrip = computed<GearWithQuantity[]>(() =>
    trip.value
        ? _map(dataUtils.getGearsInTrip(trip.value, gearMap.value), (gear) => ({
              ...gear,
              quantity: trip.value?.gears[gear.id]?.quantity || 0,
          }))
        : [],
);

const wornGearsInTrip = computed<GearWithQuantity[]>(() =>
    trip.value
        ? _map(
              dataUtils.getWornGearsInTrip(trip.value, gearMap.value),
              (gear) => ({
                  ...gear,
                  quantity: trip.value?.wornGears[gear.id]?.quantity || 0,
              }),
          )
        : [],
);

const consumablesInTrip = computed<Consumable[]>(() =>
    trip.value ? _values(trip.value.consumables) : [],
);

const { summary, isPacked, toggleItem, confirmResetAll } = useTripPacking(
    trip,
    gearMap,
);

type FilterMode = 'all' | 'unpacked';
const filterMode = ref<FilterMode>('all');
const showUnpackedOnly = computed(() => filterMode.value === 'unpacked');

const filterOptions = computed(() => [
    { label: i18n.t('LABEL_FILTER_ALL'), value: 'all' },
    {
        label: i18n.t('LABEL_FILTER_UNPACKED', {
            count: summary.value.remainingCount,
        }),
        value: 'unpacked',
    },
]);

onMounted(() => {
    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_TRIP_PACKING_PAGE, {
        trip_id: tripId.value,
    });
});

useHead({
    title: () => {
        if (isFetchingTrips.value) return null;
        return trip.value
            ? i18n.t('META_TRIP_PACKING_TITLE', { title: trip.value.title })
            : i18n.t('META_TRIP_NOT_FOUND_TITLE');
    },
});
</script>

<style lang="scss">
@import '~/assets/theme/_breakpoints.scss';
@import '~/assets/theme/_eg-colors.scss';

.trip-packing-page {
    max-width: 768px;
    margin: 0 auto;

    &__toolbar {
        top: var(--sticky-header-offset, var(--app-header-height));
        transition: top 0.3s cubic-bezier(0, 0, 0.2, 1);
        margin: 0 calc(-1 * var(--page-container-padding));
        @media (min-width: $lg) {
            margin: 0;
        }
    }

    &__complete-card {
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
        background-color: var(--primary-color);
        transition:
            width 0.2s ease,
            background-color 0.2s ease;

        &--complete {
            background-color: var(--ui-success);
        }
    }

    &__filter .p-button {
        padding: 0.4rem 0.85rem;
        font-size: 0.875rem;
    }
}

.dark .trip-packing-page__bar-track {
    background-color: var(--surface-hover);
}
</style>
