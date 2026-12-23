/** Saves changes of an existing gear, including its photo. */
export default function useUpdateGear() {
    const userGearsStore = useUserGearsStore();
    const userMetaStore = useUserMetaStore();
    const { userMeta } = storeToRefs(userMetaStore);
    const { uploadFile } = useStorage();

    // kept for the next try when saving fails after the upload
    let uploaded: { gearId: string; file: Blob; photo: StorageImage } | null =
        null;

    const uploadPhoto = async (gearId: string, file: Blob) => {
        if (uploaded?.file !== file || uploaded.gearId !== gearId) {
            const result = await uploadFile({
                path: `${constants.STORAGE_PATH.GEAR}/${gearId}`,
                file,
                silent: true,
            });
            if (!result) throw new Error('Photo upload failed');
            uploaded = {
                gearId,
                file,
                photo: { url: result.downloadUrl, fileName: result.fileName },
            };
        }
        return uploaded.photo;
    };

    return async (
        gear: Gear,
        {
            gearData = {},
            photoFile,
            isPhotoRemoved,
        }: {
            gearData?: EditingGear;
            photoFile?: Blob | null;
            isPhotoRemoved?: boolean;
        },
    ) => {
        // writes would wait for the connection instead of failing
        if (!navigator.onLine) throw new Error('Offline');

        const photoData: EditingGear = photoFile
            ? { photo: await uploadPhoto(gear.id, photoFile) }
            : isPhotoRemoved
              ? { photo: undefined, imgUrl: undefined }
              : {};
        await userGearsStore.updateGear({
            id: gear.id,
            gearData: { ...gearData, ...photoData },
        });
        uploaded = null;

        // the default for the next gear, not worth failing for
        const { currency } = gearData;
        if (
            currency &&
            currency !== gear.currency &&
            currency !== userMeta.value?.currency
        ) {
            userMetaStore
                .updateUserMeta({ currency })
                .catch((error) => console.error(error));
        }
    };
}
