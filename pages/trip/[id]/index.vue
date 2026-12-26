<!-- A page to show data of a trip -->
<template>
    <SubPageAppHeader v-if="trip">
        <template #navigation>
            <div
                :class="[
                    'text-base font-semibold text-color truncate px-1 transition-all duration-200',
                    isPastTripTitle
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 pointer-events-none',
                ]"
                :aria-hidden="!isPastTripTitle"
            >
                {{ trip.title }}
            </div>
        </template>
        <template #mobile-actions>
            <div class="flex gap-1 -mr-2.5">
                <TripShareButton
                    text
                    size="large"
                    severity="contrast"
                    :trip="trip"
                />
                <MoreActionsMenuButton
                    text
                    size="large"
                    :items="moreActionsMenuItems"
                />
            </div>
        </template>
    </SubPageAppHeader>
    <TripPageLayout v-if="trip">
        <template #header>
            <div ref="tripHeaderWrapRef">
                <TripDesktopHeader
                    v-if="isLargeScreen"
                    :key="trip.id"
                    :trip="trip"
                    class="mb-6"
                >
                    <template #actions>
                        <TripShareButton
                            :trip="trip"
                            severity="contrast"
                            outlined
                            raised
                        />
                        <MoreActionsMenuButton
                            severity="contrast"
                            outlined
                            raised
                            button-class="px-2!"
                            :items="moreActionsMenuItems"
                        />
                    </template>
                    <template #photos>
                        <TripPhotoSection :trip="trip" compact />
                    </template>
                </TripDesktopHeader>
                <TripHeader v-else :trip="trip" />
            </div>
            <TripPhotoSection
                v-if="!isLargeScreen"
                :key="trip.id"
                :trip="trip"
                class="mb-6"
            />
        </template>
        <template #side>
            <TripWeightInfo
                :sections="sections"
                :trip-days="dataUtils.getTripDays(trip)"
            />
            <TripPackingCard :trip="trip" :gear-map="gearMap" />
        </template>
        <template #main>
            <UButton
                v-if="importSources.length && !hasImported(tripId)"
                color="neutral"
                variant="outline"
                size="xl"
                block
                class="bg-surface-card"
                icon="i-material-symbols-light-content-copy-outline-rounded"
                :label="$t('ACTION_IMPORT_TRIP_GEARS')"
                @click="openImport"
            />
            <TripGearSection
                section="gears"
                :summary="sections.gears"
                :actions="gearActions"
            />
            <TripItemSection
                :title="$t('LABEL_CONSUMABLES')"
                :summary="sections.consumables"
                kind="consumable"
            >
                <template #header-actions>
                    <ActionButtonsGroup
                        text
                        :type="isLargeScreen ? 'text' : 'icon'"
                        :actions="[
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_CREATE'),
                                onClick: () =>
                                    closeGearPanelThen(() =>
                                        onCreateConsumable(),
                                    ),
                            },
                        ]"
                        :size="isLargeScreen ? 'medium' : 'small'"
                    />
                </template>
                <template #category-body="{ items }">
                    <ConsumableDataTable
                        :consumables="items"
                        @consumable-edit="
                            (consumable: Consumable) =>
                                closeGearPanelThen(() =>
                                    onEditConsumable(consumable),
                                )
                        "
                        @consumable-delete="onDeleteConsumable"
                        editable
                    />
                </template>
                <template #empty-state>
                    <HintInfo :description="$t('INFO_NO_CONSUMABLES_HINT')" />
                </template>
            </TripItemSection>
            <TripGearSection
                section="wornGears"
                :summary="sections.wornGears"
                :actions="gearActions"
            />
        </template>
    </TripPageLayout>
    <TripPageSkeleton v-else-if="isLoadingTrip" />
    <EmptyState
        :title="$t('INFO_TRIP_NOT_FOUND')"
        :description="$t('INFO_TRIP_NOT_FOUND_DESC')"
        image-src="/image/empty-not-found.webp"
        v-else
    >
        <template #actions>
            <UButton
                color="secondary"
                :label="$t('ACTION_BACK_TO_TRIPS')"
                @click="$router.push('/trips')"
            />
        </template>
    </EmptyState>
    <GearsSelectorDialog
        :is-open="isSelectingGears"
        v-bind="selectorProps"
        @complete="onCompleteSelectGears"
        @cancel="isSelectingGears = false"
    />
    <GearPanel
        v-if="trip"
        ref="gearPanel"
        :trip-id="trip.id"
        @remove="gearActions.remove"
    />
    <GearArchiveDialog />
    <TripInfoEditorDialog />
    <TripCloneDialog />
    <ConsumablePanel :trip-id="tripId" />
    <TripImportGearDialog
        v-if="trip"
        v-model:open="isImporting"
        :trip="trip"
        :sources="importSources"
        @imported="markImported(tripId)"
    />
</template>

<script setup lang="ts">
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});
const userTripsStore = useUserTripsStore();
const { trips, isSyncingTrips } = storeToRefs(userTripsStore);
const { isOffline } = useNetworkStatus();
// a trip made on another device is not on this one yet
const isLoadingTrip = computed(() => isSyncingTrips.value && !isOffline.value);
const userGearsStore = useUserGearsStore();
const { gearMap } = storeToRefs(userGearsStore);
const i18n = useI18n();

const route = useRoute();
const tripId = computed(() => route.params.id as string);
const trip = computed(() =>
    trips.value.find((trip: Trip) => trip.id === tripId.value),
);
// to get there without a connection
onNuxtReady(() => preloadRouteComponents(`/trip/${tripId.value}/packing`));
usePageTiming().measureDataReady(() => !!trip.value);

const { gearsInTrip, wornGearsInTrip, consumablesInTrip } = useTripItems(
    trip,
    gearMap,
);
const sections = useTripSections(
    gearsInTrip,
    wornGearsInTrip,
    consumablesInTrip,
    useGearCategoryList().categoryKeys,
    useConsumableCategoryList().categoryKeys,
);
const gearPanel = useTemplateRef('gearPanel');
// newest first, the ones without a date before them
const importSources = computed(() =>
    trips.value
        .filter(({ id }) => id !== tripId.value)
        .sort((a, b) =>
            (b.startDate || '9999').localeCompare(a.startDate || '9999'),
        ),
);
const isImporting = ref(false);
const openImport = () => closeGearPanelThen(() => (isImporting.value = true));
// once used, the button moves into the menu
const { hasImported, markImported } = useImportedTrips();
/** Every dialog of this page opens through it: never on top of the panel */
const closeGearPanelThen = (next: () => void) =>
    gearPanel.value ? gearPanel.value.closeThen(next) : next();
const { gearActions, isSelectingGears, selectorProps, onCompleteSelectGears } =
    useTripGearActions(trip, tripId, closeGearPanelThen);

// for TripInfoEditor & TripCloneDialog
const { onEditTrip } = useEditTrip();
const { onCloneTrip } = useCloneTrip();

// consumables
const { onCreateConsumable, onEditConsumable } = useEditConsumable();

const { confirmDeleteDialog, confirmRemoveTaggedItem } = useUiUtils();
const userTripPhotosStore = useUserTripPhotosStore();
const onDeleteConsumable = (consumable: Consumable) => {
    const item = { type: 'consumable', itemId: consumable.id } as const;
    const tagCount = userTripPhotosStore.countTagsInTrip(tripId.value, item);
    if (tagCount) {
        confirmRemoveTaggedItem({
            name: consumable.name,
            count: tagCount,
            onAccept: () =>
                userTripPhotosStore.removeItemWithTags(
                    tripId.value,
                    'consumables',
                    item,
                ),
        });
        return;
    }
    confirmDeleteDialog({
        message: i18n.t('MESSAGE_CONFIRM_DELETE_CONSUMABLE', {
            consumableName: consumable.name,
        }),
        header: i18n.t('ACTION_DELETE_CONSUMABLE'),
        toastSummary: i18n.t('FEEDBACK_CONSUMABLE_DELETED'),
        onAccept: async () => {
            await userTripsStore.deleteConsumableFromTrip({
                tripId: tripId.value,
                consumableId: consumable.id,
            });
        },
    });
};

const { confirmDeleteTrip } = useDeleteTrip();

const hasPackableItems = computed(
    () =>
        gearsInTrip.value.length > 0 ||
        wornGearsInTrip.value.length > 0 ||
        consumablesInTrip.value.length > 0,
);

const moreActionsMenuItems = computed<AppMenuItem[]>(() => [
    // on desktop the card next to the list leads there
    ...(hasPackableItems.value && !isLargeScreen.value
        ? [
              {
                  icon: 'i-material-symbols-light-checklist-rounded',
                  label: i18n.t('ACTION_PACKING_CHECKLIST'),
                  command: () =>
                      trip.value &&
                      navigateTo(`/trip/${trip.value.id}/packing`),
              },
          ]
        : []),
    ...(!isLargeScreen.value
        ? [
              {
                  icon: 'i-material-symbols-light-edit-outline-rounded',
                  label: i18n.t('ACTION_EDIT_TRIP'),
                  command: () =>
                      closeGearPanelThen(
                          () => trip.value && onEditTrip(trip.value),
                      ),
              },
          ]
        : []),
    ...(importSources.value.length && hasImported(tripId.value)
        ? [
              {
                  icon: 'i-material-symbols-light-download-rounded',
                  label: i18n.t('ACTION_IMPORT_TRIP_GEARS'),
                  command: openImport,
              },
          ]
        : []),
    {
        icon: 'i-material-symbols-light-content-copy-outline-rounded',
        label: i18n.t('ACTION_CLONE_TRIP'),
        command: () =>
            closeGearPanelThen(() => trip.value && onCloneTrip(trip.value)),
    },
    {
        icon: 'i-material-symbols-light-delete-outline-rounded',
        label: i18n.t('ACTION_DELETE_TRIP'),
        color: 'error',
        command: () => trip.value && confirmDeleteTrip(trip.value),
    },
]);

onMounted(() => {
    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_TRIP_PAGE);
});

useHead({
    title: () => {
        if (!trip.value && isLoadingTrip.value) return null;
        return trip.value
            ? i18n.t('META_TRIP_TITLE', { title: trip.value.title })
            : i18n.t('META_TRIP_NOT_FOUND_TITLE');
    },
});

const { isLargeScreen } = useDeviceMeta();
const tripHeaderWrapRef = ref<HTMLElement | null>(null);
const { isPast: isPastTripTitle } = useScrollPastElement(tripHeaderWrapRef, {
    selector: 'h1',
});
</script>
