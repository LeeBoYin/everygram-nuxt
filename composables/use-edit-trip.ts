const isAddingTrip = ref<boolean>(false);
const isEditingTrip = ref<boolean>(false);
const editingTrip = ref<Trip | null>(null);

export default function () {
    const { isLargeScreen, isTouchDevice } = useDeviceMeta();

    return {
        isAddingTrip,
        isEditingTrip,
        editingTrip,
        onCreateTrip: () => {
            if (!isLargeScreen.value && isTouchDevice.value) keepKeyboardOpen();
            isAddingTrip.value = true;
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
