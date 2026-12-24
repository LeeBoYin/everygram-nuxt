import * as logger from 'firebase-functions/logger';
import { getAuth } from 'firebase-admin/auth';
import {
    FieldValue,
    getFirestore,
    Transaction,
} from 'firebase-admin/firestore';
import _ from 'lodash';
import { getOwnerUid } from './get-owner-uid';
import { toTripShareGear } from './trip-share-gear';
import { toTripSharePhotos } from './trip-share-photo';
import { toTripShareTrip } from './trip-share-trip';

// the owner's categories used by the items, in the owner's order
const pickUsedCategories = <T extends { id: string }>(
    categories: T[],
    items: { category?: string }[],
): T[] => {
    const usedIds = new Set(items.map(({ category }) => category));
    return categories.filter(({ id }) => usedIds.has(id));
};

// builds the tripShare doc, without `photos` and `tripShareCreated`
const buildTripShare = async (tripId: string): Promise<TripShare | null> => {
    // get trip data from firestore
    const tripDocRef = getFirestore().collection('trip').doc(tripId);
    const tripDoc = await tripDocRef.get();
    if (!tripDoc.exists) {
        logger.error('Trip does not exist.');
        return null;
    }
    const trip = tripDoc.data() as Trip;

    // get owner user Uid
    const ownerUid = getOwnerUid(trip.role, tripDocRef.path);
    if (!ownerUid) {
        return null;
    }

    // get owner user data
    const owner = await getAuth().getUser(ownerUid);
    if (!owner) {
        logger.error('Owner not found.');
        return null;
    }

    // get owner's user gears
    const ownerGearsSnapshot = await getFirestore()
        .collection('userGears')
        .doc(ownerUid)
        .get();
    const userGearsData = ownerGearsSnapshot.data();
    if (!userGearsData) {
        logger.error('Owner gears not found.');
        return null;
    }
    const gearMap = userGearsData.gears as Record<string, Gear>;

    // combine user's gears with trip's gears and worn gears = gears with quantity
    const toTripShareGears = (
        tripGears: Trip['gears'],
    ): Record<string, GearWithQuantity> =>
        Object.entries(tripGears).reduce(
            (acc, [gearId, tripGear]) => {
                if (!gearMap[gearId]) {
                    return acc;
                }
                acc[gearId] = toTripShareGear(
                    gearMap[gearId],
                    tripGear.quantity,
                );
                return acc;
            },
            {} as Record<string, GearWithQuantity>,
        );
    const tripShareGears = toTripShareGears(trip.gears);
    const tripShareWornGears = toTripShareGears(trip.wornGears);

    // calculate weights
    const baseWeight = _.round(
        _.sumBy(_.values(tripShareGears), (gear) => {
            return gear.weight * (gear?.quantity || 1) || 0;
        }),
    );
    const consumablesWeight = _.round(
        _.sumBy(
            _.values(trip.consumables),
            (consumable) =>
                +consumable.weight * (consumable?.quantity || 1) || 0,
        ),
    );
    const packWeight = _.round(baseWeight + consumablesWeight);
    const wornWeight = _.round(
        _.sumBy(_.values(tripShareWornGears), (gear) => {
            return gear.weight * (gear?.quantity || 1) || 0;
        }),
    );

    // build trip share data
    const tripShare: TripShare = {
        ...toTripShareTrip(trip),
        id: tripId,
        gears: tripShareGears,
        wornGears: tripShareWornGears,
        owner: {
            displayName: owner.displayName || '',
            photoURL: owner.photoURL || '',
        },
        baseWeight,
        consumablesWeight,
        packWeight,
        wornWeight,
    };

    // get owner's locale from userMeta
    const userMetaDoc = await getFirestore()
        .collection('userMeta')
        .doc(ownerUid)
        .get();
    const userMetaData = userMetaDoc.data();
    if (userMetaData?.locale) {
        tripShare.locale = userMetaData.locale;
    }

    // left out if the owner never changed the categories
    const gearCategoryList = userMetaData?.gearCategories?.list;
    if (Array.isArray(gearCategoryList)) {
        tripShare.gearCategories = pickUsedCategories(
            gearCategoryList as GearCategoryConfig[],
            [..._.values(tripShareGears), ..._.values(tripShareWornGears)],
        );
    }
    const consumableCategoryList = userMetaData?.consumableCategories?.list;
    if (Array.isArray(consumableCategoryList)) {
        tripShare.consumableCategories = pickUsedCategories(
            consumableCategoryList as ConsumableCategoryConfig[],
            _.values(trip.consumables),
        );
    }

    return tripShare;
};

// Photos are read by the transaction which writes the share. Tagging saves many
// times in a row, so an older run could otherwise overwrite the newer tags.
const getTripSharePhotos = async (
    transaction: Transaction,
    tripId: string,
    tripShare: TripShare,
): Promise<TripSharePhoto[]> => {
    const snapshot = await transaction.get(
        getFirestore().collection('tripPhoto').where('tripId', '==', tripId),
    );
    return toTripSharePhotos(
        snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id }) as TripPhoto,
        ),
        tripShare,
    );
};

const withPhotos = (
    tripShare: TripShare,
    photos: TripSharePhoto[],
): TripShare => (photos.length ? { ...tripShare, photos } : tripShare);

/** Copies the photos into the trip share, if the trip is published */
export const syncTripSharePhotos = (tripId: string) =>
    getFirestore().runTransaction(async (transaction) => {
        const tripShareDocRef = getFirestore()
            .collection('tripShare')
            .doc(tripId);
        const tripShare = (await transaction.get(tripShareDocRef)).data() as
            TripShare | undefined;
        if (!tripShare) {
            return;
        }
        const photos = await getTripSharePhotos(transaction, tripId, tripShare);
        if (_.isEqual(photos, tripShare.photos ?? [])) {
            return;
        }
        transaction.update(tripShareDocRef, {
            photos: photos.length ? photos : FieldValue.delete(),
        });
    });

export const publishTrip = async (tripId: string) => {
    const tripShare = await buildTripShare(tripId);
    if (!tripShare) {
        return;
    }

    // write trip share data to firestore in tripShare collection
    const tripShareCollectionRef = getFirestore().collection('tripShare');
    const tripShareDocRef = tripShareCollectionRef.doc(tripId);
    await getFirestore().runTransaction(async (transaction) => {
        const photos = await getTripSharePhotos(transaction, tripId, tripShare);
        transaction.set(tripShareDocRef, {
            ...withPhotos(tripShare, photos),
            tripShareCreated: FieldValue.serverTimestamp(),
        });
    });
};

/**
 * Publishes a trip again because the owner's categories changed: only if this
 * changes the share, and without moving it to the top of the public trips.
 */
export const republishTripShareCategories = async (tripId: string) => {
    const tripShareDocRef = getFirestore().collection('tripShare').doc(tripId);
    const tripShare = await buildTripShare(tripId);
    if (!tripShare) {
        return;
    }
    await getFirestore().runTransaction(async (transaction) => {
        const oldTripShare = (await transaction.get(tripShareDocRef)).data();
        // unpublished meanwhile
        if (!oldTripShare) {
            return;
        }
        const newTripShare = withPhotos(
            tripShare,
            await getTripSharePhotos(transaction, tripId, tripShare),
        );
        if (_.isEqual(newTripShare, _.omit(oldTripShare, 'tripShareCreated'))) {
            return;
        }
        transaction.set(tripShareDocRef, {
            ...newTripShare,
            tripShareCreated:
                oldTripShare.tripShareCreated ?? FieldValue.serverTimestamp(),
        });
    });
};

export const unpublishTrip = async (tripId: string) => {
    // delete trip share data from firestore
    const tripShareCollectionRef = getFirestore().collection('tripShare');
    const tripShareDocRef = tripShareCollectionRef.doc(tripId);
    await tripShareDocRef.delete();
};
