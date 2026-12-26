import {
    FieldPath,
    FieldValue,
    getFirestore,
    type DocumentSnapshot,
} from 'firebase-admin/firestore';
import { toGearUpdateFields } from '../shared/gear-rules';

export type ImportedGear = {
    id: string;
    /** Checked. A field which is `undefined` is removed. */
    gearData: Record<string, unknown>;
};

/** A gear to update is gone, or an id belongs to someone else */
export class MissingGearError extends Error {}

const toNewGear = (userId: string, gearData: ImportedGear['gearData']) => {
    const now = FieldValue.serverTimestamp();
    const gear: Record<string, unknown> = {
        ...gearData,
        ...(gearData.isArchived === true &&
            !gearData.archived && { archived: now }),
        role: { [userId]: 'owner' },
        created: now,
    };
    return Object.fromEntries(
        Object.entries(gear).filter(([, value]) => value !== undefined),
    );
};

/**
 * Creates and updates gears together: all of them, or none. An update leaves
 * every other field as it is, e.g. the photo, or what was changed meanwhile on
 * another device.
 *
 * The frontend picks the ids of the new gears. The ones which exist already are
 * skipped: then the answer of an earlier call got lost, and the user tries again.
 */
export const importGears = ({
    userId,
    creates,
    updates,
}: {
    userId: string;
    creates: ImportedGear[];
    updates: ImportedGear[];
}): Promise<void> => {
    const db = getFirestore();
    const gearRef = db.collection('gear');
    const userGearsRef = db.collection('userGears').doc(userId);
    const isOwned = (doc: DocumentSnapshot) =>
        doc.get(new FieldPath('role', userId)) === 'owner';

    return db.runTransaction(async (transaction) => {
        const [userGears, ...docs] = await transaction.getAll(
            userGearsRef,
            ...[...creates, ...updates].map(({ id }) => gearRef.doc(id)),
        );
        const docById = new Map(docs.map((doc) => [doc.id, doc]));

        // `userGears` is only kept for earlier versions of the app
        const copies: Record<string, Record<string, unknown>> = {};
        // Whole values are replaced: merging would mix the old and new brand
        const mergeFields: FieldPath[] = [];
        for (const { id, gearData } of creates) {
            const doc = docById.get(id)!;
            if (doc.exists) {
                if (isOwned(doc)) continue;
                throw new MissingGearError(`The id ${id} can not be used`);
            }
            const gear = toNewGear(userId, gearData);
            transaction.create(doc.ref, gear);
            copies[id] = { ...gear, id };
            mergeFields.push(new FieldPath('gears', id));
        }
        for (const { id, gearData } of updates) {
            const doc = docById.get(id)!;
            if (!doc.exists || !isOwned(doc)) {
                throw new MissingGearError(`Gear ${id} not found`);
            }
            const fields = toGearUpdateFields(gearData, {
                now: FieldValue.serverTimestamp(),
                remove: FieldValue.delete(),
            });
            transaction.update(doc.ref, fields);
            // one it lacks would be left with nothing but these fields
            if (!userGears.get(new FieldPath('gears', id))) continue;
            copies[id] = fields;
            for (const field of Object.keys(fields)) {
                mergeFields.push(new FieldPath('gears', id, field));
            }
        }
        // merging an empty `gears` map would replace the whole map
        if (mergeFields.length) {
            // also works before userGears has been created
            transaction.set(userGearsRef, { gears: copies }, { mergeFields });
        }
    });
};
