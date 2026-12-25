import {
    CallableRequest,
    HttpsError,
    onCall,
} from 'firebase-functions/v2/https';
import { requireClientVersion } from '../utils/client-version';
import { purgeTripShareCache } from '../utils/purge-trip-share-cache';
import { setTripPublished as saveTripPublished } from '../utils/trip-publish-unpublish';

const MIN_CLIENT_VERSION = 1;
const TRIP_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

// Publishes or unpublishes a trip. Returns when the public page is ready (or
// gone), and finishes even if the user closes the app meanwhile.
export const setTripPublished = onCall(
    { region: 'asia-northeast1', enforceAppCheck: true },
    async (request: CallableRequest<any>) => {
        const userId = request.auth?.uid;
        if (!userId) {
            throw new HttpsError('unauthenticated', 'Login required');
        }
        requireClientVersion(request.data, MIN_CLIENT_VERSION);
        const { tripId, isPublished } = request.data;
        if (
            typeof tripId !== 'string' ||
            !TRIP_ID_PATTERN.test(tripId) ||
            typeof isPublished !== 'boolean'
        ) {
            throw new HttpsError(
                'invalid-argument',
                'tripId and isPublished are required',
            );
        }

        const result = await saveTripPublished({ tripId, userId, isPublished });
        if (result === 'not-found') {
            throw new HttpsError('not-found', 'Trip not found');
        }
        if (result === 'not-shareable') {
            throw new HttpsError(
                'failed-precondition',
                'The gears of the owner are missing',
            );
        }
        // also when nothing changed: the call may be a retry after a failure
        await purgeTripShareCache(tripId);
        return { isPublished };
    },
);
