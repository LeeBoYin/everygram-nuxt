import { computed, ref, watch, type Ref } from 'vue';

const otherSection = (type: TripGearType): TripGearType =>
    type === 'gears' ? 'wornGears' : 'gears';

export default function useTripGearActions(
    trip: Ref<Trip | undefined>,
    tripId: Ref<string>,
    /** Closes the gear panel first, so no dialog opens on top of it */
    closeGearPanelThen: (next: () => void) => void,
) {
    const userTripsStore = useUserTripsStore();
    const userGearsStore = useUserGearsStore();
    const userTripPhotosStore = useUserTripPhotosStore();
    const i18n = useI18n();
    const { offlineToast } = useAppToast();
    const { showStatus } = useStatusChip();
    const { errorToast } = useErrorToast();
    const { confirmDeleteDialog, confirmRemoveTaggedItem } = useUiUtils();
    const { openCreate, openGear, toggleGear } = useGearPanel();
    const { addToGears } = useAddToGears();

    const isSelectingGears = ref(false);
    const selectingGearType = ref<TripGearType>('gears');

    watch(tripId, () => {
        isSelectingGears.value = false;
    });

    const selectorProps = computed(() => {
        const section = selectingGearType.value;
        const isWorn = section === 'wornGears';
        const selected = trip.value?.[section] ?? {};
        const other = trip.value?.[otherSection(section)] ?? {};
        const getIsDisabled = (gear: Gear) => Boolean(selected[gear.id]);

        return {
            section,
            dialogTitle: i18n.t(
                isWorn
                    ? 'ACTION_SELECT_WORN_GEARS'
                    : 'ACTION_SELECT_BASE_GEARS',
            ),
            actionLabel: i18n.t('ACTION_ADD_TO_TRIP'),
            noGearHint: i18n.t('INFO_NO_USER_GEARS'),
            getIsDisabled,
            getGearHint(gear: Gear) {
                if (getIsDisabled(gear)) return i18n.t('INFO_ADDED');
                if (other[gear.id])
                    return i18n.t(isWorn ? 'INFO_IN_BASE' : 'INFO_IN_WORN');
                return '';
            },
        };
    });

    const onCompleteSelectGears = async (selectedGears: TripGear[]) => {
        const saving = userTripsStore.setGearsToTrip(
            tripId.value,
            selectedGears,
            selectingGearType.value,
        );
        // closed at once, without waiting for the write
        isSelectingGears.value = false;
        await saving;
        if (selectedGears.length) {
            analyticsUtils.log(constants.ANALYTICS_EVENTS.ADD_GEAR_TO_TRIP, {
                source: 'library',
            });
        }
    };

    const onRemoveGear = async (gear: Gear, type: TripGearType) => {
        const item = { type: 'gear', itemId: gear.id } as const;
        // the tags stay when the gear is still in the other section
        const tagCount = trip.value?.[otherSection(type)]?.[gear.id]
            ? 0
            : userTripPhotosStore.countTagsInTrip(tripId.value, item);
        const removeFromTrip = () =>
            tagCount
                ? userTripPhotosStore.removeItemWithTags(
                      tripId.value,
                      type,
                      item,
                  )
                : userTripsStore.removeGearsFromTrip(
                      tripId.value,
                      [gear.id],
                      type,
                  );

        if (gear.isForOneTrip) {
            // deletes the gear, which needs the server
            if (!navigator.onLine) return offlineToast();
            confirmDeleteDialog({
                message: tagCount
                    ? i18n.t(
                          'MESSAGE_CONFIRM_DELETE_TAGGED_GEAR_FROM_TRIP',
                          { gearName: gear.name, count: tagCount },
                          tagCount,
                      )
                    : i18n.t('MESSAGE_CONFIRM_DELETE_GEAR_FROM_TRIP', {
                          gearName: gear.name,
                      }),
                header: i18n.t('ACTION_DELETE_GEAR'),
                toastSummary: i18n.t('FEEDBACK_GEAR_DELETED_FROM_TRIP'),
                onAccept: async () => {
                    try {
                        await removeFromTrip();
                        await userGearsStore.deleteGear(gear.id);
                    } catch (error) {
                        errorToast('Failed to remove gear from trip', error);
                        return false;
                    }
                },
            });
        } else if (tagCount) {
            confirmRemoveTaggedItem({
                name: gear.name,
                count: tagCount,
                onAccept: removeFromTrip,
            });
        } else {
            await removeFromTrip();
        }
    };

    const onMoveGear = async (gear: Gear, from: TripGearType) => {
        const to = otherSection(from);
        try {
            await userTripsStore.moveGearsInTrip(
                tripId.value,
                [gear.id],
                from,
                to,
            );
            showStatus(
                i18n.t(
                    to === 'gears'
                        ? 'FEEDBACK_GEAR_MOVED_TO_GEARS'
                        : 'FEEDBACK_GEAR_MOVED_TO_WORN',
                    { gearName: gear.name },
                ),
            );
        } catch (error) {
            errorToast('Failed to move gear in trip', error);
        }
    };

    const gearActions = {
        select(section: TripGearType) {
            closeGearPanelThen(() => {
                selectingGearType.value = section;
                isSelectingGears.value = true;
            });
        },
        create: (section: TripGearType) =>
            closeGearPanelThen(() => openCreate({ section })),
        open: (gear: Gear) => toggleGear(gear),
        edit: (gear: Gear) => openGear(gear, { edit: true }),
        addToGears,
        remove: onRemoveGear,
        move: onMoveGear,
    };

    return {
        gearActions,
        isSelectingGears,
        selectorProps,
        onCompleteSelectGears,
    };
}

export type TripGearActions = ReturnType<
    typeof useTripGearActions
>['gearActions'];
