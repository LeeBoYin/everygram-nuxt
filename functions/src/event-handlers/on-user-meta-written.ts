import { setTimeout as sleep } from 'node:timers/promises';
import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import _ from 'lodash';
import { isCategoriesChanged } from '../utils/category-republish';
import { republishTripShareCategories } from '../utils/trip-publish-unpublish';
import { waitAll } from '../utils/wait-all';

const DEBOUNCE_MS = 10_000;
const PUBLISH_CHUNK_SIZE = 10;

// Publishes the user's trip shares again after the gear or consumable
// categories changed.
// Every change waits first, then only the run of the last one publishes.
export const onUserMetaWritten = onDocumentWritten(
    { document: 'userMeta/{userId}', timeoutSeconds: 180 },
    async (event) => {
        const userId = event.params.userId;
        const newUserMeta = event.data?.after.data();
        // most writes are the counts, locale or currency
        if (
            !newUserMeta ||
            !isCategoriesChanged(event.data?.before.data(), newUserMeta)
        ) {
            return;
        }

        await sleep(DEBOUNCE_MS);
        const db = getFirestore();
        const latestUserMeta = (
            await db.collection('userMeta').doc(userId).get()
        ).data();
        if (isCategoriesChanged(newUserMeta, latestUserMeta)) {
            return;
        }

        const tripShares = await db
            .collection('tripShare')
            .where(`role.${userId}`, '==', 'owner')
            .select()
            .get();
        for (const docs of _.chunk(tripShares.docs, PUBLISH_CHUNK_SIZE)) {
            await waitAll(
                docs.map((doc) => republishTripShareCategories(doc.id)),
            );
        }
    },
);
