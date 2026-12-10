const isCloningTrip = ref<boolean>(false);
const cloningTrip = ref<Trip | null>(null);

export default function () {
    return {
        isCloningTrip,
        cloningTrip,
        onCloneTrip: (trip: Trip) => {
            cloningTrip.value = trip;
            isCloningTrip.value = true;
        },
        onCompleteCloneTrip: () => {
            isCloningTrip.value = false;
            cloningTrip.value = null;
        },
        onCancelCloneTrip: () => {
            isCloningTrip.value = false;
            cloningTrip.value = null;
        },
    };
}
