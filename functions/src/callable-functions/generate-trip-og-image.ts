import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { removeTripOgImage } from '../utils/remove-trip-og-image';

/**
 * Generates a trip OG image with Satori, uploads it to storage, and updates tripMeta.ogImageUrl.
 * @param tripId Trip ID
 * @param tripShareData Optional TripShare document snapshot data (avoids an extra Firestore read)
 * @returns ogImageUrl
 */
export const generateTripOgImageAndUpdateMeta = async (
    tripId: string,
    tripShareData?: Partial<TripShare>,
): Promise<string | undefined> => {
    if (!tripId || typeof tripId !== 'string') {
        throw new Error('tripId is required and must be a string');
    }

    const db = getFirestore();
    let tripShare = tripShareData;
    if (!tripShare) {
        const snap = await db.collection('tripShare').doc(tripId).get();
        if (!snap.exists) {
            return;
        }
        tripShare = snap.data() as Partial<TripShare>;
    }

    // 1. Render 1200x630 JPEG buffer via Satori + Resvg + Sharp. Loaded on use:
    // every function loads this file when it starts
    const { renderTripOgImage } =
        await import('../utils/render-trip-og-image.js');
    const imageBuffer = await renderTripOgImage(tripShare);

    // 2. Upload directly to Firebase Storage
    const bucket = getStorage().bucket();
    const ogImagePath = `trip/${tripId}/og-image`;
    const file = bucket.file(`${ogImagePath}/og-image.jpeg`);
    await file.save(imageBuffer, {
        contentType: 'image/jpeg',
        resumable: false,
        metadata: {
            cacheControl: 'public, max-age=86400',
        },
    });

    // 3. Get download URL
    const [url] = await file.getSignedUrl({
        action: 'read',
        expires: '01-01-2500',
    });

    // 4. Update tripMeta.ogImageUrl. The trip can be unpublished while the image
    // is being generated, so check tripShare and write in one transaction.
    const isStillShared = await db.runTransaction(async (transaction) => {
        const tripShareDoc = await transaction.get(
            db.collection('tripShare').doc(tripId),
        );
        if (!tripShareDoc.exists) return false;
        transaction.set(
            db.collection('tripMeta').doc(tripId),
            { tripId, ogImageUrl: url },
            { merge: true },
        );
        return true;
    });
    if (!isStillShared) {
        await removeTripOgImage(tripId);
        return;
    }

    return url;
};
