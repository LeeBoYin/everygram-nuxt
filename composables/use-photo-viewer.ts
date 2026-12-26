type Viewed = {
    source: 'trip' | 'gear' | 'trip-share';
    photoId: string;
    isSharing: boolean;
};

/**
 * Which photo of a page is open in `PhotoLightbox`, and if its share image is.
 * Kept in the history entry of the page: it is there again after a reload, and
 * the URL stays the same.
 */
export default function usePhotoViewer(
    source: Viewed['source'],
    photos: MaybeRefOrGetter<readonly { id: string }[]>,
) {
    const isOpen = ref(false);
    const isSharing = ref(false);
    const index = ref(0);

    // sync: before a click on a link in it leaves the page
    watch(
        [isOpen, isSharing, () => toValue(photos)[index.value]?.id],
        ([open, sharing, photoId], [wasOpen]) => {
            if (!open && !wasOpen) return;
            const viewed: Viewed | undefined =
                open && photoId
                    ? { source, photoId, isSharing: sharing }
                    : undefined;
            window.history.replaceState(
                { ...window.history.state, viewedPhoto: viewed },
                '',
            );
        },
        { flush: 'sync' },
    );

    onMounted(() => {
        // the photos may only be loaded later
        const stop = watch(
            () => toValue(photos).map(({ id }) => id),
            async (ids) => {
                const viewed: Viewed | undefined =
                    window.history.state?.viewedPhoto;
                const viewedIndex =
                    viewed?.source === source
                        ? ids.indexOf(viewed.photoId)
                        : -1;
                if (!isOpen.value && viewedIndex < 0) return;
                await nextTick(); // `stop` is set
                stop();
                if (isOpen.value) return;
                index.value = viewedIndex;
                isSharing.value = viewed!.isSharing;
                isOpen.value = true;
            },
            { immediate: true },
        );
    });

    const openPhoto = (photoIndex: number) => {
        index.value = photoIndex;
        isOpen.value = true;
        analyticsUtils.log(constants.ANALYTICS_EVENTS.OPEN_TRIP_PHOTO, {
            source,
        });
    };

    return { isOpen, isSharing, index, openPhoto };
}
