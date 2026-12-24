type TripTarget = { tripId: string; section: TripGearType };

/**
 * Saves a new gear in steps: gear, photo, then trip. If a later step fails, the
 * next `save` continues with the same gear instead of creating another one.
 */
export default function useCreateGear() {
    const userGearsStore = useUserGearsStore();
    const userTripsStore = useUserTripsStore();
    const userMetaStore = useUserMetaStore();
    const { gears } = storeToRefs(userGearsStore);
    const { userMeta } = storeToRefs(userMetaStore);
    const { uploadFile } = useStorage();

    const unfinishedGear = shallowRef<Gear | null>(null);
    let isFirstGear = false;
    let uploadedPhoto: { file: Blob; photo: StorageImage } | null = null;

    const reset = () => {
        unfinishedGear.value = null;
        uploadedPhoto = null;
    };

    const savePhoto = async (gearId: string, file: Blob | null) => {
        if (file && uploadedPhoto?.file !== file) {
            const result = await uploadFile({
                path: `${constants.STORAGE_PATH.GEAR}/${gearId}`,
                file,
                silent: true,
            });
            if (!result) throw new Error('Photo upload failed');
            const photo = {
                url: result.downloadUrl,
                fileName: result.fileName,
            };
            await userGearsStore.updateGear({
                id: gearId,
                gearData: { photo },
            });
            uploadedPhoto = { file, photo };
        } else if (!file && uploadedPhoto) {
            // removed by the user after a failed try
            await userGearsStore.updateGear({
                id: gearId,
                gearData: { photo: undefined },
            });
            uploadedPhoto = null;
        }
    };

    const save = async ({
        gearData,
        photoFile,
        trip,
    }: {
        gearData: EditingGear;
        photoFile: Blob | null;
        trip?: TripTarget;
    }) => {
        // writes would wait for the connection instead of failing
        if (!navigator.onLine) throw new Error('Offline');

        if (unfinishedGear.value) {
            await userGearsStore.updateGear({
                id: unfinishedGear.value.id,
                gearData,
            });
        } else {
            isFirstGear = isFirstLibraryGear(gears.value);
            const gear = await userGearsStore.createGear(gearData);
            if (!gear) throw new Error('Not signed in');
            unfinishedGear.value = gear;
        }
        const gearId = unfinishedGear.value!.id;

        await savePhoto(gearId, photoFile);
        if (trip) {
            await userTripsStore.setGearsToTrip(
                trip.tripId,
                [{ id: gearId, quantity: 1 }],
                trip.section,
            );
        }
        reset();

        analyticsUtils.log(constants.ANALYTICS_EVENTS.CREATE_GEAR, {
            gear_category: toGearCategoryParam(gearData.category!),
            is_first: String(isFirstGear),
        });
        if (trip) {
            analyticsUtils.log(constants.ANALYTICS_EVENTS.ADD_GEAR_TO_TRIP, {
                source: 'new',
            });
        }
        // the default for the next gear, not worth failing for
        if (
            gearData.currency &&
            gearData.currency !== userMeta.value?.currency
        ) {
            userMetaStore
                .updateUserMeta({ currency: gearData.currency })
                .catch((error) => console.error(error));
        }
    };

    /** Removes the gear left by a `save` that only finished partly. */
    const discard = () => {
        const gear = unfinishedGear.value;
        reset();
        if (gear) {
            userGearsStore
                .deleteGear(gear.id)
                .catch((error) => console.error(error));
        }
    };

    return {
        hasUnfinished: computed(() => !!unfinishedGear.value),
        save,
        discard,
    };
}
