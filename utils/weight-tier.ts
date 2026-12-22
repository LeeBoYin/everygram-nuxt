export type BaseWeightTierKey = 'sul' | 'ul' | 'lw';

export interface BaseWeightTier {
    key: BaseWeightTierKey;
    shortLabel: 'SUL' | 'UL' | 'LW';
    label: string;
    maxGrams: number;
}

export const BASE_WEIGHT_TIERS: readonly BaseWeightTier[] = [
    { key: 'sul', shortLabel: 'SUL', label: 'Super Ultralight', maxGrams: 2270 },
    { key: 'ul', shortLabel: 'UL', label: 'Ultralight', maxGrams: 4500 },
    { key: 'lw', shortLabel: 'LW', label: 'Lightweight', maxGrams: 9000 },
];

/**
 * Classifies a multi-day trip's base weight (in grams) according to
 * ultralight backpacking conventions.
 * - Requires at least 2 trip days so day hikes are not misclassified.
 * - Returns null for empty base weight (<= 0) or traditional (> 9 kg).
 */
export function getBaseWeightTier(
    baseWeightGrams: number,
    tripDays: number,
): BaseWeightTier | null {
    if (tripDays < 2 || baseWeightGrams <= 0) {
        return null;
    }
    for (const tier of BASE_WEIGHT_TIERS) {
        if (baseWeightGrams <= tier.maxGrams) {
            return tier;
        }
    }
    return null;
}

export default {
    BASE_WEIGHT_TIERS,
    getBaseWeightTier,
};
