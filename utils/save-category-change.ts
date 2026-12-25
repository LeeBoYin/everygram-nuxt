import {
    doc,
    runTransaction,
    serverTimestamp,
    type DocumentReference,
    type DocumentSnapshot,
    type FieldValue,
    type Firestore,
    type Transaction,
} from 'firebase/firestore';
import { resolveConsumableCategories } from './constants/consumable-categories.ts';
import {
    CATEGORY_MAX_MOVED_ITEMS,
    resolveGearCategories,
} from './constants/gear-categories.ts';
import {
    CategoryError,
    applyCategoryChange,
    type CategoryChange,
    type CategoryConfig,
    type CategoryCount,
} from './category-changes.ts';

export type SavedCategoryChange = {
    /** The list before and after the change */
    latest: CategoryConfig[];
    list: CategoryConfig[];
    /** Items moved to another category, to take it back with `restore` */
    movedIds: string[];
};

/** For `restore`: the items moved by deleting it, if they are still there */
export type RestoredItems = { ids: string[]; movedTo: string };

type SaveOptions = {
    db: Firestore;
    userId: string;
    change: CategoryChange;
    getLabel: (category: { id: string; name?: string }) => string;
    restored?: RestoredItems;
};
type Item = { id: string; category?: string };
type Move = { category: string; updated: FieldValue };

/**
 * Saves a change of the categories together with the items it moves: all of it,
 * or nothing. Throws a `CategoryError` if the user has to decide first.
 */
const saveChange = <T extends Item>(
    { db, userId, change, getLabel, restored }: SaveOptions,
    {
        field,
        resolve,
        readItems,
        countItems,
        prepareMove,
    }: {
        /** Of `userMeta` */
        field: 'gearCategories' | 'consumableCategories';
        resolve: (list: any) => CategoryConfig[];
        /** Only for a change which moves items */
        readItems: (transaction: Transaction) => Promise<T[]>;
        countItems: (items: T[]) => CategoryCount;
        /** Reads what is left to read, and returns what writes the items */
        prepareMove: (
            transaction: Transaction,
            items: T[],
        ) => Promise<(move: Move) => void>;
    },
): Promise<SavedCategoryChange> => {
    const userMetaRef = doc(db, 'userMeta', userId);
    const isMoving = change.type === 'delete' || change.type === 'restore';

    return runTransaction(db, async (transaction) => {
        const [userMetaSnap, items] = await Promise.all([
            transaction.get(userMetaRef),
            isMoving ? readItems(transaction) : [],
        ]);
        const latest = resolve(
            (userMetaSnap.data() as UserMeta | undefined)?.[field]?.list,
        );
        const list = applyCategoryChange(latest, change, getLabel);

        let moved: T[] = [];
        let category = 'others';
        if (change.type === 'delete') {
            category = change.moveTo;
            moved = items.filter((item) => item.category === change.id);
            if (moved.length > CATEGORY_MAX_MOVED_ITEMS) {
                throw new CategoryError('too-many-items', countItems(moved));
            }
        } else if (change.type === 'restore' && restored) {
            category = change.category.id;
            const ids = new Set(restored.ids);
            moved = items.filter(
                (item) =>
                    ids.has(item.id) &&
                    (item.category ?? 'others') === restored.movedTo,
            );
        }
        const writeMove = await prepareMove(transaction, moved);

        const updated = serverTimestamp();
        if (moved.length) writeMove({ category, updated });
        transaction.set(
            userMetaRef,
            { [field]: { list, updated }, lastUpdated: updated },
            // replaces the list, as it is not a map
            { merge: true },
        );
        return { latest, list, movedIds: moved.map(({ id }) => id) };
    });
};

/** `null` for a doc which is gone: the rules deny reading it. */
const getExisting = async (
    transaction: Transaction,
    ref: DocumentReference,
): Promise<DocumentSnapshot | null> => {
    try {
        const snapshot = await transaction.get(ref);
        return snapshot.exists() ? snapshot : null;
    } catch (error) {
        if ((error as { code?: string })?.code !== 'permission-denied') {
            throw error;
        }
        return null;
    }
};

/**
 * `updated` of the gears and of the categories is the same commit time, which
 * tells the functions to publish the shared trips only once.
 */
export const saveGearCategoryChange = (options: SaveOptions) => {
    const { db, userId } = options;
    const userGearsRef = doc(db, 'userGears', userId);
    return saveChange(options, {
        field: 'gearCategories',
        resolve: resolveGearCategories,
        // archived gears and the ones for a single trip are moved as well
        readItems: async (transaction) =>
            Object.entries(
                ((await transaction.get(userGearsRef)).data()?.gears ??
                    {}) as UserGears,
            ).map(([id, gear]) => ({ ...gear, id })),
        countItems: (gears) => ({
            total: gears.length,
            archived: gears.filter((gear) => gear.isArchived).length,
        }),
        prepareMove: async (transaction, gears) => {
            // `userGears` may still list a gear which is gone, and updating it
            // would fail everything
            const gearSnaps = await Promise.all(
                gears.map(({ id }) =>
                    getExisting(transaction, doc(db, 'gear', id)),
                ),
            );
            return (move) => {
                gearSnaps.forEach((gearSnap) => {
                    if (gearSnap) transaction.update(gearSnap.ref, move);
                });
                transaction.update(
                    userGearsRef,
                    Object.fromEntries(
                        gears.flatMap(({ id }) => [
                            [`gears.${id}.category`, move.category],
                            [`gears.${id}.updated`, move.updated],
                        ]),
                    ),
                );
            };
        },
    });
};

/**
 * Consumables are saved in the trips, so all of `tripIds` are read. `updated` of
 * a trip stays the same: that tells the functions to publish the shared trips
 * only once, and not as if the user had edited them.
 */
export const saveConsumableCategoryChange = ({
    tripIds,
    ...options
}: SaveOptions & {
    /** The trips with consumables to move */
    tripIds: string[];
}) =>
    saveChange(options, {
        field: 'consumableCategories',
        resolve: resolveConsumableCategories,
        readItems: async (transaction) => {
            const trips = await Promise.all(
                tripIds.map((id) =>
                    getExisting(transaction, doc(options.db, 'trip', id)),
                ),
            );
            return trips.flatMap((trip) =>
                Object.entries(
                    (trip?.data()?.consumables ?? {}) as Trip['consumables'],
                ).map(([key, { category }]) => ({
                    id: toMovedConsumableId(trip!.id, key),
                    category,
                    tripRef: trip!.ref,
                    key,
                })),
            );
        },
        countItems: (consumables) => ({
            total: consumables.length,
            trips: new Set(consumables.map(({ tripRef }) => tripRef.id)).size,
        }),
        prepareMove: async (transaction, consumables) => (move) => {
            const refs = new Map(
                consumables.map(({ tripRef }) => [tripRef.id, tripRef]),
            );
            refs.forEach((ref) =>
                transaction.update(
                    ref,
                    Object.fromEntries(
                        consumables
                            .filter(({ tripRef }) => tripRef.id === ref.id)
                            .map(({ key }) => [
                                `consumables.${key}.category`,
                                move.category,
                            ]),
                    ),
                ),
            );
        },
    });

// the id of a consumable is only unique within its trip
export const toMovedConsumableId = (tripId: string, key: string) =>
    `${tripId}/${key}`;
export const getTripIdOfMoved = (id: string) => id.split('/')[0]!;
