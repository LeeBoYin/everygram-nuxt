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
            <div class="flex gap-2">
                <TripShareButton
                    text
                    rounded
                    size="small"
                    severity="contrast"
                    :trip="trip"
                />
                <MoreActionsMenuButton
                    text
                    size="small"
                    :items="moreActionsMenuItems"
                />
            </div>
        </template>
    </SubPageAppHeader>
    <TripPageLayout v-if="trip">
        <template #header>
            <div ref="tripHeaderWrapRef">
                <TripHeader :trip="trip">
                <template #banner-actions>
                    <ImageUploadButton
                        :path="`${constants.STORAGE_PATH.TRIP}/${trip.id}`"
                        :label="
                            trip.bannerImage
                                ? $t('ACTION_CHANGE_PHOTO')
                                : $t('ACTION_UPLOAD_PHOTO')
                        "
                        severity="contrast"
                        outlined
                        @upload-complete="onUploadBannerImage"
                    />
                </template>
                <template #actions>
                    <div
                        v-if="trip.isPublished || isLargeScreen"
                        class="flex gap-4"
                    >
                        <div
                            v-if="trip.isPublished"
                            class="flex items-center gap-1 text-color-light"
                        >
                            <UIcon
                                name="i-material-symbols-light-language"
                                class="size-5"
                            />
                            <div>
                                {{ $t('INFO_TRIP_HAS_BEEN_PUBLISHED') }}
                            </div>
                        </div>
                        <div v-if="isLargeScreen" class="flex gap-2">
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
                                size="large"
                                :items="moreActionsMenuItems"
                            />
                        </div>
                    </div>
                </template>
            </TripHeader>
            </div>
        </template>
        <template #side>
            <TripWeightInfo
                :gears="gearsInTrip"
                :wornGears="wornGearsInTrip"
                :consumables="consumablesInTrip"
            />
            <TripPackingCard :trip="trip" :gear-map="gearMap" />
        </template>
        <template #main>
            <!-- base gears -->
            <TripGearSection :title="$t('LABEL_BASE')" :gears="gearsInTrip">
                <template #header-actions>
                    <ActionButtonsGroup
                        v-if="isLargeScreen"
                        text
                        type="text"
                        :actions="[
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_ADD_FROM_GEARS'),
                                onClick: () => {
                                    selectingGearType = 'gears';
                                    isSelectingGears = true;
                                },
                            },
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_CREATE'),
                                onClick: () => {
                                    creatingGearType = 'gears';
                                    onCreateGear();
                                },
                            },
                        ]"
                    />
                    <MoreActionsMenuButton
                        v-else
                        text
                        icon="i-material-symbols-light-add-rounded"
                        :items="[
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_ADD_FROM_GEARS'),
                                command: () => {
                                    selectingGearType = 'gears';
                                    isSelectingGears = true;
                                },
                            },
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_CREATE_GEAR'),
                                command: () => {
                                    creatingGearType = 'gears';
                                    onCreateGear();
                                },
                            },
                        ]"
                        size="small"
                    />
                </template>
                <template #category-body="{ gears }">
                    <div class="lg:pl-12">
                        <GearDataTable
                            :gears="gears"
                            :hasQuantity="true"
                            :actions="[
                                'edit',
                                'edit-qty',
                                'move-to-worn',
                                'add-to-gears',
                                'remove',
                            ]"
                            @gear-edit="onEditGear"
                            @gear-edit-quantity="
                                (gear: GearWithQuantity) => {
                                    editingQuantityGearType = 'gears';
                                    onEditQuantity(gear);
                                }
                            "
                            @gear-add-to-gears="
                                (gear: Gear) => onAddGearToGears(gear)
                            "
                            @gear-remove="
                                (gear: Gear) => onRemoveGear(gear, 'gears')
                            "
                            @gear-move-to-worn="
                                (gear: Gear) =>
                                    onMoveGear(gear, 'gears', 'wornGears')
                            "
                            editable
                        />
                    </div>
                </template>
                <template #empty-state>
                    <HintInfo :description="$t('INFO_NO_BASE_GEAR_HINT')" />
                </template>
            </TripGearSection>

            <!-- comsumables -->
            <TripConsumableSection
                :title="$t('LABEL_CONSUMABLES')"
                :consumables="consumablesInTrip"
            >
                <template #header-actions>
                    <ActionButtonsGroup
                        text
                        :type="isLargeScreen ? 'text' : 'icon'"
                        :actions="[
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_CREATE'),
                                onClick: () => onCreateConsumable(),
                            },
                        ]"
                        :size="isLargeScreen ? 'medium' : 'small'"
                    />
                </template>
                <template #category-body="{ consumables }">
                    <div class="lg:pl-12">
                        <ConsumableDataTable
                            :consumables="consumables"
                            @consumable-edit="onEditConsumable"
                            @consumable-delete="onDeleteConsumable"
                            editable
                        />
                    </div>
                </template>
                <template #empty-state>
                    <HintInfo :description="$t('INFO_NO_CONSUMABLES_HINT')" />
                </template>
            </TripConsumableSection>

            <!-- worn gears -->
            <TripGearSection
                :title="$t('LABEL_WORN_GEARS')"
                :gears="wornGearsInTrip"
            >
                <template #header-actions>
                    <ActionButtonsGroup
                        v-if="isLargeScreen"
                        text
                        type="text"
                        :actions="[
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_ADD_FROM_GEARS'),
                                onClick: () => {
                                    selectingGearType = 'wornGears';
                                    isSelectingGears = true;
                                },
                            },
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_CREATE'),
                                onClick: () => {
                                    creatingGearType = 'wornGears';
                                    onCreateGear({
                                        categories:
                                            constants.WEARABLE_GEAR_CATEGORY_KEYS,
                                    });
                                },
                            },
                        ]"
                    />
                    <MoreActionsMenuButton
                        v-else
                        text
                        icon="i-material-symbols-light-add-rounded"
                        :items="[
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_ADD_FROM_GEARS'),
                                command: () => {
                                    selectingGearType = 'wornGears';
                                    isSelectingGears = true;
                                },
                            },
                            {
                                icon: 'i-material-symbols-light-add-rounded',
                                label: $t('ACTION_CREATE_GEAR'),
                                command: () => {
                                    creatingGearType = 'wornGears';
                                    onCreateGear({
                                        categories:
                                            constants.WEARABLE_GEAR_CATEGORY_KEYS,
                                    });
                                },
                            },
                        ]"
                        size="small"
                    />
                </template>
                <template #category-body="{ gears }">
                    <div class="lg:pl-12">
                        <GearDataTable
                            :gears="gears"
                            :hasQuantity="true"
                            :actions="[
                                'edit',
                                'edit-qty',
                                'move-to-gears',
                                'add-to-gears',
                                'remove',
                            ]"
                            @gear-edit="onEditGear"
                            @gear-edit-quantity="
                                (gear: GearWithQuantity) => {
                                    editingQuantityGearType = 'wornGears';
                                    onEditQuantity(gear);
                                }
                            "
                            @gear-add-to-gears="
                                (gear: Gear) => onAddGearToGears(gear)
                            "
                            @gear-remove="
                                (gear: Gear) => onRemoveGear(gear, 'wornGears')
                            "
                            @gear-move-to-gears="
                                (gear: Gear) =>
                                    onMoveGear(gear, 'wornGears', 'gears')
                            "
                            editable
                        />
                    </div>
                </template>
                <template #empty-state>
                    <HintInfo :description="$t('INFO_NO_WORN_GEAR_HINT')" />
                </template>
            </TripGearSection>
        </template>
    </TripPageLayout>
    <PageLoading v-else-if="isFetchingTrips" />
    <EmptyState
        :title="$t('INFO_TRIP_NOT_FOUND')"
        :description="$t('INFO_TRIP_NOT_FOUND_DESC')"
        image-src="/image/illustration/illu-camping.svg"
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
        :existing-gear-ids="
            selectingGearType === 'wornGears'
                ? selectedWornGearIds
                : selectedGearIds
        "
        :categories="
            selectingGearType === 'wornGears'
                ? constants.WEARABLE_GEAR_CATEGORY_KEYS
                : undefined
        "
        :dialog-title="
            selectingGearType === 'wornGears'
                ? $t('ACTION_SELECT_WORN_GEARS')
                : $t('ACTION_SELECT_BASE_GEARS')
        "
        :action-label="$t('ACTION_ADD_TO_TRIP')"
        :no-gear-hint="
            selectingGearType === 'wornGears'
                ? $t('INFO_NO_USER_WEARABLE_GEARS')
                : $t('INFO_NO_USER_GEARS')
        "
        :getIsDisabled="
            (gear: Gear) =>
                Boolean(
                    selectingGearType === 'wornGears'
                        ? isWornGearInTripMap[gear.id]
                        : isGearInTripMap[gear.id],
                )
        "
        :getGearHint="
            (gear: Gear) => {
                if (selectingGearType === 'wornGears') {
                    if (isWornGearInTripMap[gear.id]) {
                        return $t('INFO_ADDED');
                    } else if (isGearInTripMap[gear.id]) {
                        return $t('INFO_IN_BASE');
                    }
                } else {
                    if (isGearInTripMap[gear.id]) {
                        return $t('INFO_ADDED');
                    } else if (isWornGearInTripMap[gear.id]) {
                        return $t('INFO_IN_WORN');
                    }
                }
                return '';
            }
        "
        @complete="onCompletSelectGears"
        @cancel="isSelectingGears = false"
    />
    <GearEditorDialog
        :is-in-trip-page="true"
        @complete-create="onCompleteCreateGearInTrip"
    />
    <GearQuantityEditorDialog @complete-edit="onCompleteEditQuantity" />
    <TripInfoEditorDialog />
    <TripCloneDialog />
    <ConsumableEditorDialog :tripId="tripId" />
</template>

<script setup lang="ts">
import { map as _map, reduce as _reduce, values as _values } from 'lodash-es';
definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});
const userTripsStore = useUserTripsStore();
const { trips, isFetchingTrips } = storeToRefs(userTripsStore);
const userGearsStore = useUserGearsStore();
const { gearMap } = storeToRefs(userGearsStore);
const i18n = useI18n();
const toast = useToast();
const { errorToast } = useErrorToast();

const route = useRoute();
const tripId = computed(() => route.params.id as string);
const trip = computed(() =>
    trips.value.find((trip: Trip) => trip.id === tripId.value),
);

//  gears
const gearsInTrip = computed<GearWithQuantity[]>(() =>
    trip.value
        ? _map(dataUtils.getGearsInTrip(trip.value, gearMap.value), (gear) => ({
              ...gear,
              quantity: trip.value?.gears[gear.id]?.quantity || 0,
          }))
        : [],
);
const isGearInTripMap = computed<Record<string, boolean>>(() => {
    if (!trip.value) return {};
    return _reduce(
        trip.value.gears,
        (acc, gear) => {
            acc[gear.id] = true;
            return acc;
        },
        {} as Record<string, boolean>,
    );
});

// worn gears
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
const isWornGearInTripMap = computed<Record<string, boolean>>(() => {
    if (!trip.value) return {};
    return _reduce(
        trip.value.wornGears,
        (acc, gear) => {
            acc[gear.id] = true;
            return acc;
        },
        {} as Record<string, boolean>,
    );
});

// consumables
const consumablesInTrip = computed<Consumable[]>(() =>
    trip.value ? _values(trip.value.consumables) : [],
);

// for gear selector
const isSelectingGears = ref<boolean>(false);
const selectingGearType = ref<TripGearType>('gears');
const selectedGearIds = computed(() =>
    trip.value ? Object.keys(trip.value.gears) : [],
);
const selectedWornGearIds = computed(() =>
    trip.value ? Object.keys(trip.value.wornGears) : [],
);
const onCompletSelectGears = (selectedGears: TripGear[]) => {
    userTripsStore.setGearsToTrip(
        tripId.value,
        selectedGears,
        selectingGearType.value,
    );
    isSelectingGears.value = false;
};

watch(tripId, () => {
    isSelectingGears.value = false;
});

// for GearEditor
const { onCreateGear, onEditGear, isEditingGear } = useEditGear();
const creatingGearType = ref<TripGearType>('gears');
const onCompleteCreateGearInTrip = (gear: Gear) => {
    userTripsStore.setGearsToTrip(
        tripId.value,
        [{ id: gear.id, quantity: 1 }],
        creatingGearType.value,
    );
};

// for GearQuantityEditor
const { onEditQuantity, editingGearWithQuantity } = useEditQuantity();
const editingQuantityGearType = ref<TripGearType>('gears');
const onCompleteEditQuantity = (quantity: number) => {
    if (!editingGearWithQuantity.value) {
        return;
    }
    userTripsStore.setGearsToTrip(
        tripId.value,
        [
            {
                id: editingGearWithQuantity.value.id,
                quantity,
            },
        ],
        editingQuantityGearType.value,
    );
};

const onAddGearToGears = async (gear: Gear) => {
    if (!gear.isForOneTrip) {
        return;
    }
    await userGearsStore.updateGear({
        id: gear.id,
        gearData: {
            isForOneTrip: false,
        },
    });
    toast.add({
        color: 'neutral',
        title: i18n.t('INFO_GEAR_ADDED_TO_GEARS', {
            gearName: gear.name,
        }),
        duration: constants.TOAST_TTL,
    });
};

const onRemoveGear = async (gear: Gear, type: TripGearType) => {
    if (gear.isForOneTrip) {
        confirmDeleteDialog({
            message: i18n.t('MESSAGE_CONFIRM_DELETE_GEAR_FROM_TRIP', {
                gearName: gear.name,
            }),
            header: i18n.t('ACTION_REMOVE_FROM_TRIP'),
            toastSummary: i18n.t('FEEDBACK_GEAR_DELETED_FROM_TRIP'),
            onAccept: async () => {
                try {
                    await userTripsStore.removeGearsFromTrip(
                        tripId.value,
                        [gear.id],
                        type,
                    );
                    await userGearsStore.deleteGear(gear.id);
                } catch (error) {
                    errorToast('Failed to remove gear from trip', error);
                }
            },
        });
    } else {
        await userTripsStore.removeGearsFromTrip(tripId.value, [gear.id], type);
    }
};

const onMoveGear = async (gear: Gear, from: TripGearType, to: TripGearType) => {
    try {
        await userTripsStore.moveGearsInTrip(tripId.value, [gear.id], from, to);
        toast.add({
            color: 'neutral',
            title: i18n.t(
                to === 'gears'
                    ? 'FEEDBACK_GEAR_MOVED_TO_GEARS'
                    : 'FEEDBACK_GEAR_MOVED_TO_WORN',
                { gearName: gear.name },
            ),
            duration: constants.TOAST_TTL,
        });
    } catch (error) {
        errorToast('Failed to move gear in trip', error);
    }
};

// for TripInfoEditor & TripCloneDialog
const { onEditTrip } = useEditTrip();
const { onCloneTrip } = useCloneTrip();

// consumables
const { onCreateConsumable, onEditConsumable } = useEditConsumable();

const { confirmDeleteDialog } = useUiUtils();
const onDeleteConsumable = (consumable: Consumable) => {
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
    ...(hasPackableItems.value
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
    {
        icon: 'i-material-symbols-light-edit-outline-rounded',
        label: i18n.t('ACTION_EDIT_TRIP'),
        command: () => trip.value && onEditTrip(trip.value),
    },
    {
        icon: 'i-material-symbols-light-content-copy-outline-rounded',
        label: i18n.t('ACTION_CLONE_TRIP'),
        command: () => trip.value && onCloneTrip(trip.value),
    },
    {
        icon: 'i-material-symbols-light-delete-outline-rounded',
        label: i18n.t('ACTION_DELETE_TRIP'),
        color: 'error',
        command: () => trip.value && confirmDeleteTrip(trip.value),
    },
]);

const onUploadBannerImage = ({
    downloadUrl,
    fileName,
}: {
    downloadUrl: string;
    fileName: string;
}) => {
    if (trip.value) {
        userTripsStore.updateTrip({
            id: trip.value.id,
            tripData: {
                bannerImage: {
                    url: downloadUrl,
                    fileName,
                },
            },
        });
        analyticsUtils.log(
            constants.ANALYTICS_EVENTS.UPLOAD_TRIP_BANNER_IMAGE,
            {
                trip_id: trip.value.id,
            },
        );
    }
};

useHead({
    title: () => {
        if (isFetchingTrips.value) return null;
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
