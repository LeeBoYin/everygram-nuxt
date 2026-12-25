import { isEmpty } from 'lodash-es';
import {
    collection,
    doc,
    onSnapshot,
    serverTimestamp,
    getDocsFromServer,
    query,
    where,
    runTransaction,
} from 'firebase/firestore';
import type { DocumentData, DocumentSnapshot } from 'firebase/firestore';
import { deleteGearDocs, saveGearImport } from '~/utils/save-gear-import';

const RETRY_DELAY_MS = 2000;
const MAX_RETRY_DELAY_MS = 30_000;

export const useUserGearsStore = defineStore('userGearsStore', () => {
    const db = firebaseUtils.getFirestoreDB();
    const userStore = useUserStore();
    const { saveGearEdit, forgetEdits } = usePendingEditsStore();
    const { user } = storeToRefs(userStore);
    const gearCollectionRef = collection(db, 'gear');
    // All of the user's gears. Replaced as a whole and never changed in place.
    const gearMap = shallowRef<UserGears>({});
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
        const userGearsDocRef = doc(db, 'userGears', userId);

        // Create the initial userGears document if needed
        // check if userGears document is missing, or if gears field is empty (in case of data lost)
        const needsRebuild = (snap: DocumentSnapshot) =>
            !snap.exists() || isEmpty(snap.data().gears);

        // without the document, the page would keep loading forever
        let retryDelay = RETRY_DELAY_MS;
        const retryLater = (action: () => void) => {
            if (!isInitialized.value || user.value?.uid !== userId) return;
            clearTimeout(retryTimer);
            retryTimer = setTimeout(action, retryDelay);
            retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
        };

        const rebuild = async () => {
            try {
                // get all user's gears
                // (queries are not supported inside client SDK transactions)
                // from the server: the device may only have some of them
                const gearDocs = await getDocsFromServer(
                    query(
                        gearCollectionRef,
                        where(`role.${userId}`, '==', constants.ROLES.OWNER),
                    ),
                );
                const userGears: UserGears = {};
                gearDocs.forEach((gearDoc) => {
                    const gearData = gearDoc.data();
                    const gearId = gearDoc.id;
                    userGears[gearId] = formatDataToGearType(gearId, gearData);
                });

                await runTransaction(db, async (transaction) => {
                    // check again, the document may have been written meanwhile
                    if (needsRebuild(await transaction.get(userGearsDocRef))) {
                        transaction.set(userGearsDocRef, {
                            gears: userGears,
                            created: serverTimestamp(),
                        });
                    }
                });
            } catch (err) {
                console.error('Error initializing userGears:', err);
                retryLater(rebuild);
            }
        };
        let hasCheckedRebuild = false;

        // Listen to userGears document changes
        const listen = () => {
            unsubscribe.value = onSnapshot(
                userGearsDocRef,
                // to know when the data of the device is up to date
                { includeMetadataChanges: true },
                (doc) => {
                    const { fromCache } = doc.metadata;
                    if (!fromCache) isSyncing.value = false;
                    if (needsRebuild(doc)) {
                        // the server may have more than the device
                        if (fromCache && navigator.onLine) return;
                        if (!fromCache && !hasCheckedRebuild) {
                            hasCheckedRebuild = true;
                            rebuild();
                        }
                    }
                    const docData = doc.data();
                    if (!docData || !docData.gears) {
                        // the document is created by `rebuild`
                        return;
                    }

                    const userGears: UserGears = {};
                    // fill in missing gear fields
                    Object.entries(docData.gears as UserGears).forEach(
                        ([gearId, gear]) => {
                            userGears[gearId] = formatDataToGearType(
                                gearId,
                                gear,
                            );
                        },
                    );

                    gearMap.value = reuseUnchanged(gearMap.value, userGears);

                    if (isFirstFetching.value) {
                        isFirstFetching.value = false;
                    }
                },
                (error) => {
                    console.error(
                        'Error in onSnapshot listener for userGears:',
                        error,
                    );
                    // it gets nothing any more after an error
                    hasCheckedRebuild = false;
                    retryLater(listen);
                },
            );
        };
        listen();

        isInitialized.value = true;
    };

    const destroy = () => {
        clearTimeout(retryTimer);
        if (unsubscribe.value) {
            unsubscribe.value();
            unsubscribe.value = null;
        }

        // reset all ref values
        gearMap.value = {};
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
            const { id: gearId } = doc(gearCollectionRef);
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

    /** Creates and updates up to `LIMIT.importLimit` gears: all or none */
    const importGears = async ({
        creates = [],
        updates = [],
    }: {
        creates?: EditingGear[];
        updates?: { id: string; gearData: EditingGear }[];
    }) => {
        if (!user.value) {
            return;
        }
        const userId = user.value.uid;
        try {
            await saveGearImport({
                db,
                userId,
                creates: creates.map((gear) => buildNewGear(userId, gear)),
                updates,
            });
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const createGears = (gears: EditingGear[]) =>
        importGears({ creates: gears });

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
            await deleteGearDocs(db, userId, id);
            forgetEdits({ type: 'gear', docId: id });
        } catch (error) {
            console.error(error);
            throw error;
        }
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
        createGears,
        importGears,
        updateGear,
        deleteGear,
    };
});
