import { getStorage } from 'firebase-admin/storage';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import _ from 'lodash';
import { isSafeStorageFileName } from '../utils/storage-file-name';
import { syncTripSharePhotos } from '../utils/trip-publish-unpublish';
import { waitAll } from '../utils/wait-all';

const SHARED_FIELDS = ['order', 'image', 'thumbnail', 'tags', 'shapes'];

export const onTripPhotoWritten = onDocumentWritten(
    'tripPhoto/{photoId}',
    async (event) => {
        const newPhoto = event.data?.after.data() as TripPhoto | undefined;
        const oldPhoto = event.data?.before.data() as TripPhoto | undefined;
        const tripId = (newPhoto ?? oldPhoto)?.tripId;
        if (!tripId) {
            return;
        }

        // 1. the photo is deleted: delete its files
        const deleteFilesPromise = (async () => {
            if (newPhoto || !oldPhoto) {
                return;
            }
            const fileNames = [
                oldPhoto.image?.fileName,
                oldPhoto.thumbnail?.fileName,
            ].filter(isSafeStorageFileName);
            await waitAll(
                fileNames.map((fileName) =>
                    getStorage()
                        .bucket()
                        .file(`trip/${tripId}/${fileName}`)
                        // already gone if the whole trip is deleted
                        .delete({ ignoreNotFound: true }),
                ),
            );
        })();

        // 2. update the trip share, if there is one
        const syncPromise = _.isEqual(
            _.pick(oldPhoto, SHARED_FIELDS),
            _.pick(newPhoto, SHARED_FIELDS),
        )
            ? Promise.resolve()
            : syncTripSharePhotos(tripId);

        await waitAll([deleteFilesPromise, syncPromise]);
    },
);
