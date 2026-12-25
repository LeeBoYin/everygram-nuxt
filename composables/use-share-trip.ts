import { waitForPendingWrites } from 'firebase/firestore';

const PENDING_WRITES_TIMEOUT_MS = 5000;

// Edits made just before publishing may still be on their way: the backend reads
// the trip from the database, so they have to arrive first.
const waitForSavedEdits = () =>
    Promise.race([
        waitForPendingWrites(firebaseUtils.getFirestoreDB()),
        new Promise<void>((resolve) =>
            setTimeout(resolve, PENDING_WRITES_TIMEOUT_MS),
        ),
    ]);

export default function () {
    const { callFunction } = useCallable();
    const { successToast } = useAppToast();
    const { errorToast } = useErrorToast();
    const i18n = useI18n();

    const publishingMap = useState<Record<string, boolean>>(
        'trip-share-publishing-map',
        () => ({}),
    );
    const unpublishingMap = useState<Record<string, boolean>>(
        'trip-share-unpublishing-map',
        () => ({}),
    );

    const isPublishingTrip = (tripId: string) =>
        Boolean(publishingMap.value[tripId]);
    const isUnpublishingTrip = (tripId: string) =>
        Boolean(unpublishingMap.value[tripId]);

    // The backend changes the trip and its public page together and purges the
    // CDN cache. `isPublished` of the trip arrives with the Firestore listener.
    const setTripPublished = async (tripId: string, isPublished: boolean) => {
        try {
            if (!navigator.onLine) throw new Error('Offline');
            await waitForSavedEdits();
            await callFunction('setTripPublished', { tripId, isPublished });
            clearNuxtData(`trip-share-${tripId}`);
            return true;
        } catch (error) {
            // the update prompt is shown instead
            if (!isClientOutdatedError(error)) {
                errorToast(i18n.t('ERROR_SAVE_GEAR'), error);
            }
            return false;
        }
    };

    const publishTrip = async (trip: Trip) => {
        if (publishingMap.value[trip.id]) return;
        publishingMap.value[trip.id] = true;
        try {
            if (await setTripPublished(trip.id, true)) {
                successToast(i18n.t('INFO_TRIP_PUBLISHED'));
                analyticsUtils.log(constants.ANALYTICS_EVENTS.PUBLISH_TRIP);
            }
        } finally {
            delete publishingMap.value[trip.id];
        }
    };

    const unpublishTrip = async (trip: Trip) => {
        if (unpublishingMap.value[trip.id]) return;
        unpublishingMap.value[trip.id] = true;
        try {
            if (await setTripPublished(trip.id, false)) {
                successToast(i18n.t('INFO_TRIP_UNPUBLISHED'));
                analyticsUtils.log(constants.ANALYTICS_EVENTS.UNPUBLISH_TRIP);
            }
        } finally {
            delete unpublishingMap.value[trip.id];
        }
    };

    return {
        publishTrip,
        unpublishTrip,
        isPublishingTrip,
        isUnpublishingTrip,
    };
}
