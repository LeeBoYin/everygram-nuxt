type TripShareLike = Partial<TripShare> | Record<string, any> | undefined;

type OgImageSignature = {
    title: string;
    locale: string;
    ownerDisplayName: string;
    ownerPhotoURL: string;
    baseWeight: number;
    consumablesWeight: number;
    packWeight: number;
    wornWeight: number;
    hasWornGears: boolean;
    gearCategoryWeights: Record<string, number>;
};

const round1 = (value: number) => Math.round(value * 10) / 10;

const getGearCategoryWeights = (
    gears: Record<string, GearWithQuantity> | undefined,
): Record<string, number> => {
    const weights: Record<string, number> = {};
    if (!gears || typeof gears !== 'object') {
        return weights;
    }
    for (const gear of Object.values(gears)) {
        if (!gear || typeof gear !== 'object') {
            continue;
        }
        const category =
            typeof gear.category === 'string' && gear.category
                ? gear.category
                : 'others';
        const itemWeight = (+gear.weight || 0) * (gear.quantity || 1);
        weights[category] = round1((weights[category] || 0) + itemWeight);
    }
    return weights;
};

const areCategoryWeightsEqual = (
    a: Record<string, number>,
    b: Record<string, number>,
): boolean => {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) {
        return false;
    }
    return keysA.every((key) => a[key] === b[key]);
};

// Captures every visual input rendered by `pages/trip-og-image/[id].vue`
// (and its child `TripWeightInfo` / `WeightBarChart`).
export const getTripOgImageSignature = (
    tripShare: TripShareLike,
): OgImageSignature => {
    const owner =
        tripShare?.owner && typeof tripShare.owner === 'object'
            ? tripShare.owner
            : {};
    const wornGears =
        tripShare?.wornGears && typeof tripShare.wornGears === 'object'
            ? tripShare.wornGears
            : {};

    return {
        title: typeof tripShare?.title === 'string' ? tripShare.title : '',
        locale: typeof tripShare?.locale === 'string' ? tripShare.locale : '',
        ownerDisplayName:
            typeof owner.displayName === 'string' ? owner.displayName : '',
        ownerPhotoURL: typeof owner.photoURL === 'string' ? owner.photoURL : '',
        baseWeight: Number(tripShare?.baseWeight) || 0,
        consumablesWeight: Number(tripShare?.consumablesWeight) || 0,
        packWeight: Number(tripShare?.packWeight) || 0,
        wornWeight: Number(tripShare?.wornWeight) || 0,
        hasWornGears: Object.keys(wornGears).length > 0,
        gearCategoryWeights: getGearCategoryWeights(tripShare?.gears),
    };
};

export const shouldRegenerateTripOgImage = (
    oldTripShare: TripShareLike,
    newTripShare: TripShareLike,
): boolean => {
    if (!newTripShare) {
        return false;
    }
    if (!oldTripShare) {
        return true;
    }
    const prev = getTripOgImageSignature(oldTripShare);
    const next = getTripOgImageSignature(newTripShare);
    return (
        prev.title !== next.title ||
        prev.locale !== next.locale ||
        prev.ownerDisplayName !== next.ownerDisplayName ||
        prev.ownerPhotoURL !== next.ownerPhotoURL ||
        prev.baseWeight !== next.baseWeight ||
        prev.consumablesWeight !== next.consumablesWeight ||
        prev.packWeight !== next.packWeight ||
        prev.wornWeight !== next.wornWeight ||
        prev.hasWornGears !== next.hasWornGears ||
        !areCategoryWeightsEqual(
            prev.gearCategoryWeights,
            next.gearCategoryWeights,
        )
    );
};
