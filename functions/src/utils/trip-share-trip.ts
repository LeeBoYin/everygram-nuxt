import _ from 'lodash';

// tripShare is publicly readable: only these trip fields are copied into it.
// Add a field here only if it is meant to be seen by anyone.
// `gears` and `wornGears` are not listed: publishTrip builds them from the
// owner's gears. `role` is needed to find a user's trip shares.
export const TRIP_SHARE_TRIP_FIELDS = [
    'title',
    'description',
    'dateMode',
    'startDate',
    'endDate',
    'bannerImage',
    'consumables',
    'published',
    'role',
] as const;

export const toTripShareTrip = (trip: Trip) =>
    _.pick(trip, TRIP_SHARE_TRIP_FIELDS);
