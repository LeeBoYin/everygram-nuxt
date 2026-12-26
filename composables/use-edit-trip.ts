const isAddingTrip = ref<boolean>(false);
const isEditingTrip = ref<boolean>(false);
const editingTrip = ref<Trip | null>(null);
// go into the new trip once it is created
const isOpeningNewTrip = ref<boolean>(false);

export default function () {
    const { isLargeScreen, isTouchDevice } = useDeviceMeta();

    const onCreateTrip = () => {
        if (!isLargeScreen.value && isTouchDevice.value) keepKeyboardOpen();
        isOpeningNewTrip.value = false;
        isAddingTrip.value = true;
    };

    return {
        isOpeningNewTrip,
        isAddingTrip,
        isEditingTrip,
        editingTrip,
        onCreateTrip,
        onCreateFirstTrip: () => {
            onCreateTrip();
            isOpeningNewTrip.value = true;
        },
        onEditTrip: (trip: Trip) => {
            editingTrip.value = trip;
            isEditingTrip.value = true;
        },
        onCompleteCreateTrip: () => {
            isAddingTrip.value = false;
        },
        onCompleteEditTrip: () => {
            isEditingTrip.value = false;
            editingTrip.value = null;
        },
        onCancelEditTrip: () => {
            isAddingTrip.value = false;
            isEditingTrip.value = false;
            editingTrip.value = null;
        },
    };
}
