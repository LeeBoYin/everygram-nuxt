export type TripCloneSummary = {
    baseGearsCount: number;
    archivedBaseGearsCount: number;
    wornGearsCount: number;
    archivedWornGearsCount: number;
    archivedGearsCount: number;
    oneTripGearsCount: number;
    consumablesCount: number;
    hasDescription: boolean;
};

export type CloneTripOptions = {
    title: string;
    dateMode?: TripDateMode;
    startDate?: string;
    endDate?: string;
    includeBaseGears: boolean;
    includeWornGears: boolean;
    includeConsumables: boolean;
    includeDescription: boolean;
    includeArchivedGears: boolean;
    generateId?: () => string;
};

const DEFAULT_MAX_TITLE_LENGTH = 100;

/**
 * Builds the default title for a cloned trip while ensuring the final UTF-16
 * length stays within `maxLength` (matching form `maxlength` and Firestore rules).
 */
export function buildClonedTripTitle(
    sourceTitle: string,
    suffix: string,
    maxLength: number = DEFAULT_MAX_TITLE_LENGTH,
): string {
    const trimmedTitle = sourceTitle.trim();
    if (!trimmedTitle) {
        return suffix.trim().slice(0, maxLength);
    }
    const candidate = `${trimmedTitle}${suffix}`;
    if (candidate.length <= maxLength) {
        return candidate;
    }
    const maxBaseLength = Math.max(0, maxLength - suffix.length);
    if (maxBaseLength === 0) {
        return suffix.slice(0, maxLength);
    }
    const truncatedBase = trimmedTitle.slice(0, maxBaseLength).trimEnd();
    return `${truncatedBase}${suffix}`;
}

function classifyTripGears(
    tripGears: Record<string, TripGear> | undefined,
    gearMap: Record<string, Gear>,
) {
    let activeCount = 0;
    let archivedCount = 0;
    const oneTripGearIds = new Set<string>();

    if (!tripGears) {
        return { activeCount, archivedCount, oneTripGearIds };
    }

    for (const [gearId, tripGear] of Object.entries(tripGears)) {
        const resolvedId = tripGear?.id || gearId;
        const gear = gearMap[resolvedId];
        if (!gear) {
            continue;
        }
        if (gear.isForOneTrip) {
            oneTripGearIds.add(resolvedId);
            continue;
        }
        if (gear.isArchived) {
            archivedCount += 1;
        } else {
            activeCount += 1;
        }
    }

    return { activeCount, archivedCount, oneTripGearIds };
}

/**
 * Analyzes a source trip against the user's gear map to report cloneable counts
 * and edge-case items (archived gears and one-trip-only gears).
 */
export function analyzeTripCloneSource(
    trip: Trip,
    gearMap: Record<string, Gear>,
): TripCloneSummary {
    const base = classifyTripGears(trip.gears, gearMap);
    const worn = classifyTripGears(trip.wornGears, gearMap);
    const oneTripGearIds = new Set([
        ...base.oneTripGearIds,
        ...worn.oneTripGearIds,
    ]);

    return {
        baseGearsCount: base.activeCount,
        archivedBaseGearsCount: base.archivedCount,
        wornGearsCount: worn.activeCount,
        archivedWornGearsCount: worn.archivedCount,
        archivedGearsCount: base.archivedCount + worn.archivedCount,
        oneTripGearsCount: oneTripGearIds.size,
        consumablesCount: Object.keys(trip.consumables || {}).length,
        hasDescription: Boolean(trip.description?.trim()),
    };
}

function cloneTripGearMap(
    tripGears: Record<string, TripGear> | undefined,
    gearMap: Record<string, Gear>,
    includeArchivedGears: boolean,
): Record<string, TripGear> {
    const result: Record<string, TripGear> = {};
    if (!tripGears) {
        return result;
    }

    for (const [gearId, tripGear] of Object.entries(tripGears)) {
        const resolvedId = tripGear?.id || gearId;
        const gear = gearMap[resolvedId];
        if (!gear) {
            continue;
        }
        // Never share one-trip gear IDs across trips: deleting a one-trip gear
        // from one trip deletes the underlying gear doc and removes it from all trips.
        if (gear.isForOneTrip) {
            continue;
        }
        if (gear.isArchived && !includeArchivedGears) {
            continue;
        }
        result[resolvedId] = {
            id: resolvedId,
            quantity: tripGear.quantity,
        };
    }

    return result;
}

function cloneConsumablesMap(
    consumables: Record<string, Consumable> | undefined,
    generateId: () => string,
): Record<string, Consumable> {
    const result: Record<string, Consumable> = {};
    if (!consumables) {
        return result;
    }

    for (const consumable of Object.values(consumables)) {
        if (!consumable) {
            continue;
        }
        const newId = generateId();
        const cloned: Consumable = {
            id: newId,
            name: consumable.name,
            weight: consumable.weight,
            category: consumable.category,
        };
        if (consumable.quantity !== undefined) {
            cloned.quantity = consumable.quantity;
        }
        result[newId] = cloned;
    }

    return result;
}

/**
 * Builds the EditingTrip payload for creating a new cloned trip.
 * Intentionally omits trip-instance-specific fields: id, role, created, updated,
 * published, isPublished, and bannerImage.
 */
export function buildClonedTripData(
    sourceTrip: Trip,
    gearMap: Record<string, Gear>,
    options: CloneTripOptions,
): EditingTrip {
    const generateId = options.generateId || (() => crypto.randomUUID());

    const tripData: EditingTrip = {
        title: options.title,
        description: options.includeDescription
            ? sourceTrip.description || ''
            : '',
        gears: options.includeBaseGears
            ? cloneTripGearMap(
                  sourceTrip.gears,
                  gearMap,
                  options.includeArchivedGears,
              )
            : {},
        wornGears: options.includeWornGears
            ? cloneTripGearMap(
                  sourceTrip.wornGears,
                  gearMap,
                  options.includeArchivedGears,
              )
            : {},
        consumables: options.includeConsumables
            ? cloneConsumablesMap(sourceTrip.consumables, generateId)
            : {},
    };

    if (options.dateMode) {
        tripData.dateMode = options.dateMode;
    }
    if (options.startDate) {
        tripData.startDate = options.startDate;
    }
    if (options.endDate) {
        tripData.endDate = options.endDate;
    }

    return tripData;
}

/** The source without the gear the target trip already has, in either list */
export function withoutGearsOf(sourceTrip: Trip, targetTrip: Trip): Trip {
    const taken = new Set(
        [targetTrip.gears, targetTrip.wornGears].flatMap((tripGears) =>
            Object.entries(tripGears ?? {}).map(([id, gear]) => gear?.id || id),
        ),
    );
    const rest = (tripGears: Record<string, TripGear> | undefined) =>
        Object.fromEntries(
            Object.entries(tripGears ?? {}).filter(
                ([id, gear]) => !taken.has(gear?.id || id),
            ),
        );
    return {
        ...sourceTrip,
        gears: rest(sourceTrip.gears),
        wornGears: rest(sourceTrip.wornGears),
    };
}

/**
 * Builds the update which adds the content of another trip to a trip. Only
 * adds: what the trip has stays as it is. Same rules as cloning.
 */
export function buildImportedTripData(
    sourceTrip: Trip,
    targetTrip: Trip,
    gearMap: Record<string, Gear>,
    options: Pick<
        CloneTripOptions,
        | 'includeBaseGears'
        | 'includeWornGears'
        | 'includeConsumables'
        | 'includeArchivedGears'
        | 'generateId'
    >,
): Record<string, TripGear | Consumable> {
    const { gears, wornGears, consumables } = buildClonedTripData(
        withoutGearsOf(sourceTrip, targetTrip),
        gearMap,
        { ...options, title: '', includeDescription: false },
    );
    // one key per item, so nothing else in the trip is written
    return Object.fromEntries(
        Object.entries({ gears, wornGears, consumables }).flatMap(
            ([field, items]) =>
                Object.entries(items ?? {}).map(([id, item]) => [
                    `${field}.${id}`,
                    item,
                ]),
        ),
    );
}

export default {
    withoutGearsOf,
    buildImportedTripData,
    buildClonedTripTitle,
    analyzeTripCloneSource,
    buildClonedTripData,
};
