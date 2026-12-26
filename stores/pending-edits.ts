import {
    doc,
    getDocFromCache,
    getDocFromServer,
    serverTimestamp,
    setDoc,
    updateDoc,
    waitForPendingWrites,
} from '~/utils/firestore/lazy';
import { groupBy as _groupBy } from 'lodash-es';
import { saveGearImport, toUpdatedFields } from '~/utils/save-gear-import';

// with a slow connection, an edit is treated like one made offline
const SAVE_TIMEOUT_MS = 3000;

/** What was typed: the user can copy it */
const TEXT_FIELDS = ['title', 'name', 'description', 'privateNote'];

type EditTarget = Pick<PendingEdit, 'type' | 'docId'>;
const getEditKey = ({ type, docId }: EditTarget) => `${type}/${docId}`;
const isOf = (target: EditTarget) => (edit: PendingEdit) =>
    getEditKey(edit) === getEditKey(target);

/**
 * Saves edits of trips and gears, also without a connection: Firestore shows
 * them at once and sends them later. Keeps track of those the server has not
 * confirmed, see `utils/pending-edits.ts`.
 */
export const usePendingEditsStore = defineStore('pendingEditsStore', () => {
    const { getFirestoreDB } = firebaseUtils;
    const { user } = storeToRefs(useUserStore());
    const appVersion = useRuntimeConfig().public.APP_VERSION as string;

    const edits = shallowRef<PendingEdit[]>([]);
    /** Being saved by this tab, which will hear from the server */
    const savingIds = new Set<string>();
    /** Those the user still sees as being saved, by the form itself */
    const shownElsewhereIds = ref<string[]>([]);

    const refresh = () => {
        edits.value = user.value ? readPendingEdits(user.value.uid) : [];
    };
    const waitingEdits = computed(() =>
        edits.value.filter(
            ({ id, failure }) =>
                !failure && !shownElsewhereIds.value.includes(id),
        ),
    );
    const failedEdits = computed(() =>
        edits.value.filter(({ failure }) => failure),
    );
    /** The trips and gears with failed edits */
    const failedItems = computed(() =>
        Object.values(_groupBy(failedEdits.value, getEditKey)).map((group) => ({
            type: group[0]!.type,
            docId: group[0]!.docId,
            title: group.at(-1)!.title,
            isMissing:
                group.some(({ failure }) => failure === 'missing') &&
                !group.some(({ isNew }) => isNew),
            fields: getPendingFields(group),
            texts: TEXT_FIELDS.flatMap((name) => {
                const value = group
                    .flatMap(({ changes }) => changes)
                    .findLast(({ path }) => path === name)?.value;
                return typeof value === 'string' && value ? [value] : [];
            }),
        })),
    );

    const getRef = ({ type, docId }: EditTarget) =>
        doc(getFirestoreDB(), type, docId);

    /** `undefined` if it can't be known now, `null` if it doesn't exist */
    const readFromServer = async (target: EditTarget) => {
        try {
            const snapshot = await getDocFromServer(getRef(target));
            return snapshot.exists() ? snapshot.data() : null;
        } catch (error) {
            // the rules deny reading a missing doc
            const { code } = error as { code?: string };
            return code === 'permission-denied' ? null : undefined;
        }
    };

    /** Compares edits which are not on their way any more with the server */
    const checkEdits = async (target: EditTarget, ids: string[]) => {
        const data = await readFromServer(target);
        if (data === undefined || !user.value) return;
        const ofTarget = readPendingEdits(user.value.uid).filter(isOf(target));
        const missing = data
            ? getMissingEdits(
                  ofTarget.filter(({ failure }) => !failure),
                  data,
              )
            : ofTarget;
        for (const edit of ofTarget) {
            if (!ids.includes(edit.id)) continue;
            if (edit.failure || missing.includes(edit)) {
                writePendingEdit({
                    ...edit,
                    failure: data ? 'refused' : 'missing',
                });
            } else {
                removePendingEdit(edit);
            }
        }
        refresh();
    };

    let isChecking = false;
    /** For the edits of an earlier visit: nobody waits for their answer */
    const checkEarlierEdits = async () => {
        refresh();
        const earlier = edits.value.filter(
            ({ id, failure }) => !failure && !savingIds.has(id),
        );
        if (!earlier.length || isChecking) return;
        isChecking = true;
        try {
            // takes until there is a connection
            await waitForPendingWrites(getFirestoreDB());
            for (const group of Object.values(_groupBy(earlier, getEditKey))) {
                await checkEdits(
                    group[0]!,
                    group.map(({ id }) => id),
                );
            }
        } catch (error) {
            console.warn('Failed to check earlier edits', error); // signed out
        } finally {
            isChecking = false;
        }
    };

    const waitUntilTooSlow = () =>
        new Promise<void>((resolve) => {
            if (!navigator.onLine) return resolve();
            const done = () => {
                clearTimeout(timer);
                window.removeEventListener('offline', done);
                resolve();
            };
            const timer = setTimeout(done, SAVE_TIMEOUT_MS);
            window.addEventListener('offline', done);
        });
    /** Until the stores have an edit that was just written to the device */
    const waitForLocalWrite = async (target: EditTarget) => {
        await getDocFromCache(getRef(target)).catch(() => {});
        await new Promise((resolve) => setTimeout(resolve));
    };

    /**
     * Finishes when the server has the edit, or when it is clear that this
     * takes longer. Throws if the server refuses it before that; later, it
     * becomes one of the `failedEdits`.
     */
    const saveEdit = async ({
        type,
        docId,
        title,
        data,
        isNew,
        write,
    }: EditTarget & {
        title: string;
        /** Dot notation */
        data: Record<string, unknown>;
        isNew?: boolean;
        write: (userId: string) => Promise<unknown>;
    }) => {
        if (!user.value) return;
        const userId = user.value.uid;
        const edit: PendingEdit = {
            id: createPendingEditId(),
            userId,
            type,
            docId,
            title,
            ...(isNew && { isNew }),
            changes: toPendingChanges(data),
            appVersion,
        };
        savingIds.add(edit.id);
        shownElsewhereIds.value = [...shownElsewhereIds.value, edit.id];
        writePendingEdit(edit);
        refresh();

        let isLate = false;
        const save = async () => {
            try {
                await write(userId);
                removePendingEdit(edit);
            } catch (error) {
                // the stores still have it for a moment
                await waitForLocalWrite(edit);
                if (!isLate) {
                    removePendingEdit(edit);
                    throw error;
                }
                console.error('An edit was refused', error);
                writePendingEdit({ ...edit, failure: 'refused' });
                checkEdits(edit, [edit.id]); // does it still exist?
            } finally {
                savingIds.delete(edit.id);
                refresh();
            }
        };
        try {
            await Promise.race([
                save(),
                waitUntilTooSlow().then(() => waitForLocalWrite(edit)),
            ]);
        } finally {
            isLate = true;
            shownElsewhereIds.value = shownElsewhereIds.value.filter(
                (id) => id !== edit.id,
            );
        }
    };

    const saveTripEdit = ({
        tripId,
        tripTitle,
        data,
        isNew,
        write,
    }: {
        tripId: string;
        tripTitle: string;
        /** Dot notation, without the times set by the server */
        data: Record<string, unknown>;
        isNew?: boolean;
        /** If more than the trip is written */
        write?: () => Promise<unknown>;
    }) => {
        const target = { type: 'trip', docId: tripId } as const;
        const writeTrip = (userId: string) => {
            if (isNew) {
                return setDoc(getRef(target), {
                    ...data,
                    role: { [userId]: constants.ROLES.OWNER },
                    created: serverTimestamp(),
                });
            }
            // packing is private: it doesn't count as an update of the trip
            const isPacking = Object.keys(data).every((path) =>
                /^packing(\.|$)/.test(path),
            );
            return updateDoc(getRef(target), {
                ...data,
                ...(!isPacking && { updated: serverTimestamp() }),
            });
        };
        return saveEdit({
            ...target,
            title: tripTitle,
            data,
            isNew,
            write: write ?? writeTrip,
        });
    };

    const saveGearEdit = ({
        gearId,
        gearName,
        gearData,
        isNew,
    }: {
        gearId: string;
        gearName: string;
        /** An `undefined` field is removed */
        gearData: EditingGear;
        isNew?: boolean;
    }) => {
        // the server would refuse it, maybe long after it was made
        assertValidGear(gearData);
        return saveEdit({
            type: 'gear',
            docId: gearId,
            title: gearName,
            data: isNew ? gearData : toUpdatedFields(gearData),
            isNew,
            write: (userId) =>
                saveGearImport({
                    db: getFirestoreDB(),
                    userId,
                    creates: isNew
                        ? [
                              {
                                  ...gearData,
                                  id: gearId,
                                  role: { [userId]: constants.ROLES.OWNER },
                                  created: serverTimestamp(),
                              },
                          ]
                        : [],
                    updates: isNew ? [] : [{ id: gearId, gearData }],
                }),
        });
    };

    const discardFailed = (target: EditTarget) => {
        failedEdits.value.filter(isOf(target)).forEach(removePendingEdit);
        refresh();
    };
    /** After it was deleted by the user: nothing is left to sync */
    const forgetEdits = (target: EditTarget) => {
        edits.value.filter(isOf(target)).forEach(removePendingEdit);
        refresh();
    };
    const retryFailed = async (target: EditTarget) => {
        for (const edit of failedEdits.value.filter(isOf(target))) {
            const { docId, title, changes, isNew } = edit;
            if (edit.type === 'trip') {
                await saveTripEdit({
                    tripId: docId,
                    tripTitle: title,
                    data: fromPendingChanges(changes),
                    isNew,
                });
            } else {
                await saveGearEdit({
                    gearId: docId,
                    gearName: title,
                    gearData: Object.fromEntries(
                        changes.map(({ path, value }) => [path, value]),
                    ),
                    isNew,
                });
            }
            // kept until then: it stays in the list if it fails again
            removePendingEdit(edit);
        }
        refresh();
    };

    let removeListeners: (() => void) | undefined;
    const initialize = () => {
        if (removeListeners) return;
        const onStorage = ({ key }: StorageEvent) => {
            if (isPendingEditKey(key)) refresh();
        };
        window.addEventListener('storage', onStorage);
        window.addEventListener('online', checkEarlierEdits);
        removeListeners = () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('online', checkEarlierEdits);
        };
        checkEarlierEdits();
    };
    const destroy = () => {
        removeListeners?.();
        removeListeners = undefined;
        refresh();
    };

    return {
        waitingEdits,
        failedEdits,
        failedItems,
        saveTripEdit,
        saveGearEdit,
        forgetEdits,
        retryFailed,
        discardFailed,
        initialize,
        destroy,
    };
});
