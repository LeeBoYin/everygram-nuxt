import type {
    DocumentReference,
    DocumentSnapshot,
    Firestore,
    Transaction,
} from 'firebase/firestore';
import { doc, runTransaction, serverTimestamp } from './firestore/lazy.ts';
import { resolveConsumableCategories } from './constants/consumable-categories.ts';
import { resolveGearCategories } from './constants/gear-categories.ts';
import {
    applyCategoryChange,
    getMovedItems,
    type CategoryChange,
    type CategoryConfig,
    type CategoryCount,
    type RestoredItems,
} from './category-changes.ts';

export type SavedCategoryChange = {
    /** The list before and after the change */
    latest: CategoryConfig[];
    list: CategoryConfig[];
    /** Items moved to another category, to take it back with `restore` */
    movedIds: string[];
};

export type CategorySaveOptions = {
    db: Firestore;
    userId: string;
    change: CategoryChange;
    getLabel: (category: { id: string; name?: string }) => string;
    restored?: RestoredItems;
};
type Item = { id: string; category?: string };
/** Only for the changes which move items */
type ItemMoves<T extends Item> = {
    read: (transaction: Transaction) => Promise<T[]>;
    count: (items: T[]) => CategoryCount;
    write: (transaction: Transaction, items: T[], category: string) => void;
};

/**
 * Saves a change of the categories together with the items it moves: all of it,
 * or nothing. Throws a `CategoryError` if the user has to decide first.
 */
const saveChange = <T extends Item>(
    { db, userId, change, getLabel, restored }: CategorySaveOptions,
    {
        field,
        resolve,
        moves,
    }: {
        /** Of `userMeta` */
        field: 'gearCategories' | 'consumableCategories';
        resolve: (list: any) => CategoryConfig[];
        moves?: ItemMoves<T>;
    },
): Promise<SavedCategoryChange> => {
    const userMetaRef = doc(db, 'userMeta', userId);

    return runTransaction(db, async (transaction) => {
        const [userMetaSnap, items] = await Promise.all([
            transaction.get(userMetaRef),
            moves?.read(transaction) ?? [],
        ]);
        const latest = resolve(
            (userMetaSnap.data() as UserMeta | undefined)?.[field]?.list,
        );
        const list = applyCategoryChange(latest, change, getLabel);

        let movedIds: string[] = [];
        if (moves) {
            const { moved, category } = getMovedItems(
                items,
                change,
                restored,
                moves.count,
            );
            moves.write(transaction, moved, category);
            movedIds = moved.map(({ id }) => id);
        }
        const updated = serverTimestamp();
        transaction.set(
            userMetaRef,
            { [field]: { list, updated }, lastUpdated: updated },
            // replaces the list, as it is not a map
            { merge: true },
        );
        return { latest, list, movedIds };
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
 * Changes which move gears are saved by the function `changeGearCategory`, see
 * `stores/user-gear-categories.ts`.
 */
export const saveGearCategoryChange = (
    options: CategorySaveOptions & {
        change: Exclude<CategoryChange, { type: 'delete' | 'restore' }>;
    },
) =>
    saveChange(options, {
        field: 'gearCategories',
        resolve: resolveGearCategories,
    });

/**
 * Consumables are saved in the trips, so all of `tripIds` are read. `updated` of
 * a trip stays the same: that tells the functions to publish the shared trips
 * only once, and not as if the user had edited them.
 */
export const saveConsumableCategoryChange = ({
    tripIds,
    ...options
}: CategorySaveOptions & {
    /** The trips with consumables to move */
    tripIds: string[];
}) =>
    saveChange(options, {
        field: 'consumableCategories',
        resolve: resolveConsumableCategories,
        moves:
            options.change.type === 'delete' ||
            options.change.type === 'restore'
                ? getConsumableMoves(options.db, tripIds)
                : undefined,
    });

const getConsumableMoves = (
    db: Firestore,
    tripIds: string[],
): ItemMoves<Item & { tripRef: DocumentReference; key: string }> => ({
    read: async (transaction) => {
        const trips = await Promise.all(
            tripIds.map((id) => getExisting(transaction, doc(db, 'trip', id))),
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
    count: (consumables) => ({
        total: consumables.length,
        trips: new Set(consumables.map(({ tripRef }) => tripRef.id)).size,
    }),
    write: (transaction, consumables, category) => {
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
                            category,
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
