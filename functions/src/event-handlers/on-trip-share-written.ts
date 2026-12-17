import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { generateTripOgImageAndUpdateMeta } from '../callable-functions/generate-trip-og-image';
import { removeTripOgImage } from '../utils/remove-trip-og-image';
import { shouldRegenerateTripOgImage } from '../utils/trip-og-image-trigger';

export const onTripShareWritten = onDocumentWritten(
    {
        document: 'tripShare/{tripId}',
        memory: '512MiB',
        concurrency: 4,
        timeoutSeconds: 30,
    },
    async (event) => {
        const tripId = event.params.tripId;
        const newTripShare = event.data?.after.data();
        const oldTripShare = event.data?.before.data();

        // 1. trip is unpublished or deleted: its OG image must not stay readable
        if (!newTripShare) {
            await removeTripOgImage(tripId);
            return;
        }

        // 2. generate trip og image (only if visually rendered fields changed)
        if (shouldRegenerateTripOgImage(oldTripShare, newTripShare)) {
            try {
                await generateTripOgImageAndUpdateMeta(tripId, newTripShare);
            } catch (err) {
                console.error(
                    `[onTripShareWritten] Failed to generate OG image for tripId=${tripId}:`,
                    err,
                );
            }
        }
    },
);
