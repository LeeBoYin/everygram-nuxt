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

async function syncAndPurgeTripShareCache(
    tripId: string,
    expectedExists: boolean,
) {
    const cacheKey = `trip-share-${tripId}`;
    clearNuxtData(cacheKey);

    try {
        await waitForTripShareSync(tripId, expectedExists);
        clearNuxtData(cacheKey);
        await $fetch(`/api/trip-share/${encodeURIComponent(tripId)}/purge`, {
            method: 'POST',
        });
    } catch {
        // Best-effort CDN purge; TTL fallback handles any transient failure.
    }
}

export default function () {
    const userTripsStore = useUserTripsStore();
    const { successToast } = useAppToast();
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

    const publishTrip = async (trip: Trip) => {
        if (publishingMap.value[trip.id]) return;
        publishingMap.value[trip.id] = true;
        try {
            await userTripsStore.updateTrip({
                id: trip.id,
                tripData: {
                    isPublished: true,
                },
            });
            await syncAndPurgeTripShareCache(trip.id, true);
            successToast(i18n.t('INFO_TRIP_PUBLISHED'));
            analyticsUtils.log(constants.ANALYTICS_EVENTS.PUBLISH_TRIP, {
                trip_id: trip.id,
            });
        } finally {
            delete publishingMap.value[trip.id];
        }
    };

    const unpublishTrip = async (trip: Trip) => {
        if (unpublishingMap.value[trip.id]) return;
        unpublishingMap.value[trip.id] = true;
        try {
            await userTripsStore.updateTrip({
                id: trip.id,
                tripData: {
                    isPublished: false,
                },
            });
            await syncAndPurgeTripShareCache(trip.id, false);
            successToast(i18n.t('INFO_TRIP_UNPUBLISHED'));
            analyticsUtils.log(constants.ANALYTICS_EVENTS.UNPUBLISH_TRIP, {
                trip_id: trip.id,
            });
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
