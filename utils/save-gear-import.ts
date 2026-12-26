import type { DocumentData, FieldPath, Firestore } from 'firebase/firestore';
import {
    getFirestoreSdk,
    collection,
    deleteDoc,
    deleteField,
    doc,
    serverTimestamp,
    updateDoc,
    writeBatch,
} from './firestore/lazy.ts';
import { pick as _pick } from 'lodash-es';
import { CHECKED_GEAR_FIELDS, toGearUpdateFields } from './gear-rules.ts';

export type GearImport = {
    db: Firestore;
    userId: string;
    /**
     * Whole documents, without anything undefined. They get a new id if they
     * have none yet.
     */
    creates: DocumentData[];
    /** Only the fields to write, the ones which are undefined are removed */
    updates: { id: string; gearData: DocumentData }[];
};

/**
 * A batch holds up to 500 writes: one for each gear and one for all of them in
 * `userGears`. Callers select up to `LIMIT.importLimit` (200) gears.
 */
const MAX_GEARS = 499;

/** What to write for an update */
export const toUpdatedFields = (gearData: DocumentData): DocumentData =>
    toGearUpdateFields(gearData, {
        now: serverTimestamp(),
        remove: deleteField(),
    });

/** A gear for the function `importGears`, which takes no Firestore times */
export const toImportedGear = ({
    archived,
    ...gearData
}: Partial<Gear>): Record<string, unknown> => ({
    ..._pick(gearData, CHECKED_GEAR_FIELDS),
    ...(archived && { archived: archived.toMillis() }),
});

/**
 * An update without `userGears`: then only `gear` is written. A missing gear is
 * `permission-denied` instead.
 */
const isNotFound = (error: unknown) =>
    (error as { code?: string })?.code === 'not-found';

/**
 * Creates and updates gears together: all of them, or none. Nothing is read, so
 * it also works offline. An update leaves every other field as it is, e.g. the
 * photo, or what was changed meanwhile on another device. It fails if one of the
 * gears to update was deleted. Returns the ids of the new gears.
 *
 * Gears from a file or another service are saved by the function `importGears`.
 */
export const saveGearImport = async ({
    db,
    userId,
    creates,
    updates,
}: GearImport): Promise<string[]> => {
    // merging an empty `gears` map would replace the whole map
    if (!creates.length && !updates.length) return [];
    if (creates.length + updates.length > MAX_GEARS) {
        throw new Error('Too many gears to import at once');
    }

    // `userGears` is only kept for earlier versions of the app
    const batch = writeBatch(db);
    const gearBatch = writeBatch(db);
    const userGears: Record<string, DocumentData> = {};
    // Whole values are replaced: merging would mix the old and new brand
    const mergeFields: FieldPath[] = [];
    const createdIds: string[] = [];
    for (const { id, ...gearData } of creates) {
        const gearRef = id ? doc(db, 'gear', id) : doc(collection(db, 'gear'));
        batch.set(gearRef, gearData);
        userGears[gearRef.id] = { ...gearData, id: gearRef.id };
        mergeFields.push(
            new (getFirestoreSdk().FieldPath)('gears', gearRef.id),
        );
        createdIds.push(gearRef.id);
    }
    for (const { id, gearData } of updates) {
        const fields = toUpdatedFields(gearData);
        batch.update(doc(db, 'gear', id), fields);
        gearBatch.update(doc(db, 'gear', id), fields);
        userGears[id] = fields;
        for (const field of Object.keys(fields)) {
            mergeFields.push(
                new (getFirestoreSdk().FieldPath)('gears', id, field),
            );
        }
    }
    const userGearsRef = doc(db, 'userGears', userId);
    if (creates.length) {
        // also works before userGears has been created
        batch.set(userGearsRef, { gears: userGears }, { mergeFields });
    } else {
        // fails without userGears: it would only get the updated fields, while
        // earlier versions build a missing one again
        const [first, ...rest] = updates.flatMap(({ id }) =>
            Object.entries(userGears[id]!).map(
                ([field, value]) =>
                    [
                        new (getFirestoreSdk().FieldPath)('gears', id, field),
                        value,
                    ] as const,
            ),
        );
        batch.update(userGearsRef, first![0], first![1], ...rest.flat());
    }
    await batch.commit().catch((error) => {
        if (!isNotFound(error)) throw error;
        return gearBatch.commit();
    });
    return createdIds;
};

/** Deletes a gear in both places */
export const deleteGearDocs = async (
    db: Firestore,
    userId: string,
    id: string,
): Promise<void> => {
    const userGearsRef = doc(db, 'userGears', userId);
    const removed = [
        new (getFirestoreSdk().FieldPath)('gears', id),
        deleteField(),
    ] as const;
    const batch = writeBatch(db);
    batch.delete(doc(db, 'gear', id));
    batch.update(userGearsRef, ...removed);
    try {
        await batch.commit();
    } catch (error) {
        if (isNotFound(error)) return deleteDoc(doc(db, 'gear', id));
        // the rules refuse to delete a gear which is gone already: still remove
        // what is left of it in `userGears`
        if ((error as { code?: string })?.code !== 'permission-denied') {
            throw error;
        }
        console.warn(
            `deleteGearDocs: cannot delete gear ${id}, only removing it from userGears`,
        );
        await updateDoc(userGearsRef, ...removed);
    }
};
