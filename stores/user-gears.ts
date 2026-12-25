import { isEmpty } from 'lodash-es';
import {
    collection,
    doc,
    onSnapshot,
    serverTimestamp,
    getDocsFromServer,
    query,
    where,
    deleteField,
    runTransaction,
} from 'firebase/firestore';
import type { DocumentData, DocumentSnapshot } from 'firebase/firestore';
import { saveGearImport } from '~/utils/save-gear-import';

export const useUserGearsStore = defineStore('userGearsStore', () => {
    const db = firebaseUtils.getFirestoreDB();
    const userStore = useUserStore();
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
            }
        };
        let hasCheckedRebuild = false;

        // Listen to userGears document changes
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
                        userGears[gearId] = formatDataToGearType(gearId, gear);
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
            },
        );

        isInitialized.value = true;
    };

    const destroy = () => {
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
            // Create a new gear document reference with an auto-generated ID
            const userId = user.value.uid;
            const gearDocRef = doc(gearCollectionRef);
            const gearId = gearDocRef.id;
            const gearData = buildNewGear(userId, editingGear);

            // Add new gear to userGears document
            const userGearsDocRef = doc(db, 'userGears', userId);
            const formattedGear = formatDataToGearType(gearId, gearData);

            await runTransaction(db, async (transaction) => {
                transaction.set(gearDocRef, gearData);
                // merge, so it also works before userGears has been created
                transaction.set(
                    userGearsDocRef,
                    { gears: { [gearId]: formattedGear } },
                    { merge: true },
                );
            });

            return formattedGear;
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
        const userId = user.value.uid;
        try {
            // use transaction to update gear data and userGears document
            await runTransaction(db, async (transaction) => {
                const gearRef = doc(db, 'gear', id);
                const userGearsDocRef = doc(db, 'userGears', userId);

                // Read the documents
                const [gearDocSnap, userGearsDocSnap] = await Promise.all([
                    transaction.get(gearRef),
                    transaction.get(userGearsDocRef),
                ]);
                if (!gearDocSnap.exists() || !userGearsDocSnap.exists()) {
                    throw new Error('Document does not exist');
                }

                const formattedGearData: any = {
                    ...gearData,
                    updated: serverTimestamp(),
                };
                delete formattedGearData.id; // remove id from gearData

                // archive / unarchive  gear
                const hasGearBeenArchived =
                    gearDocSnap.data()?.isArchived || false;
                if (!hasGearBeenArchived && gearData.isArchived === true) {
                    // set archived timestamp if isArchived is set from false to true
                    formattedGearData.archived = serverTimestamp();
                } else if (
                    hasGearBeenArchived &&
                    gearData.isArchived === false
                ) {
                    // clear archive data if isArchived is set from true to false (explicitly)
                    formattedGearData.isArchived = undefined;
                    formattedGearData.archived = undefined;
                    formattedGearData.archiveNote = undefined;
                    formattedGearData.archiveReason = undefined;
                }

                // clear imgUrl if photo is provided
                const hasImgUrl = gearDocSnap.data()?.imgUrl;
                if (gearData.photo && hasImgUrl) {
                    formattedGearData.imgUrl = undefined;
                }

                // update gear data
                const gearDataToUpdate = { ...formattedGearData };
                // replace undefined value with deleteField()
                Object.entries(gearDataToUpdate).forEach(([key, value]) => {
                    if (value === undefined) {
                        gearDataToUpdate[key] = deleteField();
                    }
                });
                transaction.update(gearRef, gearDataToUpdate);

                // update userGears document
                transaction.update(userGearsDocRef, {
                    [`gears.${id}`]: formatDataToGearType(id, {
                        ...gearDocSnap.data(),
                        ...formattedGearData,
                    }),
                });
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
        try {
            // use transaction to delete gear data and userGears document
            await runTransaction(db, async (transaction) => {
                const gearRef = doc(db, 'gear', id);
                const userGearsDocRef = doc(db, 'userGears', userId);

                // Read the documents
                const [gearDocSnap, userGearsDocSnap] = await Promise.all([
                    // rules deny reading a missing gear doc, so permission-denied
                    // means its existence cannot be confirmed
                    transaction.get(gearRef).catch((error) => {
                        if (error?.code !== 'permission-denied') {
                            throw error;
                        }
                        console.warn(
                            `deleteGear: cannot read gear ${id}, only removing it from userGears`,
                        );
                        return null;
                    }),
                    transaction.get(userGearsDocRef),
                ]);
                if (!userGearsDocSnap.exists()) {
                    throw new Error('Document does not exist');
                }

                // delete gear data
                // if it is gone, still remove the stale userGears entry
                if (gearDocSnap?.exists()) {
                    transaction.delete(gearRef);
                }
                // delete userGears document
                transaction.update(userGearsDocRef, {
                    [`gears.${id}`]: deleteField(),
                });
            });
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
