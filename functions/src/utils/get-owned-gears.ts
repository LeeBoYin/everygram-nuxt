import { getFirestore } from 'firebase-admin/firestore';
import _ from 'lodash';
import { getOwnerUid } from './get-owner-uid';
import { TRIP_SHARE_GEAR_FIELDS } from './trip-share-gear';

// `EMPTY_GEAR_DATA` in utils/constants.ts: old gears may lack these fields
const DEFAULTS = { name: '', weight: 0, category: 'others' };

// Ids come from the frontend, and `doc()` throws for an invalid one
const isDocId = (id: string) =>
    id !== '' &&
    id !== '.' &&
    id !== '..' &&
    !id.includes('/') &&
    !/^__.*__$/.test(id);

/**
 * The gears of `ids` which belong to `ownerUid`, with the fields to share.
 *
 * The owner has to be checked here: anyone can save the id of someone else's
 * gear in their own trip, and publishing it would reveal that gear.
 */
export const getOwnedGears = async (
    ids: string[],
    ownerUid: string,
): Promise<Map<string, Gear>> => {
    const db = getFirestore();
    const refs = _.uniq(ids)
        .filter(isDocId)
        .map((id) => db.collection('gear').doc(id));
    if (!refs.length) {
        return new Map();
    }
    const docs = await db.getAll(...refs, {
        fieldMask: ['role', ...TRIP_SHARE_GEAR_FIELDS],
    });
    return new Map(
        docs
            .filter(
                (doc) =>
                    doc.exists &&
                    getOwnerUid(doc.get('role'), doc.ref.path) === ownerUid,
            )
            .map((doc) => [
                doc.id,
                { ...DEFAULTS, ...doc.data(), id: doc.id } as Gear,
            ]),
    );
};
