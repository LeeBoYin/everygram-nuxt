import { getApp } from 'firebase/app';
import { doc, getFirestore, onSnapshot } from 'firebase/firestore';

const TRIP_SHARE_SYNC_TIMEOUT_MS = 8000;

function waitForTripShareSync(
    tripId: string,
    expectedExists: boolean,
): Promise<void> {
    if (!import.meta.client) {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        const db = getFirestore(getApp());
        const tripShareRef = doc(db, 'tripShare', tripId);
        let settled = false;

        const finish = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            unsubscribe();
            resolve();
        };

        const timer = setTimeout(finish, TRIP_SHARE_SYNC_TIMEOUT_MS);

        const unsubscribe = onSnapshot(
            tripShareRef,
            (snap) => {
                if (snap.exists() === expectedExists) {
                    finish();
                }
            },
            () => {
                finish();
            },
        );
    });
}

function syncAndPurgeTripShareCache(tripId: string, expectedExists: boolean) {
    const cacheKey = `trip-share-${tripId}`;
    clearNuxtData(cacheKey);

    waitForTripShareSync(tripId, expectedExists)
        .then(() => {
            clearNuxtData(cacheKey);
            return $fetch(`/api/trip-share/${encodeURIComponent(tripId)}/purge`, {
                method: 'POST',
            });
        })
        .catch(() => {
            // Best-effort CDN purge; TTL fallback handles any transient failure.
        });
}

export default function () {
    const userTripsStore = useUserTripsStore();
    const toast = useToast();
    const i18n = useI18n();

    const publishTrip = async (trip: Trip) => {
        await userTripsStore.updateTrip({
            id: trip.id,
            tripData: {
                isPublished: true,
            },
        });
        syncAndPurgeTripShareCache(trip.id, true);
        toast.add({
            color: 'neutral',
            title: i18n.t('INFO_TRIP_PUBLISHED'),
            duration: constants.TOAST_TTL,
        });
        analyticsUtils.log(constants.ANALYTICS_EVENTS.PUBLISH_TRIP, {
            trip_id: trip.id,
        });
    };

    const unpublishTrip = async (trip: Trip) => {
        await userTripsStore.updateTrip({
            id: trip.id,
            tripData: {
                isPublished: false,
            },
        });
        syncAndPurgeTripShareCache(trip.id, false);
        toast.add({
            color: 'neutral',
            title: i18n.t('INFO_TRIP_UNPUBLISHED'),
            duration: constants.TOAST_TTL,
        });
        analyticsUtils.log(constants.ANALYTICS_EVENTS.UNPUBLISH_TRIP, {
            trip_id: trip.id,
        });
    };

    return {
        publishTrip,
        unpublishTrip,
    };
}
