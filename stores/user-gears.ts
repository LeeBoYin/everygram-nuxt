import { mapValues as _mapValues, omit as _omit } from 'lodash-es';
import {
    collection,
    doc,
    onSnapshot,
    serverTimestamp,
    query,
    where,
} from '~/utils/firestore/lazy';
import type { DocumentData } from 'firebase/firestore';
import { UNDO_DURATION_MS } from '~/composables/use-status-chip';
import { deleteGearDocs } from '~/utils/save-gear-import';

const RETRY_DELAY_MS = 2000;
const MAX_RETRY_DELAY_MS = 30_000;
const IMPORT_WAIT_MS = 3000;
// offline, new gears have no time from the server yet
const SNAPSHOT_OPTIONS = { serverTimestamps: 'estimate' } as const;

// a bit longer than the undo button is shown
const DELETION_DELAY_MS = UNDO_DURATION_MS + 500;
const MAX_DELETION_MS = 3000;

type Docs = Record<string, DocumentData>;
type GearDeletion = {
    timer: ReturnType<typeof setTimeout>;
    /** Deletes it now. Never rejects. */
    run: () => Promise<void>;
};

export const useUserGearsStore = defineStore('userGearsStore', () => {
    const { getFirestoreDB } = firebaseUtils;
    const userStore = useUserStore();
    const { saveGearEdit, forgetEdits } = usePendingEditsStore();
    const { user } = storeToRefs(userStore);
    const getGearCollectionRef = () => collection(getFirestoreDB(), 'gear');
    const { callFunction } = useCallable();
    // All of the user's gears. Replaced as a whole and never changed in place.
    const savedGears = shallowRef<UserGears>({});
    // to be deleted, unless the user takes it back
    const deletions = shallowRef<ReadonlyMap<string, GearDeletion>>(new Map());
    const gearMap = computed<UserGears>(() =>
        deletions.value.size
            ? _omit(savedGears.value, [...deletions.value.keys()])
            : savedGears.value,
    );
    const gears = computed(() => Object.values(gearMap.value));
    const visibleGears = computed(() =>
        gears.value.filter((gear) => !gear.isForOneTrip && !gear.isArchived),
    );
    const archivedGears = computed(() =>
        gears.value.filter((gear) => gear.isArchived),
    );
    const isFirstFetching = ref(true);
    // what is shown may still be the data kept on the device
    const isSyncing = ref(true);
    const unsubscribe = ref<null | (() => void)>(null);
    const isInitialized = ref(false);
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribeEarlierCopy: (() => void) | undefined;
    const stopEarlierCopy = () => {
        unsubscribeEarlierCopy?.();
        unsubscribeEarlierCopy = undefined;
    };

    const getGearById = computed(() => (id: string) => gearMap.value[id]);

    const buildNewGear = (userId: string, gearData: EditingGear) => {
        const newGear: any = {
            ...constants.EMPTY_GEAR_DATA,
            ...gearData,
            role: {
                [userId]: constants.ROLES.OWNER,
            },
            created: serverTimestamp(),
        };

        // delete id
        delete newGear.id;

        // delete undefined fields from newGear
        Object.entries(newGear).forEach(([key, value]) => {
            if (value === undefined) {
                delete newGear[key];
            }
        });

        return newGear;
    };

    const formatDataToGearType = (
        id: string,
        gearData?: Partial<Gear> | DocumentData,
    ): Gear => {
        const gear: any = {
            ...constants.EMPTY_GEAR_DATA,
            ...gearData,
            id,
        };

        // delete undefined fields from gear
        Object.entries(gear).forEach(([key, value]) => {
            if (value === undefined) {
                delete gear[key];
            }
        });

        return gear as Gear;
    };

    const initialize = () => {
        if (isInitialized.value || !user.value) {
            console.error('initialize useUserGearsStore fail');
            return;
        }

        // Unsubscribe previous listener if exists
        if (unsubscribe.value) {
            unsubscribe.value();
            unsubscribe.value = null;
        }

        const userId = user.value.uid;

        const showGears = (docs: Docs) => {
            // fills in missing fields
            savedGears.value = reuseUnchanged(
                savedGears.value,
                _mapValues(docs, (data, id) => formatDataToGearType(id, data)),
            );
            isFirstFetching.value = false;
        };

        // A device that was used with an earlier version has all gears in
        // `userGears`, but maybe only some of the `gear` docs. Edits of the
        // others only show up in that copy, until the server has answered.
        let docsOnDevice: Docs = {};
        let earlierCopy: Docs | undefined;
        const showDevice = () => {
            if (earlierCopy) showGears(earlierCopy);
            // nothing better to wait for
            else if (!navigator.onLine) showGears(docsOnDevice);
        };
        const listenToEarlierCopy = () => {
            unsubscribeEarlierCopy = onSnapshot(
                doc(getFirestoreDB(), 'userGears', userId),
                { source: 'cache' },
                (snapshot) => {
                    earlierCopy = snapshot.data(SNAPSHOT_OPTIONS)?.gears;
                    showDevice();
                },
                (error) => console.warn('No earlier copy of gears', error),
            );
        };

        // without the gears, the page would keep loading forever
        let retryDelay = RETRY_DELAY_MS;
        const retryLater = (action: () => void) => {
            if (!isInitialized.value || user.value?.uid !== userId) return;
            clearTimeout(retryTimer);
            retryTimer = setTimeout(action, retryDelay);
            retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
        };

        const listen = () => {
            unsubscribe.value = onSnapshot(
                query(
                    getGearCollectionRef(),
                    where(`role.${userId}`, '==', constants.ROLES.OWNER),
                ),
                // to know when the data of the device is up to date
                { includeMetadataChanges: true },
                (snapshot) => {
                    const docs: Docs = Object.fromEntries(
                        snapshot.docs.map((gearDoc) => [
                            gearDoc.id,
                            gearDoc.data(SNAPSHOT_OPTIONS),
                        ]),
                    );
                    if (!snapshot.metadata.fromCache) {
                        isSyncing.value = false;
                        markGearsOnDevice(userId);
                        stopEarlierCopy();
                    } else if (unsubscribeEarlierCopy) {
                        docsOnDevice = docs;
                        showDevice();
                        return;
                    } else if (
                        // the server may have more than the device
                        snapshot.empty &&
                        isFirstFetching.value &&
                        navigator.onLine
                    ) {
                        return;
                    }
                    showGears(docs);
                },
                (error) => {
                    console.error('Error in the listener for gears:', error);
                    // it gets nothing any more after an error
                    retryLater(listen);
                },
            );
        };
        if (!hasGearsOnDevice(userId)) listenToEarlierCopy();
        listen();
        resumeDeletions(userId);
        document.addEventListener('visibilitychange', onVisibilityChange);

        isInitialized.value = true;
    };

    const destroy = () => {
        clearTimeout(retryTimer);
        stopEarlierCopy();
        if (unsubscribe.value) {
            unsubscribe.value();
            unsubscribe.value = null;
        }

        document.removeEventListener('visibilitychange', onVisibilityChange);
        for (const { timer } of deletions.value.values()) clearTimeout(timer);
        deletions.value = new Map();

        // reset all ref values
        savedGears.value = {};
        isFirstFetching.value = true;
        isSyncing.value = true;
        isInitialized.value = false;
    };

    const createGear = async (
        editingGear: EditingGear,
    ): Promise<Gear | null> => {
        if (!user.value) {
            return null;
        }

        try {
            const newGear = buildNewGear(user.value.uid, editingGear);
            const { role: _role, created: _created, ...gearData } = newGear;
            const { id: gearId } = doc(getGearCollectionRef());
            await saveGearEdit({
                gearId,
                gearName: gearData.name,
                gearData,
                isNew: true,
            });
            return formatDataToGearType(gearId, newGear);
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    /** For `importGears`, so that trying again does not add a gear twice */
    const createGearId = () => doc(getGearCollectionRef()).id;

    /** The listener hears of new gears a moment after they were saved */
    const waitForGears = (ids: string[]) =>
        new Promise<void>((resolve) => {
            const done = () => {
                clearTimeout(timer);
                stop();
                resolve();
            };
            const timer = setTimeout(done, IMPORT_WAIT_MS);
            const stop = watch(gearMap, (map) => {
                if (ids.every((id) => map[id])) done();
            });
            if (ids.every((id) => gearMap.value[id])) done();
        });

    /** Creates and updates up to `LIMIT.importLimit` gears: all or none */
    const importGears = async ({
        creates,
        updates,
    }: Record<
        'creates' | 'updates',
        { id: string; gearData: EditingGear }[]
    >) => {
        if (!user.value) {
            return;
        }
        try {
            await callFunction('importGears', {
                creates: creates.map(({ id, gearData }) => ({
                    id,
                    gearData: toImportedGear({
                        ..._omit(constants.EMPTY_GEAR_DATA, 'role'),
                        ...gearData,
                    }),
                })),
                updates: updates.map(({ id, gearData }) => ({
                    id,
                    gearData: toImportedGear(gearData),
                })),
            });
        } catch (error) {
            console.error(error);
            throw error;
        }
        await waitForGears(creates.map(({ id }) => id));
    };

    const updateGear = async ({
        id,
        gearData,
    }: {
        id: string;
        gearData: EditingGear;
    }) => {
        if (!user.value) {
            return;
        }
        const { id: _id, ...fields } = gearData;
        if (!Object.keys(fields).length) return;
        const current = gearMap.value[id];
        // it would leave a gear with only these fields in `userGears`
        if (!current) throw new Error('Document does not exist');
        if (fields.isArchived && current.isArchived && current.archived) {
            // keep the date, it was archived before
            fields.archived ??= current.archived;
        }
        try {
            await saveGearEdit({
                gearId: id,
                gearName: fields.name ?? current.name,
                gearData: fields,
            });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const deleteGear = async (id: string) => {
        if (!user.value) {
            return;
        }
        const userId = user.value.uid;
        // it would wait for the connection instead of failing
        if (!navigator.onLine) throw new Error('Offline');
        try {
            await deleteGearDocs(getFirestoreDB(), userId, id);
            forgetEdits({ type: 'gear', docId: id });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    /** Hides a gear, and runs `onDelete` at `deleteAt` */
    const addDeletion = (
        id: string,
        deleteAt: number,
        onDelete: () => Promise<unknown>,
    ) => {
        let isRunning = false;
        let result: Promise<void> | undefined;
        const remove = () => {
            clearTimeout(timer);
            const rest = new Map(deletions.value);
            rest.delete(id);
            deletions.value = rest;
        };
        const run = () => {
            clearTimeout(timer);
            isRunning = true;
            result ??= onDelete().then(remove, remove);
            return result;
        };
        const timer = setTimeout(run, Math.max(0, deleteAt - Date.now()));
        deletions.value = new Map(deletions.value).set(id, { timer, run });
        return { remove, isRunning: () => isRunning };
    };
    /**
     * Hides a gear right away, and runs `onDelete` a moment later. The server
     * also removes a deleted gear from trips and photos, and its own photo:
     * waiting is the only way to undo all of that. Returns how to undo it,
     * which tells whether it was in time.
     */
    const deleteGearLater = (
        id: string,
        {
            onDelete,
            onError,
        }: {
            onDelete: () => Promise<unknown>;
            /** The gear is back */
            onError: (error: unknown) => void;
        },
    ) => {
        const userId = user.value!.uid;
        const deleteAt = Date.now() + DELETION_DELAY_MS;
        saveGearDeletion(userId, id, deleteAt);
        const { remove, isRunning } = addDeletion(id, deleteAt, () =>
            onDelete()
                .catch(onError)
                .then(() => removeGearDeletion(userId, id)),
        );
        return () => {
            if (isRunning()) return false;
            removeGearDeletion(userId, id);
            remove();
            return true;
        };
    };
    /** Those left when the app was closed. The server cleans up the trips. */
    const resumeDeletions = (userId: string) => {
        for (const { gearId, deleteAt } of readGearDeletions(userId)) {
            addDeletion(gearId, deleteAt, async () => {
                if (!hasGearDeletion(userId, gearId)) return;
                // offline, it is sent later
                await deleteGearDocs(getFirestoreDB(), userId, gearId);
                forgetEdits({ type: 'gear', docId: gearId });
                removeGearDeletion(userId, gearId);
            });
        }
    };
    /** Before leaving: nothing can be undone any more */
    const finishDeletions = () =>
        Promise.race([
            Promise.all([...deletions.value.values()].map(({ run }) => run())),
            new Promise((resolve) => setTimeout(resolve, MAX_DELETION_MS)),
        ]);
    // the app may be closed from here without another event
    const onVisibilityChange = () => {
        if (document.visibilityState === 'hidden') finishDeletions();
    };

    return {
        gears,
        gearMap,
        visibleGears,
        archivedGears,
        isFetchingGears: isFirstFetching,
        isSyncingGears: isSyncing,
        getGearById,
        initialize,
        destroy,
        createGear,
        createGearId,
        importGears,
        updateGear,
        deleteGear,
        deleteGearLater,
        finishDeletions,
    };
});
