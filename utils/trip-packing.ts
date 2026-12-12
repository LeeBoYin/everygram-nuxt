export type TripPackingSectionSummary = {
    total: number;
    packed: number;
};

export type TripPackingSummary = {
    totalCount: number;
    packedCount: number;
    remainingCount: number;
    percentage: number;
    isEmpty: boolean;
    isStarted: boolean;
    isComplete: boolean;
    sections: Record<TripPackingSection, TripPackingSectionSummary>;
};

export type PackingCardDisplayMode =
    'hidden' | 'button' | 'progress' | 'complete';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formats a Date into local YYYY-MM-DD so trip date comparisons use the
 * user's local calendar day.
 */
export function formatLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function isValidDateString(value: string | undefined): value is string {
    return typeof value === 'string' && DATE_REGEX.test(value);
}

/**
 * A trip is considered past starting the day after its end date (multi-day)
 * or start date (single-day). Ongoing trips and dateless trips are not past.
 */
export function isTripPast(
    trip: Pick<Trip, 'dateMode' | 'startDate' | 'endDate'>,
    today: Date = new Date(),
): boolean {
    const todayStr = formatLocalDateString(today);

    if (trip.dateMode === 'multi') {
        if (isValidDateString(trip.endDate)) {
            return todayStr > trip.endDate;
        }
        if (isValidDateString(trip.startDate)) {
            return todayStr > trip.startDate;
        }
        return false;
    }

    if (isValidDateString(trip.startDate)) {
        return todayStr > trip.startDate;
    }

    return false;
}

export function isItemPacked(
    packing: TripPacking | undefined,
    section: TripPackingSection,
    itemId: string,
): boolean {
    return Boolean(packing?.[section]?.[itemId]);
}

function summarizeTripGears(
    tripGears: Record<string, TripGear> | undefined,
    gearMap: Record<string, Gear>,
    packedMap: Record<string, boolean> | undefined,
): TripPackingSectionSummary {
    if (!tripGears) {
        return { total: 0, packed: 0 };
    }

    let total = 0;
    let packed = 0;
    for (const [gearId, tripGear] of Object.entries(tripGears)) {
        const resolvedId = tripGear?.id || gearId;
        if (!gearMap[resolvedId]) {
            continue;
        }
        total += 1;
        if (packedMap?.[resolvedId]) {
            packed += 1;
        }
    }

    return { total, packed };
}

function summarizeConsumables(
    consumables: Record<string, Consumable> | undefined,
    packedMap: Record<string, boolean> | undefined,
): TripPackingSectionSummary {
    if (!consumables) {
        return { total: 0, packed: 0 };
    }

    let total = 0;
    let packed = 0;
    for (const [key, consumable] of Object.entries(consumables)) {
        if (!consumable) {
            continue;
        }
        const resolvedId = consumable.id || key;
        total += 1;
        if (packedMap?.[resolvedId]) {
            packed += 1;
        }
    }

    return { total, packed };
}

/**
 * Computes packing progress strictly from items currently present in the trip,
 * ignoring orphan IDs left over from removed or deleted gears/consumables.
 */
export function getTripPackingSummary(
    trip: Pick<Trip, 'gears' | 'wornGears' | 'consumables' | 'packing'>,
    gearMap: Record<string, Gear>,
    packingOverride?: TripPacking,
): TripPackingSummary {
    const packing = packingOverride ?? trip.packing;
    const gears = summarizeTripGears(trip.gears, gearMap, packing?.gears);
    const consumables = summarizeConsumables(
        trip.consumables,
        packing?.consumables,
    );
    const wornGears = summarizeTripGears(
        trip.wornGears,
        gearMap,
        packing?.wornGears,
    );

    const totalCount = gears.total + consumables.total + wornGears.total;
    const packedCount = gears.packed + consumables.packed + wornGears.packed;
    const remainingCount = Math.max(0, totalCount - packedCount);
    const percentage =
        totalCount === 0 ? 0 : Math.round((packedCount / totalCount) * 100);

    return {
        totalCount,
        packedCount,
        remainingCount,
        percentage,
        isEmpty: totalCount === 0,
        isStarted: packedCount > 0,
        isComplete: totalCount > 0 && packedCount === totalCount,
        sections: {
            gears,
            consumables,
            wornGears,
        },
    };
}

/**
 * Determines how the packing entry card should render on the trip page:
 * - hidden: trip has 0 items
 * - button: not started yet (0%), or trip is already in the past
 * - complete: ongoing/upcoming/dateless trip with 100% packed
 * - progress: ongoing/upcoming/dateless trip with 1%-99% packed
 */
export function getPackingCardDisplayMode(
    summary: TripPackingSummary,
    isPast: boolean,
): PackingCardDisplayMode {
    if (summary.isEmpty) {
        return 'hidden';
    }
    if (!summary.isStarted || isPast) {
        return 'button';
    }
    if (summary.isComplete) {
        return 'complete';
    }
    return 'progress';
}

export default {
    formatLocalDateString,
    isTripPast,
    isItemPacked,
    getTripPackingSummary,
    getPackingCardDisplayMode,
};
