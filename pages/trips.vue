<template>
    <div class="flex flex-col gap-8">
        <template v-if="isFetchingTrips || trips.length > 0">
            <SectionTitleBar>
                <div class="text-color-light">
                    {{
                        $t('INFO_TRIP_NUM', { num: trips.length }, trips.length)
                    }}
                </div>
                <UButton
                    color="secondary"
                    class="rounded-full"
                    :label="
                        isLargeScreen
                            ? $t('ACTION_CREATE_TRIP')
                            : $t('ACTION_CREATE')
                    "
                    @click="onCreateTrip"
                >
                    <template #leading>
                        <i class="pi pi-plus" />
                    </template>
                </UButton>
            </SectionTitleBar>
            <TripList
                :trips="sortedTrips"
                :isFetching="isFetchingTrips"
                v-slot="{ trip }"
            >
                <NuxtLink :to="`/trip/${trip.id}`">
                    <TripCard
                        :key="trip.id"
                        :trip="trip"
                        :is-public="trip.isPublished"
                        :pack-weight="
                            dataUtils.getTripPackWeight(trip, gearMap)
                        "
                    >
                        <template #actions>
                            <div @click.prevent.stop>
                                <MoreActionsMenuButton
                                    size="small"
                                    severity="contrast"
                                    raised
                                    :items="getTripMenuItems(trip)"
                                />
                            </div>
                        </template>
                    </TripCard>
                </NuxtLink>
            </TripList>
        </template>
        <EmptyState
            v-else
            :title="$t('INFO_NO_USER_TRIPS')"
            :description="$t('INFO_NO_USER_TRIPS_DESC')"
            image-src="/image/empty-trip.jpg"
        >
            <template #actions>
                <NuxtLink to="/gears">
                    <UButton
                        color="secondary"
                        variant="outline"
                        class="rounded-full"
                        :label="$t('ACTION_CREATE_GEAR_IN_GEARS')"
                    >
                        <template #trailing>
                            <i class="pi pi-arrow-right" />
                        </template>
                    </UButton>
                </NuxtLink>
                <UButton
                    color="secondary"
                    class="rounded-full"
                    :label="$t('ACTION_CREATE_TRIP')"
                    @click="onCreateTrip"
                >
                    <template #leading>
                        <i class="pi pi-plus" />
                    </template>
                </UButton>
            </template>
        </EmptyState>
    </div>
    <TripInfoEditorDialog />
    <TripCloneDialog />
</template>

<script setup lang="ts">
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'user-page',
});

const userGearsStore = useUserGearsStore();
const { gearMap } = storeToRefs(userGearsStore);
const userTripsStore = useUserTripsStore();
const { trips, isFetchingTrips } = storeToRefs(userTripsStore);
const { onCreateTrip, onEditTrip } = useEditTrip();
const { onCloneTrip } = useCloneTrip();
const { confirmDeleteTrip } = useDeleteTrip();
const { isLargeScreen } = useDeviceMeta();
const i18n = useI18n();

const getTripMenuItems = (trip: Trip) => [
    ...(!tripPacking.getTripPackingSummary(trip, gearMap.value).isEmpty
        ? [
              {
                  icon: 'pi pi-check-square',
                  label: i18n.t('ACTION_PACKING_CHECKLIST'),
                  command: () => navigateTo(`/trip/${trip.id}/packing`),
              },
          ]
        : []),
    {
        icon: 'pi pi-copy',
        label: i18n.t('ACTION_CLONE_TRIP'),
        command: () => onCloneTrip(trip),
    },
    {
        icon: 'pi pi-pencil',
        label: i18n.t('ACTION_EDIT_TRIP'),
        command: () => onEditTrip(trip),
    },
    {
        icon: 'pi pi-trash',
        label: i18n.t('ACTION_DELETE_TRIP'),
        severity: 'danger',
        command: () => confirmDeleteTrip(trip),
    },
];
const sortedTrips = computed(() =>
    [...trips.value].sort((a, b) => {
        // trip without start date (new trip) comes first
        if (!a.startDate && b.startDate) {
            return -1;
        }
        if (a.startDate && !b.startDate) {
            return 1;
        }
        if (a.startDate && b.startDate) {
            return (
                new Date(b.startDate).getTime() -
                new Date(a.startDate).getTime()
            );
        }
        // trip without created date (newly created) comes first
        if (!a.created && b.created) {
            return -1;
        }
        if (a.created && !b.created) {
            return 1;
        }
        if (a.created && b.created) {
            return b.created.seconds - a.created.seconds;
        }
        return 0;
    }),
);

onMounted(() => {
    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_TRIPS_PAGE);
});

useHead({
    title: i18n.t('PAGE_TRIPS'),
});
</script>
