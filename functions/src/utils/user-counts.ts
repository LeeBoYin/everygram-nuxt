import { getFirestore } from 'firebase-admin/firestore';
import * as logger from 'firebase-functions/logger';
import type { DocumentSnapshot, Firestore } from 'firebase-admin/firestore';
import { getOwnerUid } from './get-owner-uid';

// the counts of `userMeta`, only written by functions
const COUNT_CONFIGS = {
    gear: {
        totalField: 'gearCount',
        flag: 'isArchived',
        flaggedField: 'archivedGearCount',
    },
    trip: {
        totalField: 'tripCount',
        flag: 'isPublished',
        flaggedField: 'tripShareCount',
    },
} as const;

type CountedCollection = keyof typeof COUNT_CONFIGS;

// a run normally writes at most once; more means the docs keep changing
const MAX_COUNT_WRITES = 10;

// counts the docs owned by the user with aggregation queries
const countUserDocs = async (
    db: Firestore,
    uid: string,
    collectionName: CountedCollection,
): Promise<Record<string, number>> => {
    const { totalField, flag, flaggedField } = COUNT_CONFIGS[collectionName];
    const ownedDocs = db
        .collection(collectionName)
        .where(`role.${uid}`, '==', 'owner');
    const [total, flagged] = await Promise.all([
        ownedDocs.count().get(),
        ownedDocs.where(flag, '==', true).count().get(),
    ]);
    return {
        [totalField]: total.data().count,
        [flaggedField]: flagged.data().count,
    };
};

// Counts again from the source instead of incrementing: triggers run at least
// once, and recounting twice gives the same result.
// No transaction: importing many gears runs this many times at once, and locking
// userMeta makes most of those runs fail. Instead, every write is followed by
// counting and comparing again, until userMeta matches. So whoever writes last
// also checks last, and an older count which overwrote a newer one is fixed.
// Later changes of the docs have their own trigger runs.
const recountUserDocs = async (
    uid: string,
    collectionName: CountedCollection,
) => {
    const db = getFirestore();
    const userMetaRef = db.collection('userMeta').doc(uid);
    for (let writes = 0; ; writes++) {
        const counts = await countUserDocs(db, uid, collectionName);
        const userMeta = (await userMetaRef.get()).data();
        const isUpToDate = Object.entries(counts).every(
            ([field, count]) => userMeta?.[field] === count,
        );
        if (isUpToDate) {
            return;
        }
        if (writes === MAX_COUNT_WRITES) {
            logger.warn('Gave up recounting, counts keep changing.', {
                uid,
                collectionName,
            });
            return;
        }
        await userMetaRef.set({ userId: uid, ...counts }, { merge: true });
    }
};

// recounts only if the write can change a count
export const recountOnWrite = async (
    collectionName: CountedCollection,
    before: DocumentSnapshot,
    after: DocumentSnapshot,
) => {
    const { flag } = COUNT_CONFIGS[collectionName];
    const isCreatedOrDeleted = before.exists !== after.exists;
    const isFlagChanged =
        (before.data()?.[flag] === true) !== (after.data()?.[flag] === true);
    if (!isCreatedOrDeleted && !isFlagChanged) {
        return;
    }
    const doc = after.exists ? after : before;
    const ownerUid = getOwnerUid(doc.data()?.role, doc.ref.path);
    if (!ownerUid) {
        return;
    }
    await recountUserDocs(ownerUid, collectionName);
};
