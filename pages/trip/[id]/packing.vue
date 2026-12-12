<!-- A dedicated packing checklist page for a trip -->
<template>
    <div v-if="trip" class="trip-packing-page flex flex-column gap-4">
        <!-- header -->
        <div class="flex flex-column gap-1 pt-2">
            <div class="flex align-items-center gap-2 text-color-light text-sm">
                <span class="material-symbols-outlined">checklist</span>
                <span>{{ $t('LABEL_PACKING_CHECKLIST') }}</span>
            </div>
            <h1 class="text-2xl lg:text-3xl">{{ trip.title }}</h1>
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
                    <PrimeButton
                        :label="$t('ACTION_BACK_TO_TRIP')"
                        rounded
                        severity="secondary"
                    />
                </NuxtLink>
            </template>
        </EmptyState>

        <template v-else>
            <!-- sticky progress & filter bar -->
            <div
                class="trip-packing-page__toolbar surface-glass sticky z-2 p-3 lg:border-round-md border-bottom-1 lg:border-1 border-200 flex flex-column gap-3"
            >
                <!-- progress row -->
                <div class="flex flex-column gap-2">
                    <div
                        class="flex align-items-center justify-content-between gap-2"
                    >
                        <div class="flex align-items-center gap-2">
                            <span
                                v-if="summary.isComplete"
                                class="flex align-items-center gap-1 font-bold text-green-600"
                            >
                                <i class="pi pi-check-circle" />
                                {{ $t('INFO_PACKING_ALL_PACKED') }}
                            </span>
                            <span v-else class="font-bold">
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
                            class="text-sm text-color-light white-space-nowrap"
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
                <div
                    class="flex align-items-center justify-content-between gap-2 flex-wrap"
                >
                    <PrimeSelectButton
                        v-model="filterMode"
                        :options="filterOptions"
                        option-label="label"
                        option-value="value"
                        :allow-empty="false"
                        class="trip-packing-page__filter"
                    />
                    <PrimeButton
                        v-if="summary.packedCount > 0"
                        :label="$t('ACTION_RESET_PACKING')"
                        icon="pi pi-refresh"
                        severity="secondary"
                        text
                        rounded
                        size="small"
                        @click="confirmResetAll"
                    />
                </div>
            </div>

            <!-- completion banner when all items are packed -->
            <div
                v-if="summary.isComplete"
                class="trip-packing-page__complete-card bg-white lg:border-round-md p-4 flex flex-column align-items-center text-center gap-3 border-1 border-green-200"
            >
                <i class="pi pi-check-circle text-green-600 text-4xl" />
                <div class="flex flex-column gap-1">
                    <div class="font-bold text-lg">
                        {{ $t('INFO_PACKING_COMPLETED_TITLE') }}
                    </div>
                    <div class="text-sm text-color-light">
                        {{ $t('INFO_PACKING_COMPLETED_DESC') }}
                    </div>
                </div>
                <div class="flex gap-2 flex-wrap justify-content-center">
                    <PrimeButton
                        v-if="showUnpackedOnly"
                        :label="$t('ACTION_SHOW_ALL_ITEMS')"
                        severity="secondary"
                        outlined
                        rounded
                        size="small"
                        @click="filterMode = 'all'"
                    />
                    <NuxtLink :to="`/trip/${trip.id}`">
                        <PrimeButton
                            :label="$t('ACTION_BACK_TO_TRIP')"
                            severity="secondary"
                            rounded
                            size="small"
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
            <PrimeButton
                :label="$t('ACTION_BACK_TO_TRIPS')"
                rounded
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
@import '~/assets/theme/primeflex/core/_variables.scss';
@import '~/assets/theme/_eg-colors.scss';

.trip-packing-page {
    max-width: 768px;
    margin: 0 auto;

    &__toolbar {
        top: var(--app-header-height);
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
        background-color: $eg-c-primary;
        transition:
            width 0.2s ease,
            background-color 0.2s ease;

        &--complete {
            background-color: var(--green-600);
        }
    }

    &__filter .p-button {
        padding: 0.4rem 0.85rem;
        font-size: 0.875rem;
    }
}
</style>
