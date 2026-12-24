import type { Timestamp } from 'firebase-admin/firestore';
import _ from 'lodash';

type UserMetaLike = Partial<UserMeta> | undefined;

const toMicros = (value: unknown): number | null => {
    const timestamp = value as Timestamp | undefined;
    return typeof timestamp?.seconds === 'number'
        ? timestamp.seconds * 1e6 + Math.floor(timestamp.nanoseconds / 1e3)
        : null;
};

export const isCategoriesChanged = (
    before: UserMetaLike,
    after: UserMetaLike,
): boolean =>
    !_.isEqual(before?.gearCategories, after?.gearCategories) ||
    !_.isEqual(before?.consumableCategories, after?.consumableCategories);

/**
 * Whether the trip shares of a gear are left to `onUserMetaWritten`, which
 * publishes all of them once after the user's categories changed.
 *
 * Deleting a category (or undoing it) writes its gears and `gearCategories` in
 * one transaction, so their `updated` is the same time. A gear changed before
 * that is included as well, as the shares are published later than both. A gear
 * changed afterwards is not, even if its old category was deleted long ago.
 */
export const isLeftToCategoryRepublish = (
    gear: Partial<Gear> | undefined,
    userMeta: UserMetaLike,
): boolean => {
    const gearUpdated = toMicros(gear?.updated);
    const categoriesUpdated = toMicros(userMeta?.gearCategories?.updated);
    return (
        gearUpdated !== null &&
        categoriesUpdated !== null &&
        gearUpdated <= categoriesUpdated
    );
};

const withoutConsumableCategories = (trip: Partial<Trip>) => ({
    ..._.omit(trip, 'packing'),
    consumables: _.mapValues(trip.consumables, (consumable) =>
        _.omit(consumable, 'category'),
    ),
});

/**
 * Whether a trip only had its consumables moved to another category, because the
 * user deleted one (or undid it). `onUserMetaWritten` publishes the trip shares
 * then, too. `updated` tells it from the user editing the consumables of a trip,
 * which always changes it.
 */
export const isMovedWithConsumableCategories = (
    oldTrip: Partial<Trip> | undefined,
    newTrip: Partial<Trip> | undefined,
): boolean =>
    !!oldTrip &&
    !!newTrip &&
    !_.isEqual(oldTrip.consumables, newTrip.consumables) &&
    _.isEqual(
        withoutConsumableCategories(oldTrip),
        withoutConsumableCategories(newTrip),
    );
