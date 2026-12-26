/** The store of the user's trip photos, which only loads them when it is used. */
export default function useUserTripPhotos() {
    const store = useUserTripPhotosStore();
    const { user } = storeToRefs(useUserStore());
    if (import.meta.client) {
        watch(user, () => store.start(), { immediate: true });
    }
    return store;
}
