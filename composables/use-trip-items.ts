import { computed, type Ref } from 'vue';
import dataUtils from '../utils/data-utils.ts';

// Private trips store quantities separately from the user's gear records.
export default function useTripItems(
    trip: Ref<Trip | undefined>,
    gearMap: Ref<UserGears>,
) {
    const gearsFor = (section: TripGearType) =>
        computed<GearWithQuantity[]>(() => {
            const current = trip.value;
            if (!current) return [];

            const gears =
                section === 'gears'
                    ? dataUtils.getGearsInTrip(current, gearMap.value)
                    : dataUtils.getWornGearsInTrip(current, gearMap.value);
            return gears.map((gear) => ({
                ...gear,
                quantity: current[section][gear.id]?.quantity || 0,
            }));
        });

    return {
        gearsInTrip: gearsFor('gears'),
        wornGearsInTrip: gearsFor('wornGears'),
        consumablesInTrip: computed(() =>
            Object.values(trip.value?.consumables ?? {}),
        ),
    };
}
