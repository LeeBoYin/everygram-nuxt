import {
    doc,
    getDocFromCache,
    getDocFromServer,
    serverTimestamp,
    setDoc,
    updateDoc,
    waitForPendingWrites,
} from 'firebase/firestore';
import { groupBy as _groupBy } from 'lodash-es';

// with a slow connection, an edit is treated like one made offline
const SAVE_TIMEOUT_MS = 3000;

/**
 * Saves edits of trips, also without a connection: Firestore shows them at once
 * and sends them later. Keeps track of those the server has not confirmed, see
 * `utils/pending-edits.ts`.
 */
export const usePendingEditsStore = defineStore('pendingEditsStore', () => {
    const db = firebaseUtils.getFirestoreDB();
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
    const failedTrips = computed(() =>
        Object.values(_groupBy(failedEdits.value, 'tripId')).map((group) => ({
            tripId: group[0]!.tripId,
            title: group.at(-1)!.tripTitle,
            isMissing:
                group.some(({ failure }) => failure === 'missing') &&
                !group.some(({ isNew }) => isNew),
            fields: getPendingFields(group),
            /** What was typed, to copy it */
            texts: ['title', 'description'].flatMap((name) => {
                const value = group
                    .flatMap(({ changes }) => changes)
                    .findLast(({ path }) => path === name)?.value;
                return typeof value === 'string' && value ? [value] : [];
            }),
        })),
    );

    const getTripRef = (tripId: string) => doc(db, 'trip', tripId);

    /** `undefined` if it can't be known now, `null` if there is no such trip */
    const readTripFromServer = async (tripId: string) => {
        try {
            const snapshot = await getDocFromServer(getTripRef(tripId));
            return snapshot.exists() ? snapshot.data() : null;
        } catch (error) {
            // the rules deny reading a missing doc
            const { code } = error as { code?: string };
            return code === 'permission-denied' ? null : undefined;
        }
    };

    /** Compares edits which are not on their way any more with the server */
    const checkTrip = async (tripId: string, ids: string[]) => {
        const trip = await readTripFromServer(tripId);
        if (trip === undefined || !user.value) return;
        const ofTrip = readPendingEdits(user.value.uid).filter(
            (edit) => edit.tripId === tripId,
        );
        const missing = trip
            ? getMissingEdits(
                  ofTrip.filter(({ failure }) => !failure),
                  trip,
              )
            : ofTrip;
        for (const edit of ofTrip) {
            if (!ids.includes(edit.id)) continue;
            if (edit.failure || missing.includes(edit)) {
                writePendingEdit({
                    ...edit,
                    failure: trip ? 'refused' : 'missing',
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
            await waitForPendingWrites(db);
            for (const group of Object.values(_groupBy(earlier, 'tripId'))) {
                await checkTrip(
                    group[0]!.tripId,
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
    const waitForLocalWrite = async (tripId: string) => {
        await getDocFromCache(getTripRef(tripId)).catch(() => {});
        await new Promise((resolve) => setTimeout(resolve));
    };

    /**
     * Finishes when the server has the edit, or when it is clear that this
     * takes longer. Throws if the server refuses it before that; later, it
     * becomes one of the `failedEdits`.
     */
    const saveTripEdit = async ({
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
        if (!user.value) return;
        const userId = user.value.uid;
        const edit: PendingEdit = {
            id: createPendingEditId(),
            userId,
            tripId,
            tripTitle,
            ...(isNew && { isNew }),
            changes: toPendingChanges(data),
            appVersion,
        };
        savingIds.add(edit.id);
        shownElsewhereIds.value = [...shownElsewhereIds.value, edit.id];
        writePendingEdit(edit);
        refresh();

        const writeTrip = () => {
            if (isNew) {
                return setDoc(getTripRef(tripId), {
                    ...data,
                    role: { [userId]: constants.ROLES.OWNER },
                    created: serverTimestamp(),
                });
            }
            // packing is private: it doesn't count as an update of the trip
            const isPacking = Object.keys(data).every((path) =>
                /^packing(\.|$)/.test(path),
            );
            return updateDoc(getTripRef(tripId), {
                ...data,
                ...(!isPacking && { updated: serverTimestamp() }),
            });
        };

        let isLate = false;
        const save = async () => {
            try {
                await (write ?? writeTrip)();
                removePendingEdit(edit);
            } catch (error) {
                if (!isLate) {
                    removePendingEdit(edit);
                    throw error;
                }
                console.error('An edit was refused', error);
                writePendingEdit({ ...edit, failure: 'refused' });
                checkTrip(tripId, [edit.id]); // is the trip still there?
            } finally {
                savingIds.delete(edit.id);
                refresh();
            }
        };
        try {
            await Promise.race([
                save(),
                waitUntilTooSlow().then(() => waitForLocalWrite(tripId)),
            ]);
        } finally {
            isLate = true;
            shownElsewhereIds.value = shownElsewhereIds.value.filter(
                (id) => id !== edit.id,
            );
        }
    };

    const discardFailed = (tripId: string) => {
        failedEdits.value
            .filter((edit) => edit.tripId === tripId)
            .forEach(removePendingEdit);
        refresh();
    };
    const retryFailed = async (tripId: string) => {
        const failed = failedEdits.value.filter(
            (edit) => edit.tripId === tripId,
        );
        for (const edit of failed) {
            await saveTripEdit({
                tripId,
                tripTitle: edit.tripTitle,
                data: fromPendingChanges(edit.changes),
                isNew: edit.isNew,
            });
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
        failedTrips,
        saveTripEdit,
        retryFailed,
        discardFailed,
        initialize,
        destroy,
    };
});
