import {
    doc,
    runTransaction,
    serverTimestamp,
    type Firestore,
} from 'firebase/firestore';
import {
    GEAR_CATEGORY_MAX_MOVED_GEARS,
    resolveGearCategories,
} from './constants/gear-categories.ts';
import {
    GearCategoryError,
    applyGearCategoryChange,
    type GearCategoryChange,
} from './gear-category-changes.ts';

export type SavedGearCategoryChange = {
    /** The list before and after the change */
    latest: GearCategoryConfig[];
    list: GearCategoryConfig[];
    /** Gears moved to another category, to take it back with `restore` */
    movedGearIds: string[];
};

/**
 * Saves a change of the categories together with the gears it moves: all of it,
 * or nothing. Throws a `GearCategoryError` if the user has to decide first.
 *
 * `updated` of the gears and of the categories is the same commit time, which
 * tells the functions to publish the shared trips only once.
 */
export const saveGearCategoryChange = ({
    db,
    userId,
    change,
    getLabel,
    restoredGears,
}: {
    db: Firestore;
    userId: string;
    change: GearCategoryChange;
    getLabel: (category: { id: string; name?: string }) => string;
    /** For `restore`: the gears moved by deleting it, if they are still there */
    restoredGears?: { ids: string[]; movedTo: string };
}): Promise<SavedGearCategoryChange> => {
    const userMetaRef = doc(db, 'userMeta', userId);
    const userGearsRef = doc(db, 'userGears', userId);
    const isMovingGears = change.type === 'delete' || change.type === 'restore';

    return runTransaction(db, async (transaction) => {
        const [userMetaSnap, userGearsSnap] = await Promise.all([
            transaction.get(userMetaRef),
            isMovingGears ? transaction.get(userGearsRef) : undefined,
        ]);
        const latest = resolveGearCategories(
            (userMetaSnap.data() as UserMeta | undefined)?.gearCategories?.list,
        );
        const list = applyGearCategoryChange(latest, change, getLabel);

        // archived gears and the ones for a single trip are moved as well
        const gears = Object.entries(
            (userGearsSnap?.data()?.gears ?? {}) as UserGears,
        );
        let movedGears: UserGears[string][] = [];
        let category: string | undefined;
        if (change.type === 'delete') {
            category = change.moveTo;
            movedGears = gears
                .filter(([, gear]) => gear.category === change.id)
                .map(([id, gear]) => ({ ...gear, id }));
            if (movedGears.length > GEAR_CATEGORY_MAX_MOVED_GEARS) {
                throw new GearCategoryError('too-many-gears', {
                    total: movedGears.length,
                    archived: movedGears.filter((gear) => gear.isArchived)
                        .length,
                });
            }
        } else if (change.type === 'restore' && restoredGears) {
            category = change.category.id;
            const ids = new Set(restoredGears.ids);
            movedGears = gears
                .filter(
                    ([id, gear]) =>
                        ids.has(id) &&
                        (gear.category ?? 'others') === restoredGears.movedTo,
                )
                .map(([id, gear]) => ({ ...gear, id }));
        }

        // `userGears` may still list a gear which is gone. The rules deny reading
        // it, and updating it would fail everything.
        const gearRefs = await Promise.all(
            movedGears.map(async ({ id }) => {
                const gearRef = doc(db, 'gear', id);
                try {
                    const gearSnap = await transaction.get(gearRef);
                    return gearSnap.exists() ? gearRef : null;
                } catch (error) {
                    if (
                        (error as { code?: string })?.code !==
                        'permission-denied'
                    ) {
                        throw error;
                    }
                    return null;
                }
            }),
        );

        const updated = serverTimestamp();
        gearRefs.forEach((gearRef) => {
            if (gearRef) transaction.update(gearRef, { category, updated });
        });
        if (movedGears.length) {
            transaction.update(
                userGearsRef,
                Object.fromEntries(
                    movedGears.flatMap(({ id }) => [
                        [`gears.${id}.category`, category],
                        [`gears.${id}.updated`, updated],
                    ]),
                ),
            );
        }
        transaction.set(
            userMetaRef,
            { gearCategories: { list, updated }, lastUpdated: updated },
            // replaces `gearCategories.list`, as it is not a map
            { merge: true },
        );
        return { latest, list, movedGearIds: movedGears.map(({ id }) => id) };
    });
};
