import {
    FieldPath,
    FieldValue,
    getFirestore,
    type DocumentSnapshot,
    type Transaction,
} from 'firebase-admin/firestore';
import {
    applyCategoryChange,
    getMovedItems,
    type CategoryChange,
    type CategoryConfig,
    type RestoredItems,
} from '../shared/category-changes';
import { resolveGearCategories } from '../shared/gear-categories';

export type GearCategoryMove = {
    change: CategoryChange & { type: 'delete' | 'restore' };
    restored?: RestoredItems;
};

/** The gears which may have to move */
const readGears = async (
    transaction: Transaction,
    userId: string,
    { change, restored }: GearCategoryMove,
): Promise<DocumentSnapshot[]> => {
    const gearRef = getFirestore().collection('gear');
    if (change.type === 'delete') {
        // archived gears and the ones for a single trip are moved as well
        const { docs } = await transaction.get(
            gearRef
                .where(new FieldPath('role', userId), '==', 'owner')
                .where('category', '==', change.id),
        );
        return docs;
    }
    if (!restored?.ids.length) return [];
    const docs = await transaction.getAll(
        ...restored.ids.map((id) => gearRef.doc(id)),
    );
    // the ids come from the frontend
    return docs.filter(
        (doc) => doc.get(new FieldPath('role', userId)) === 'owner',
    );
};

/**
 * Saves the categories together with the gears it moves: all of it, or nothing.
 * Throws a `CategoryError` if the user has to decide first.
 *
 * `updated` of the gears and of the categories is the same commit time, which
 * tells `onGearUpdated` to leave the shared trips to `onUserMetaWritten`.
 */
export const saveGearCategoryChange = async ({
    userId,
    getLabel,
    ...move
}: GearCategoryMove & {
    userId: string;
    getLabel: (category: { id: string; name?: string }) => string;
}): Promise<{
    /** The list before and after the change */
    latest: CategoryConfig[];
    list: CategoryConfig[];
    movedIds: string[];
}> => {
    const db = getFirestore();
    const userMetaRef = db.collection('userMeta').doc(userId);
    const userGearsRef = db.collection('userGears').doc(userId);

    return db.runTransaction(async (transaction) => {
        const [userMeta, userGears, gears] = await Promise.all([
            transaction.get(userMetaRef),
            transaction.get(userGearsRef),
            readGears(transaction, userId, move),
        ]);
        const latest = resolveGearCategories(
            userMeta.get('gearCategories.list'),
        );
        const list = applyCategoryChange(latest, move.change, getLabel);
        const { moved, category } = getMovedItems(
            gears.map((doc) => ({
                id: doc.id,
                ref: doc.ref,
                category: doc.get('category') as string | undefined,
                isArchived: !!doc.get('isArchived'),
            })),
            move.change,
            move.restored,
            (items) => ({
                total: items.length,
                archived: items.filter(({ isArchived }) => isArchived).length,
            }),
        );

        const updated = FieldValue.serverTimestamp();
        for (const { ref } of moved) {
            transaction.update(ref, { category, updated });
        }
        // Only kept for earlier versions of the app. A gear it lacks would be
        // left with nothing but these fields.
        const inUserGears = moved.filter(({ id }) =>
            userGears.get(new FieldPath('gears', id)),
        );
        if (inUserGears.length) {
            const [first, ...rest] = inUserGears.flatMap(({ id }) => [
                [new FieldPath('gears', id, 'category'), category] as const,
                [new FieldPath('gears', id, 'updated'), updated] as const,
            ]);
            transaction.update(
                userGearsRef,
                first[0],
                first[1],
                ...rest.flat(),
            );
        }
        transaction.set(
            userMetaRef,
            { gearCategories: { list, updated }, lastUpdated: updated },
            // replaces the list, as it is not a map
            { merge: true },
        );
        return { latest, list, movedIds: moved.map(({ id }) => id) };
    });
};
