import {
    GEAR_BRANDS,
    normalizeBrandForMatch,
    resolveGearBrandKey,
} from '../../utils/constants/gear-brands.ts';

const normalizeDisplayKey = (value) =>
    value.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Parses explicit manual custom-brand -> built-in brand key mappings from
 * CLI `--map "from=to"` arguments and/or a JSON object `{ [from]: to }`.
 * Throws if any target key is not a valid key in `GEAR_BRANDS`.
 */
export function parseManualMappings(mapArgs = [], mapObject = {}) {
    const rawEntries = [];

    for (const [from, to] of Object.entries(mapObject ?? {})) {
        rawEntries.push([from, to]);
    }

    for (const arg of mapArgs) {
        const eqIndex = arg.indexOf('=');
        if (eqIndex <= 0 || eqIndex === arg.length - 1) {
            throw new Error(
                `Invalid --map value "${arg}". Expected format: "custom name=brand-key"`,
            );
        }
        const from = arg.slice(0, eqIndex).trim();
        const to = arg.slice(eqIndex + 1).trim();
        rawEntries.push([from, to]);
    }

    const byDisplay = new Map();
    const byNormalized = new Map();

    for (const [from, to] of rawEntries) {
        if (typeof from !== 'string' || !from.trim()) {
            throw new Error(`Invalid mapping source: ${JSON.stringify(from)}`);
        }
        if (
            typeof to !== 'string' ||
            !Object.prototype.hasOwnProperty.call(GEAR_BRANDS, to)
        ) {
            throw new Error(
                `Invalid target brand key "${to}" for mapping "${from}". Must exist in GEAR_BRANDS.`,
            );
        }
        byDisplay.set(normalizeDisplayKey(from), to);
        const normalized = normalizeBrandForMatch(from);
        if (normalized) {
            byNormalized.set(normalized, to);
        }
    }

    return { byDisplay, byNormalized };
}

export function resolveWithManualMappings(custom, manualMappings) {
    if (typeof custom !== 'string' || !custom.trim()) {
        return null;
    }
    const displayKey = normalizeDisplayKey(custom);
    const normalizedKey = normalizeBrandForMatch(custom);

    const manualKey =
        manualMappings?.byDisplay?.get(displayKey) ??
        (normalizedKey
            ? manualMappings?.byNormalized?.get(normalizedKey)
            : undefined);
    if (manualKey) {
        return { key: manualKey, source: 'manual' };
    }

    const autoKey = resolveGearBrandKey(custom);
    if (autoKey) {
        return { key: autoKey, source: 'auto' };
    }

    return null;
}

export function findOwnerUid(role) {
    if (!role || typeof role !== 'object') {
        return undefined;
    }
    return Object.entries(role).find(([, value]) => value === 'owner')?.[0];
}

/**
 * Scans gear documents and builds a deterministic migration plan without
 * touching Firestore. Only targets docs that currently have `brand.custom`
 * and no `brand.key`.
 */
export function planCustomBrandMigrations(
    gearDocs,
    manualMappings = parseManualMappings(),
) {
    const migrations = [];
    const groupMap = new Map();
    const unmatchedCounts = new Map();
    let customBrandCount = 0;
    let autoMatchedCount = 0;
    let manualMatchedCount = 0;
    let missingOwnerCount = 0;

    for (const { id, data } of gearDocs) {
        const brand = data?.brand;
        if (!brand || typeof brand !== 'object') {
            continue;
        }
        if (typeof brand.key === 'string' && brand.key.trim()) {
            continue;
        }
        if (typeof brand.custom !== 'string' || !brand.custom.trim()) {
            continue;
        }

        customBrandCount += 1;
        const fromCustom = brand.custom;
        const match = resolveWithManualMappings(fromCustom, manualMappings);

        if (!match) {
            const displayKey = normalizeDisplayKey(fromCustom);
            unmatchedCounts.set(
                displayKey,
                (unmatchedCounts.get(displayKey) ?? 0) + 1,
            );
            continue;
        }

        const ownerUid = findOwnerUid(data.role);
        if (!ownerUid) {
            missingOwnerCount += 1;
        }
        if (match.source === 'manual') {
            manualMatchedCount += 1;
        } else {
            autoMatchedCount += 1;
        }

        migrations.push({
            gearId: id,
            ownerUid,
            fromCustom,
            toKey: match.key,
            source: match.source,
        });

        const normalizedDisplay = normalizeDisplayKey(fromCustom);
        const groupId = `${match.source}::${normalizedDisplay}::${match.key}`;
        const existing = groupMap.get(groupId);
        if (existing) {
            existing.count += 1;
            existing.rawVariants.add(fromCustom);
        } else {
            groupMap.set(groupId, {
                fromDisplay: normalizedDisplay,
                rawVariants: new Set([fromCustom]),
                toKey: match.key,
                toName: GEAR_BRANDS[match.key]?.name ?? match.key,
                source: match.source,
                count: 1,
            });
        }
    }

    const summary = [...groupMap.values()]
        .map((group) => ({
            ...group,
            rawVariants: [...group.rawVariants].sort(),
        }))
        .sort(
            (a, b) =>
                b.count - a.count ||
                a.toKey.localeCompare(b.toKey) ||
                a.fromDisplay.localeCompare(b.fromDisplay),
        );

    const unmatched = [...unmatchedCounts.entries()]
        .map(([custom, count]) => ({ custom, count }))
        .sort((a, b) => b.count - a.count || a.custom.localeCompare(b.custom));

    return {
        migrations,
        summary,
        unmatched,
        stats: {
            totalScanned: gearDocs.length,
            customBrandCount,
            matchedCount: migrations.length,
            autoMatchedCount,
            manualMatchedCount,
            unmatchedCount: customBrandCount - migrations.length,
            missingOwnerCount,
        },
    };
}
