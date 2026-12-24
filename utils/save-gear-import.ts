import {
    FieldPath,
    collection,
    deleteField,
    doc,
    serverTimestamp,
    writeBatch,
    type DocumentData,
    type Firestore,
} from 'firebase/firestore';

export type GearImport = {
    db: Firestore;
    userId: string;
    /** Whole documents, without anything undefined */
    creates: DocumentData[];
    /** Only the fields to write, the ones which are undefined are removed */
    updates: { id: string; gearData: DocumentData }[];
};

/**
 * A batch holds up to 500 writes: one for each gear and one for all of them in
 * `userGears`. Callers select up to `LIMIT.importLimit` (200) gears.
 */
const MAX_GEARS = 499;

/** What to write for an update. Follows `updateGear` of the gears store. */
const toUpdatedFields = (gearData: DocumentData) => {
    const fields: DocumentData = { ...gearData, updated: serverTimestamp() };
    if (gearData.isArchived === true && !gearData.archived) {
        fields.archived = serverTimestamp();
    } else if (gearData.isArchived === false) {
        // nothing is left of the archive once it is taken back
        for (const field of [
            'isArchived',
            'archived',
            'archiveReason',
            'archiveNote',
        ]) {
            fields[field] = undefined;
        }
    }
    return Object.fromEntries(
        Object.entries(fields).map(([field, value]) => [
            field,
            value === undefined ? deleteField() : value,
        ]),
    );
};

/**
 * Creates and updates gears together: all of them, or none. An update leaves
 * every other field as it is, e.g. the photo, or what was changed meanwhile on
 * another device. It fails if one of the gears to update was deleted.
 */
export const saveGearImport = async ({
    db,
    userId,
    creates,
    updates,
}: GearImport): Promise<void> => {
    // merging an empty `gears` map would replace the whole map
    if (!creates.length && !updates.length) return;
    if (creates.length + updates.length > MAX_GEARS) {
        throw new Error('Too many gears to import at once');
    }

    const batch = writeBatch(db);
    const userGears: Record<string, DocumentData> = {};
    // Whole values are replaced: merging would mix the old and new brand
    const mergeFields: FieldPath[] = [];
    for (const gearData of creates) {
        const gearRef = doc(collection(db, 'gear'));
        batch.set(gearRef, gearData);
        userGears[gearRef.id] = { ...gearData, id: gearRef.id };
        mergeFields.push(new FieldPath('gears', gearRef.id));
    }
    for (const { id, gearData } of updates) {
        const fields = toUpdatedFields(gearData);
        batch.update(doc(db, 'gear', id), fields);
        userGears[id] = fields;
        for (const field of Object.keys(fields)) {
            mergeFields.push(new FieldPath('gears', id, field));
        }
    }
    // also works before userGears has been created
    batch.set(
        doc(db, 'userGears', userId),
        { gears: userGears },
        { mergeFields },
    );
    await batch.commit();
};
