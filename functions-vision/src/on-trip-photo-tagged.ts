import { isDeepStrictEqual } from 'node:util';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { logger } from 'firebase-functions/v2';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { findShapes } from './segmenter';
import {
    getValidTags,
    hasMissingShapes,
    hasOutdatedShapes,
    pickCurrentShapes,
} from './shapes';

// same as functions/src/utils/storage-file-name.ts
const SAFE_FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/;

const downloadImage = async (
    photoId: string,
    photo: TripPhoto,
): Promise<Buffer | undefined> => {
    // the owner of the photo writes these fields: never leave the trip's folder
    const tripId = photoId.replace(/_[0-2]$/, '');
    const fileName = photo.image?.fileName;
    if (photo.tripId !== tripId || !SAFE_FILE_NAME_PATTERN.test(fileName)) {
        logger.warn('Invalid image of a trip photo', { photoId });
        return undefined;
    }
    const file = getStorage().bucket().file(`trip/${tripId}/${fileName}`);
    const [exists] = await file.exists();
    if (!exists) return undefined; // the photo was deleted in the meantime
    const [image] = await file.download();
    return image;
};

/**
 * Finds the outline of the tagged items in a trip photo, and stores it in
 * `shapes`. Never touches `tags`: the user's device writes them as a whole, and
 * would overwrite the shapes, or lose a tag.
 */
export const onTripPhotoTagged = onDocumentWritten(
    {
        document: 'tripPhoto/{photoId}',
        memory: '2GiB', // the model takes about 1 GB
        cpu: 1,
        concurrency: 1,
        maxInstances: 3,
        timeoutSeconds: 120,
    },
    async (event) => {
        const ref = event.data?.after.ref;
        if (!ref || !event.data?.after.exists) return;
        // only this function writes the shapes: never react to its own writes
        const oldShapes = event.data.before.data()?.shapes;
        if (!isDeepStrictEqual(oldShapes, event.data.after.data()?.shapes)) {
            return;
        }

        // Every tag is a write. The newest version may be done already, by the
        // event of another tag.
        const photo = (await ref.get()).data() as TripPhoto | undefined;
        if (!photo) return;
        const isMissing = hasMissingShapes(photo);
        if (!isMissing && !hasOutdatedShapes(photo)) return;

        let found: TripPhoto['shapes'];
        if (isMissing) {
            const image = await downloadImage(ref.id, photo);
            if (!image) return;
            // all of them again: a new tag also tells where other items end
            found = await findShapes(image, getValidTags(photo));
        }

        await getFirestore().runTransaction(async (transaction) => {
            const latest = (await transaction.get(ref)).data() as
                TripPhoto | undefined;
            // deleted, or already another photo at the same place
            if (latest?.image?.fileName !== photo.image?.fileName) return;
            // tags changed in the meantime have an event of their own
            transaction.update(ref, {
                shapes: pickCurrentShapes(latest, found, latest.shapes),
            });
        });
    },
);
