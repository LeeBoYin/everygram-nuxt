import {
    collection,
    deleteDoc,
    deleteField,
    doc,
    onSnapshot,
    query,
    serverTimestamp,
    setDoc,
    updateDoc,
    where,
    writeBatch,
} from '~/utils/firestore/lazy';
import { sortBy as _sortBy } from 'lodash-es';
import { getFreeSlots, isTagOf, toTagFields } from '~/utils/photo-tags';

type TagItem = Pick<TripPhotoTag, 'type' | 'itemId'>;

/**
 * Photos of all the user's trips. There are at most 3 per trip, so one query
 * serves the trip pages and the photos of a gear. Only starts when needed, see
 * `useUserTripPhotos`.
 */
export const useUserTripPhotosStore = defineStore('userTripPhotosStore', () => {
    const { getFirestoreDB } = firebaseUtils;
    const { user } = storeToRefs(useUserStore());
    const getPhotoRef = (id: string) => doc(getFirestoreDB(), 'tripPhoto', id);
    const getTripRef = (id: string) => doc(getFirestoreDB(), 'trip', id);

    const photos = ref<TripPhoto[]>([]);
    const isReady = ref(false);
    let unsubscribe: (() => void) | undefined;

    const start = () => {
        if (unsubscribe || !user.value) return;
        unsubscribe = onSnapshot(
            query(
                collection(getFirestoreDB(), 'tripPhoto'),
                where('ownerUid', '==', user.value.uid),
            ),
            (snapshot) => {
                photos.value = snapshot.docs.map(
                    (doc) => ({ ...doc.data(), id: doc.id }) as TripPhoto,
                );
                isReady.value = true;
            },
            (error) => {
                console.error('Failed to load trip photos', error);
                destroy(); // tried again by the next page that needs them
            },
        );
    };

    const destroy = () => {
        unsubscribe?.();
        unsubscribe = undefined;
        photos.value = [];
        isReady.value = false;
    };

    const getPhotosOfTrip = (tripId: string) =>
        _sortBy(
            photos.value.filter((photo) => photo.tripId === tripId),
            ['order', 'id'],
        );
    const getPhoto = (id: string) =>
        photos.value.find((photo) => photo.id === id);

    const getFreePhotoIds = (tripId: string, reservedIds: string[] = []) =>
        getFreeSlots(
            tripId,
            [...getPhotosOfTrip(tripId).map(({ id }) => id), ...reservedIds],
            constants.LIMIT.maxTripPhotos,
        );

    const createPhoto = async (
        id: string,
        photo: Pick<TripPhoto, 'tripId' | 'image' | 'thumbnail'>,
    ) => {
        if (!user.value) return;
        const last = getPhotosOfTrip(photo.tripId).at(-1);
        await setDoc(getPhotoRef(id), {
            ...photo,
            ownerUid: user.value.uid,
            order: last ? last.order + 1 : 0,
            tags: [],
            gearIds: [],
            created: serverTimestamp(),
            updated: serverTimestamp(),
        });
    };

    const deletePhoto = (id: string) => deleteDoc(getPhotoRef(id));

    const movePhotoTo = async (photo: TripPhoto, target: number) => {
        const siblings = getPhotosOfTrip(photo.tripId);
        const index = siblings.findIndex(({ id }) => id === photo.id);
        if (index < 0 || !siblings[target]) return;
        siblings.splice(target, 0, ...siblings.splice(index, 1));
        const batch = writeBatch(getFirestoreDB());
        siblings.forEach(({ id, order }, newOrder) => {
            if (order === newOrder) return;
            batch.update(getPhotoRef(id), {
                order: newOrder,
                updated: serverTimestamp(),
            });
        });
        await batch.commit();
    };

    /** Moves a photo one place, towards the start or the end */
    const movePhoto = async (photo: TripPhoto, direction: -1 | 1) => {
        const index = getPhotosOfTrip(photo.tripId).findIndex(
            ({ id }) => id === photo.id,
        );
        if (index >= 0) await movePhotoTo(photo, index + direction);
    };

    const setTags = (id: string, tags: TripPhotoTag[]) =>
        updateDoc(getPhotoRef(id), {
            ...toTagFields(tags),
            updated: serverTimestamp(),
        });

    /**
     * Adds a tag. For a gear that isn't in the trip yet, `section` is where to
     * add it, in the same write.
     */
    const addTag = async (
        photo: TripPhoto,
        tag: TripPhotoTag,
        section?: TripGearType,
    ) => {
        const tags = [...(getPhoto(photo.id) ?? photo).tags, tag];
        if (tags.length > constants.LIMIT.maxTagsPerPhoto) return;
        const batch = writeBatch(getFirestoreDB());
        batch.update(getPhotoRef(photo.id), {
            ...toTagFields(tags),
            updated: serverTimestamp(),
        });
        if (section && tag.type === 'gear') {
            batch.update(getTripRef(photo.tripId), {
                [`${section}.${tag.itemId}`]: { id: tag.itemId, quantity: 1 },
                updated: serverTimestamp(),
            });
        }
        await batch.commit();
    };

    const moveTag = async (
        photoId: string,
        tagId: string,
        position: Pick<TripPhotoTag, 'x' | 'y'>,
    ) => {
        const photo = getPhoto(photoId);
        if (!photo) return;
        await setTags(
            photoId,
            photo.tags.map((tag) =>
                tag.id === tagId ? { ...tag, ...position } : tag,
            ),
        );
    };

    const removeTag = async (photoId: string, tagId: string) => {
        const photo = getPhoto(photoId);
        if (!photo) return;
        await setTags(
            photoId,
            photo.tags.filter((tag) => tag.id !== tagId),
        );
    };

    const countTagsInTrip = (tripId: string, item: TagItem) =>
        getPhotosOfTrip(tripId).reduce(
            (sum, { tags }) =>
                sum + tags.filter((tag) => isTagOf(tag, item)).length,
            0,
        );

    /** Removes an item from the trip together with its tags */
    const removeItemWithTags = async (
        tripId: string,
        section: TripPackingSection,
        item: TagItem,
    ) => {
        const data = { [`${section}.${item.itemId}`]: deleteField() };
        const batch = writeBatch(getFirestoreDB());
        batch.update(getTripRef(tripId), {
            ...data,
            updated: serverTimestamp(),
        });
        for (const { id, tags } of getPhotosOfTrip(tripId)) {
            const rest = tags.filter((tag) => !isTagOf(tag, item));
            if (rest.length === tags.length) continue;
            batch.update(getPhotoRef(id), {
                ...toTagFields(rest),
                updated: serverTimestamp(),
            });
        }
        await usePendingEditsStore().saveTripEdit({
            tripId,
            tripTitle: useUserTripsStore().getTripById(tripId)?.title ?? '',
            data,
            write: () => batch.commit(),
        });
    };

    return {
        photos,
        isReady,
        start,
        destroy,
        getPhotosOfTrip,
        getFreePhotoIds,
        createPhoto,
        deletePhoto,
        movePhoto,
        movePhotoTo,
        addTag,
        moveTag,
        removeTag,
        countTagsInTrip,
        removeItemWithTags,
    };
});
