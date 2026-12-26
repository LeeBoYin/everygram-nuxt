<template>
    <div class="flex flex-col gap-8">
        <UserPageMobileHeader>
            <template #subtitle>
                <USkeleton
                    v-if="isFetchingTrips"
                    class="h-4 w-16 rounded-md animate-eg-skeleton bg-surface-subtle"
                />
                <div v-else class="text-sm text-color-light tabular-nums">
                    {{
                        $t('INFO_TRIP_NUM', { num: trips.length }, trips.length)
                    }}
                </div>
            </template>
            <template #actions>
                <UButton
                    color="secondary"
                    size="lg"
                    square
                    class="rounded-full"
                    icon="i-material-symbols-light-add-rounded"
                    :aria-label="$t('ACTION_CREATE_TRIP')"
                    @click="onCreateTrip"
                />
            </template>
        </UserPageMobileHeader>
        <SectionTitleBar
            class="hidden lg:flex lg:sticky lg:z-20 lg:bg-surface-ground/95 lg:backdrop-blur-sm lg:py-3 lg:-my-3"
            style="top: var(--app-header-height)"
        >
            <USkeleton
                v-if="isFetchingTrips"
                class="h-5 w-20 rounded-md animate-eg-skeleton bg-surface-subtle"
            />
            <div v-else class="text-base text-color-light tabular-nums">
                {{ $t('INFO_TRIP_NUM', { num: trips.length }, trips.length) }}
            </div>
            <UButton
                color="secondary"
                size="lg"
                icon="i-material-symbols-light-add-rounded"
                :label="$t('ACTION_CREATE_TRIP')"
                @click="onCreateTrip"
            />
        </SectionTitleBar>
        <TripList
            v-if="isFetchingTrips || trips.length > 0"
            :trips="sortedTrips"
            :isFetching="isFetchingTrips"
            compact
            v-slot="{ trip }"
        >
            <NuxtLink :to="`/trip/${trip.id}`">
                <TripCard
                    :key="trip.id"
                    :trip="trip"
                    :is-public="trip.isPublished"
                    compact
                    :pack-weight="dataUtils.getTripPackWeight(trip, gearMap)"
                >
                    <template #actions>
                        <div @click.prevent.stop>
                            <MoreActionsMenuButton
                                size="small"
                                text
                                :items="getTripMenuItems(trip)"
                            />
                        </div>
                    </template>
                </TripCard>
            </NuxtLink>
        </TripList>
        <template v-else>
            <div class="bg-surface-card rounded-xl px-4 lg:px-8">
                <EmptyState
                    :title="$t('INFO_NO_USER_TRIPS')"
                    :description="$t('INFO_NO_USER_TRIPS_DESC')"
                    image-src="/image/empty-camping.webp"
                >
                    <template #actions>
                        <UButton
                            color="neutral"
                            variant="outline"
                            size="lg"
                            icon="i-material-symbols-light-replay-rounded"
                            :label="$t('ACTION_SEE_FEATURES_AGAIN')"
                            @click="openOnboarding"
                        />
                        <NuxtLink to="/gears">
                            <UButton
                                color="neutral"
                                variant="outline"
                                size="lg"
                                trailing
                                icon="i-material-symbols-light-arrow-forward-rounded"
                                :label="$t('ACTION_CREATE_GEAR_IN_GEARS')"
                            />
                        </NuxtLink>
                    </template>
                </EmptyState>
            </div>
            <div class="grid grid-cols-12 gap-3 lg:gap-4">
                <button
                    type="button"
                    class="col-span-12 md:col-span-6 lg:col-span-3 h-24 lg:h-56 flex lg:flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-surface-border-strong bg-surface-card/40 text-color-light cursor-pointer hover:bg-surface-card"
                    @click="onCreateTrip"
                >
                    <UIcon
                        name="i-material-symbols-light-add-rounded"
                        class="size-7"
                    />
                    {{ $t('ACTION_CREATE_TRIP') }}
                </button>
            </div>
        </template>
    </div>
    <TripInfoEditorDialog />
    <TripCloneDialog />
    <OnboardingTour
        :is-new-user="!isFetchingGears && !visibleGears.length"
        @create-trip="onCreateFirstTrip"
        @create-gear="onCreateFirstGear"
    />
    <TripShareDialog :trip="sharingTrip" @close="sharingTripId = undefined" />
    <input
        ref="bannerFileInput"
        type="file"
        class="hidden"
        accept="image/*"
        @change="onBannerFileChange"
    />
</template>

<script setup lang="ts">
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'user-page',
});

const route = useRoute();
// Existing iOS home screen installs created when start_url was `/trips?source=pwa`
// never update their cached start_url; forward cold PWA launches to `/gears`.
if (import.meta.client && route.query.source === 'pwa') {
    navigateTo('/gears', { replace: true });
}

const userGearsStore = useUserGearsStore();
const { gearMap, visibleGears, isFetchingGears } = storeToRefs(userGearsStore);
const userTripsStore = useUserTripsStore();
const { trips, isFetchingTrips } = storeToRefs(userTripsStore);
usePageTiming().measureDataReady(() => !isFetchingTrips.value);
const { onCreateTrip, onCreateFirstTrip, onEditTrip } = useEditTrip();
const { open: openOnboarding } = useOnboarding();
const { openCreate } = useGearPanel();
// the form of a gear belongs to the library
const onCreateFirstGear = async () => {
    await navigateTo('/gears');
    openCreate();
};
const { onCloneTrip } = useCloneTrip();
const { confirmDeleteTrip } = useDeleteTrip();
const { errorToast } = useErrorToast();
const { isUploading, uploadFile } = useStorage();
const i18n = useI18n();

const targetBannerTripId = ref<string | null>(null);
const {
    fileInput: bannerFileInput,
    isCompressing: isCompressingBanner,
    openFilePicker: openBannerFilePicker,
    onFileChange: onBannerFileChange,
} = useImageUpload({
    width: constants.LIMIT.tripBannerImageWidth,
    height: constants.LIMIT.tripBannerImageHeight,
    resize: 'cover',
    onFileCompressed: async (file) => {
        const tripId = targetBannerTripId.value;
        if (!tripId) return;
        try {
            isUploading.value = true;
            const result = await uploadFile({
                path: `${constants.STORAGE_PATH.TRIP}/${tripId}`,
                file,
            });
            if (result) {
                await userTripsStore.updateTrip({
                    id: tripId,
                    tripData: {
                        bannerImage: {
                            url: result.downloadUrl,
                            fileName: result.fileName,
                        },
                    },
                });
                analyticsUtils.log(
                    constants.ANALYTICS_EVENTS.UPLOAD_TRIP_BANNER_IMAGE,
                );
            }
        } catch (error) {
            errorToast('Failed to upload image', error);
        } finally {
            isUploading.value = false;
            targetBannerTripId.value = null;
        }
    },
});

const onChangeTripCoverPhoto = (trip: Trip) => {
    if (isUploading.value || isCompressingBanner.value) return;
    targetBannerTripId.value = trip.id;
    openBannerFilePicker();
};

const sharingTripId = ref<string>();
// from the store: it changes when the trip is published
const sharingTrip = computed(() =>
    trips.value.find(({ id }) => id === sharingTripId.value),
);

const getTripMenuItems = (trip: Trip): AppMenuItem[] => [
    {
        icon: dataUtils.getTripShareIcon(trip),
        label: i18n.t(trip.isPublished ? 'LABEL_PUBLISHED' : 'ACTION_SHARE'),
        command: () => (sharingTripId.value = trip.id),
    },
    ...(!tripPacking.getTripPackingSummary(trip, gearMap.value).isEmpty
        ? [
              {
                  icon: 'i-material-symbols-light-checklist-rounded',
                  label: i18n.t('ACTION_PACKING_CHECKLIST'),
                  command: () => navigateTo(`/trip/${trip.id}/packing`),
              },
          ]
        : []),
    {
        icon: 'i-material-symbols-light-image-outline-rounded',
        label: i18n.t('ACTION_CHANGE_COVER_PHOTO'),
        command: () => onChangeTripCoverPhoto(trip),
    },
    {
        icon: 'i-material-symbols-light-edit-outline-rounded',
        label: i18n.t('ACTION_EDIT_TRIP'),
        command: () => onEditTrip(trip),
    },
    {
        icon: 'i-material-symbols-light-content-copy-outline-rounded',
        label: i18n.t('ACTION_CLONE_TRIP'),
        command: () => onCloneTrip(trip),
    },
    {
        icon: 'i-material-symbols-light-delete-outline-rounded',
        label: i18n.t('ACTION_DELETE_TRIP'),
        color: 'error',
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
