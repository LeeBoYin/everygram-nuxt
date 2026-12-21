import { computed, ref, watch, type Ref } from 'vue';

const otherSection = (type: TripGearType): TripGearType =>
    type === 'gears' ? 'wornGears' : 'gears';

export default function useTripGearActions(
    trip: Ref<Trip | undefined>,
    tripId: Ref<string>,
) {
    const userTripsStore = useUserTripsStore();
    const userGearsStore = useUserGearsStore();
    const i18n = useI18n();
    const toast = useToast();
    const { errorToast } = useErrorToast();
    const { confirmDeleteDialog } = useUiUtils();
    const { onCreateGear, onEditGear } = useEditGear();
    const { onEditQuantity, editingGearWithQuantity } = useEditQuantity();

    const isSelectingGears = ref(false);
    const selectingGearType = ref<TripGearType>('gears');
    const creatingGearType = ref<TripGearType>('gears');
    const editingQuantityGearType = ref<TripGearType>('gears');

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
            categories: isWorn
                ? constants.WEARABLE_GEAR_CATEGORY_KEYS
                : undefined,
            dialogTitle: i18n.t(
                isWorn
                    ? 'ACTION_SELECT_WORN_GEARS'
                    : 'ACTION_SELECT_BASE_GEARS',
            ),
            actionLabel: i18n.t('ACTION_ADD_TO_TRIP'),
            noGearHint: i18n.t(
                isWorn ? 'INFO_NO_USER_WEARABLE_GEARS' : 'INFO_NO_USER_GEARS',
            ),
            getIsDisabled,
            getGearHint(gear: Gear) {
                if (getIsDisabled(gear)) return i18n.t('INFO_ADDED');
                if (other[gear.id])
                    return i18n.t(isWorn ? 'INFO_IN_BASE' : 'INFO_IN_WORN');
                return '';
            },
        };
    });

    const onCompleteSelectGears = (selectedGears: TripGear[]) => {
        userTripsStore.setGearsToTrip(
            tripId.value,
            selectedGears,
            selectingGearType.value,
        );
        isSelectingGears.value = false;
    };

    const onCompleteCreateGearInTrip = (gear: Gear) => {
        userTripsStore.setGearsToTrip(
            tripId.value,
            [{ id: gear.id, quantity: 1 }],
            creatingGearType.value,
        );
    };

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
            await userTripsStore.removeGearsFromTrip(
                tripId.value,
                [gear.id],
                type,
            );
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

    const gearActions = {
        select(section: TripGearType) {
            selectingGearType.value = section;
            isSelectingGears.value = true;
        },
        create(section: TripGearType) {
            creatingGearType.value = section;
            onCreateGear(
                section === 'wornGears'
                    ? { categories: constants.WEARABLE_GEAR_CATEGORY_KEYS }
                    : undefined,
            );
        },
        edit: onEditGear,
        editQuantity(gear: GearWithQuantity, section: TripGearType) {
            editingQuantityGearType.value = section;
            onEditQuantity(gear);
        },
        addToGears: onAddGearToGears,
        remove: onRemoveGear,
        move: onMoveGear,
    };

    return {
        gearActions,
        isSelectingGears,
        selectorProps,
        onCompleteSelectGears,
        onCompleteCreateGearInTrip,
        onCompleteEditQuantity,
    };
}

export type TripGearActions = ReturnType<
    typeof useTripGearActions
>['gearActions'];
