// A trip counts once, regardless of quantity or overlap between pack and wear.
export function buildGearUsageCounts(
    trips: Pick<Trip, 'gears' | 'wornGears'>[],
) {
    const counts = new Map<string, number>();
    for (const { gears, wornGears } of trips) {
        const ids = new Set([
            ...Object.keys(gears ?? {}),
            ...Object.keys(wornGears ?? {}),
        ]);
        for (const id of ids) {
            if (gears?.[id] || wornGears?.[id]) {
                counts.set(id, (counts.get(id) ?? 0) + 1);
            }
        }
    }
    return counts;
}

export default function () {
    const { trips } = storeToRefs(useUserTripsStore());
    return computed(() => buildGearUsageCounts(trips.value));
}
