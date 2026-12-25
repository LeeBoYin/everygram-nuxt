import { keyBy as _keyBy } from 'lodash-es';
import {
    collection,
    doc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    query,
    where,
    deleteField,
    serverTimestamp,
} from 'firebase/firestore';

export const useUserTripsStore = defineStore('userTripsStore', () => {
    const db = firebaseUtils.getFirestoreDB();
    const userStore = useUserStore();
    const { saveTripEdit } = usePendingEditsStore();
    const { user } = storeToRefs(userStore);
    const tripCollectionRef = collection(db, 'trip');
    // replaced as a whole and never changed in place
    const trips = shallowRef<Trip[]>([]);
    const tripMap = shallowRef<Record<string, Trip>>({});
    const isFirstFetching = ref(true);
    // what is shown may still be the data kept on the device
    const isSyncing = ref(true);
    const unsubscribe = ref<null | (() => void)>(null);
    const isInitialized = ref(false);

    const getTripById = computed(() => (id: string) => tripMap.value[id]);

    const initialize = () => {
        if (isInitialized.value || !user.value) {
            console.error('initialize useUserTripsStore fail');
            return;
        }
        unsubscribe.value = onSnapshot(
            query(
                tripCollectionRef,
                where(`role.${user.value.uid}`, '==', constants.ROLES.OWNER),
            ),
            // to know when the data of the device is up to date
            { includeMetadataChanges: true },
            (querySnapshot) => {
                const { fromCache } = querySnapshot.metadata;
                if (!fromCache) isSyncing.value = false;
                // the server may have more than the device
                if (querySnapshot.empty && fromCache && navigator.onLine) {
                    if (isFirstFetching.value) return;
                }
                const newTrips = querySnapshot.docs.map(
                    (doc) =>
                        ({
                            ...constants.EMPTY_TRIP_DATA,
                            // offline, new trips have no time yet
                            ...doc.data({ serverTimestamps: 'estimate' }),
                            id: doc.id,
                        }) as Trip,
                );
                const newTripMap = reuseUnchanged(
                    tripMap.value,
                    _keyBy(newTrips, 'id'),
                );
                if (newTripMap !== tripMap.value) {
                    tripMap.value = newTripMap;
                    trips.value = Object.values(newTripMap);
                }
                if (isFirstFetching.value) {
                    isFirstFetching.value = false;
                }
            },
        );
        isInitialized.value = true;
    };

    const destroy = () => {
        if (unsubscribe.value) {
            unsubscribe.value();
        }

        // reset all ref values
        trips.value = [];
        tripMap.value = {};
        isSyncing.value = true;
        isInitialized.value = false;
        isFirstFetching.value = true;
        unsubscribe.value = null;
    };

    const createTrip = async (trip: EditingTrip) => {
        if (!user.value) {
            return;
        }
        try {
            const { id } = doc(tripCollectionRef);
            const { role: _role, ...data } = {
                ...constants.EMPTY_TRIP_DATA,
                ...trip,
            };
            await saveTripEdit({
                tripId: id,
                tripTitle: data.title,
                data,
                isNew: true,
            });
            return id;
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const updateTrip = async ({
        id,
        tripData,
    }: {
        id: string;
        tripData: EditingTrip;
    }) => {
        if (!user.value) {
            console.error('updateTrip fail');
            return;
        }
        try {
            // don't mutate the caller's object
            const { id: _id, ...data } = tripData;
            const trip = getTripById.value(id);
            if (!Object.keys(data).length) return;
            // these only make sense together with the server
            if (!('isPublished' in data || 'bannerImage' in data)) {
                await saveTripEdit({
                    tripId: id,
                    tripTitle: data.title ?? trip?.title ?? '',
                    data,
                });
                return;
            }
            // it would wait for the connection instead of failing
            if (!navigator.onLine) throw new Error('Offline');
            await updateDoc(doc(tripCollectionRef, id), {
                ...data,
                ...(!trip?.isPublished && data.isPublished
                    ? { published: serverTimestamp() }
                    : {}),
                updated: serverTimestamp(),
            });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const deleteTrip = async (id: string) => {
        if (!user.value) {
            console.error('deleteTrip fail');
            return;
        }
        try {
            await deleteDoc(doc(tripCollectionRef, id));
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const setGearsToTrip = async (
        tripId: string,
        tripGears: TripGear[],
        type: TripGearType,
    ) => {
        const newGearsData = _keyBy(tripGears, (gear) => `${type}.${gear.id}`);
        try {
            await updateTrip({ id: tripId, tripData: newGearsData });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const removeGearsFromTrip = async (
        tripId: string,
        gearIds: string[],
        type: TripGearType,
    ) => {
        const removeGearsData = gearIds.reduce(
            (acc, gearId) => {
                acc[`${type}.${gearId}`] = deleteField();
                return acc;
            },
            {} as Record<string, any>,
        );
        await updateTrip({
            id: tripId,
            tripData: removeGearsData,
        });
    };

    // Move gears between base (`gears`) and `wornGears` in a single write, so
    // the trip never sits in a state where a gear is in both lists or in
    // neither. If the target list already has the gear, quantities are merged.
    const moveGearsInTrip = async (
        tripId: string,
        gearIds: string[],
        from: TripGearType,
        to: TripGearType,
    ) => {
        const trip = getTripById.value(tripId);
        if (!trip || from === to) {
            return;
        }
        const moveGearsData = gearIds.reduce(
            (acc, gearId) => {
                const sourceGear = trip[from]?.[gearId];
                if (!sourceGear) {
                    return acc;
                }
                const targetQuantity = trip[to]?.[gearId]?.quantity || 0;
                acc[`${to}.${gearId}`] = {
                    id: gearId,
                    quantity: targetQuantity + sourceGear.quantity,
                };
                acc[`${from}.${gearId}`] = deleteField();
                return acc;
            },
            {} as Record<string, any>,
        );
        if (!Object.keys(moveGearsData).length) {
            return;
        }
        await updateTrip({ id: tripId, tripData: moveGearsData });
    };

    const addConsumableToTrip = async ({
        tripId,
        consumable,
    }: {
        tripId: string;
        consumable: Consumable;
    }) => {
        try {
            const trip = getTripById.value(tripId);
            if (!trip) {
                throw 'fail to add consumable to trip, trip not found';
            }
            await updateTrip({
                id: tripId,
                tripData: {
                    [`consumables.${consumable.id}`]: consumable,
                },
            });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const updateConsumableInTrip = async ({
        tripId,
        consumableId,
        consumable,
    }: {
        tripId: string;
        consumableId: string;
        consumable: Consumable;
    }) => {
        try {
            const trip = getTripById.value(tripId);
            if (!trip) {
                throw 'fail to update consumable in trip, trip not found';
            }
            if (!trip.consumables[consumableId]) {
                throw 'fail to update consumable in trip, consumable not found';
            }
            await updateTrip({
                id: tripId,
                tripData: {
                    [`consumables.${consumable.id}`]: consumable,
                },
            });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const deleteConsumableFromTrip = async ({
        tripId,
        consumableId,
    }: {
        tripId: string;
        consumableId: string;
    }) => {
        try {
            const trip = getTripById.value(tripId);
            if (!trip) {
                throw 'fail to remove consumable from trip, trip not found';
            }
            if (!trip.consumables[consumableId]) {
                throw 'fail to remove consumable from trip, consumable not found';
            }
            await updateTrip({
                id: tripId,
                tripData: {
                    [`consumables.${consumableId}`]: deleteField(),
                },
            });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const savePacking = (tripId: string, data: Record<string, unknown>) =>
        saveTripEdit({
            tripId,
            tripTitle: getTripById.value(tripId)?.title ?? '',
            data,
        });

    // Updates private packing checklist state via dot-notation without bumping
    // `trip.updated`, so checking off items never alters trip sorting or
    // triggers public tripShare republishing.
    const updateTripPacking = async (
        tripId: string,
        changes: Array<{
            section: TripPackingSection;
            itemId: string;
            packed: boolean;
        }>,
    ) => {
        if (!user.value || !changes.length) {
            return;
        }
        const payload: Record<string, any> = {};
        for (const { section, itemId, packed } of changes) {
            payload[`packing.${section}.${itemId}`] = packed
                ? true
                : deleteField();
        }
        try {
            await savePacking(tripId, payload);
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const resetTripPacking = async (tripId: string) => {
        if (!user.value) {
            return;
        }
        try {
            await savePacking(tripId, { packing: deleteField() });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    return {
        trips,
        tripMap,
        isFetchingTrips: isFirstFetching,
        isSyncingTrips: isSyncing,
        getTripById,
        initialize,
        destroy,
        createTrip,
        updateTrip,
        deleteTrip,
        setGearsToTrip,
        removeGearsFromTrip,
        moveGearsInTrip,
        addConsumableToTrip,
        updateConsumableInTrip,
        deleteConsumableFromTrip,
        updateTripPacking,
        resetTripPacking,
    };
});
