import { encodeImage, getImageSize } from '~/utils/image-encoding';

/** Uploads photos of a trip in two sizes, with the ratio of the original. */
export default function useTripPhotoUpload(tripId: Ref<string>) {
    const { t } = useI18n();
    const { errorToast } = useErrorToast();
    const store = useUserTripPhotos();
    const { uploadFile } = useStorage();

    /** Ids of the photos on their way */
    const uploadingIds = ref<string[]>([]);
    const freeCount = computed(
        () => store.getFreePhotoIds(tripId.value, uploadingIds.value).length,
    );
    // the local cache has a photo before its upload is done: it takes the place
    // of the placeholder right away
    const pendingIds = computed(() => {
        const saved = store.getPhotosOfTrip(tripId.value).map(({ id }) => id);
        return uploadingIds.value.filter((id) => !saved.includes(id));
    });

    const uploadPhoto = async (id: string, file: File) => {
        const currentTripId = tripId.value;
        const { tripPhotoMaxSide, tripPhotoThumbnailMinSide } = constants.LIMIT;
        const image = await encodeImage(file, {
            maxWidth: tripPhotoMaxSide,
            maxHeight: tripPhotoMaxSide,
            strict: false, // never the original, even if it is smaller
        });
        const size = await getImageSize(image);
        const scale = Math.min(
            1,
            tripPhotoThumbnailMinSide / Math.min(size.width, size.height),
        );
        const thumbnail = await encodeImage(image, {
            width: Math.round(size.width * scale),
            height: Math.round(size.height * scale),
            strict: false,
        });
        const thumbnailSize = await getImageSize(thumbnail);

        const name = crypto.randomUUID();
        const upload = async (
            blob: Blob,
            suffix: string,
            { width, height }: { width: number; height: number },
        ): Promise<TripPhotoImage> => {
            const result = await uploadFile({
                file: blob,
                path: `${constants.STORAGE_PATH.TRIP}/${currentTripId}`,
                fileName: `${name}-${suffix}`,
                silent: true,
                isImmutable: true,
            });
            if (!result) throw new Error('Upload failed');
            return {
                url: result.downloadUrl,
                fileName: result.fileName,
                width,
                height,
            };
        };
        const [uploadedImage, uploadedThumbnail] = await Promise.all([
            upload(image, 'lg', size),
            upload(thumbnail, 'sm', thumbnailSize),
        ]);
        await store.createPhoto(id, {
            tripId: currentTripId,
            image: uploadedImage,
            thumbnail: uploadedThumbnail,
        });
        analyticsUtils.log(constants.ANALYTICS_EVENTS.UPLOAD_TRIP_PHOTO);
    };

    const uploadPhotos = async (files: File[]) => {
        const ids = store.getFreePhotoIds(tripId.value, uploadingIds.value);
        if (files.length > ids.length) {
            errorToast(
                t('ERROR_TOO_MANY_PHOTOS', {
                    max: constants.LIMIT.maxTripPhotos,
                }),
            );
        }
        const uploads = files
            .slice(0, ids.length)
            .map((file, index) => ({ file, id: ids[index]! }));
        uploadingIds.value.push(...uploads.map(({ id }) => id));
        // one after another: keeps the chosen order, and phones run out of
        // memory with several large photos at once
        for (const { file, id } of uploads) {
            try {
                await uploadPhoto(id, file);
            } catch (error) {
                errorToast(t('ERROR_UPLOAD_PHOTO'), error);
            } finally {
                uploadingIds.value = uploadingIds.value.filter(
                    (uploadingId) => uploadingId !== id,
                );
            }
        }
    };

    return { pendingIds, freeCount, uploadPhotos };
}
