import {
    CallableRequest,
    HttpsError,
    onCall,
} from 'firebase-functions/v2/https';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import _ from 'lodash';

const FIRESTORE_BATCH_LIMIT = 500;

// Callable function when user profile is updated
export const onUserProfileUpdated = onCall(
    { region: 'asia-northeast1', enforceAppCheck: true },
    async (request: CallableRequest<any>) => {
        // only the signed-in user's own trips can be updated
        const userId = request.auth?.uid;
        if (!userId) {
            throw new HttpsError('unauthenticated', 'Login required');
        }
        // the profile is read from Auth, values sent by clients are ignored
        const user = await getAuth().getUser(userId);

        // Update tripShare owner info
        const db = getFirestore();
        const tripSharesSnapshot = await db
            .collection('tripShare')
            .where(`role.${userId}`, '==', 'owner')
            .get();

        // Update all matching tripShare documents in Firestore-sized batches
        if (!tripSharesSnapshot.empty) {
            const updateData = {
                'owner.displayName': user.displayName || '',
                'owner.photoURL': user.photoURL || '',
            };
            for (const chunk of _.chunk(
                tripSharesSnapshot.docs,
                FIRESTORE_BATCH_LIMIT,
            )) {
                const batch = db.batch();
                chunk.forEach((doc) => batch.update(doc.ref, updateData));
                await batch.commit();
            }
        }

        return { tripShareUpdated: tripSharesSnapshot.size };
    },
);
