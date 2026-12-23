import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldRegenerateTripOgImage } from '../../functions/src/utils/trip-og-image-trigger.ts';

const baseShare = () => ({
    title: 'Nanhu 4D3N',
    description: 'Initial notes',
    dateMode: 'multi',
    startDate: '2026-05-01',
    endDate: '2026-05-04',
    locale: 'zh-tw',
    owner: {
        displayName: 'Alice',
        photoURL: 'https://example.com/a.jpg',
    },
    gears: {
        g1: {
            id: 'g1',
            name: 'Tent',
            category: 'shelter',
            weight: 800,
            quantity: 1,
        },
        g2: {
            id: 'g2',
            name: 'Pack',
            category: 'packs',
            weight: 600,
            quantity: 1,
        },
    },
    wornGears: {
        w1: {
            id: 'w1',
            name: 'Shoes',
            category: 'clothing',
            weight: 700,
            quantity: 1,
        },
    },
    consumables: {
        c1: {
            id: 'c1',
            name: 'Water',
            category: 'drinks',
            weight: 1000,
            quantity: 1,
        },
    },
    baseWeight: 1400,
    consumablesWeight: 1000,
    packWeight: 2400,
    wornWeight: 700,
});

test('regenerates on first publish and skips on delete', () => {
    assert.equal(shouldRegenerateTripOgImage(undefined, baseShare()), true);
    assert.equal(shouldRegenerateTripOgImage(baseShare(), undefined), false);
});

test('skips when only non-rendered fields change', () => {
    const prev = baseShare();
    const next = {
        ...baseShare(),
        description: 'Updated markdown description',
        dateMode: 'single',
        startDate: '2026-06-01',
        endDate: '2026-06-01',
        bannerImage: {
            url: 'https://example.com/banner.jpg',
            fileName: 'b.jpg',
        },
        gears: {
            ...baseShare().gears,
            g1: { ...baseShare().gears.g1, name: 'Renamed Tent' },
        },
    };
    assert.equal(shouldRegenerateTripOgImage(prev, next), false);
});

test('regenerates when title, locale, or owner changes', () => {
    const prev = baseShare();
    assert.equal(
        shouldRegenerateTripOgImage(prev, {
            ...baseShare(),
            title: 'New Title',
        }),
        true,
    );
    assert.equal(
        shouldRegenerateTripOgImage(prev, { ...baseShare(), locale: 'en' }),
        true,
    );
    assert.equal(
        shouldRegenerateTripOgImage(prev, {
            ...baseShare(),
            owner: { ...prev.owner, displayName: 'Bob' },
        }),
        true,
    );
    assert.equal(
        shouldRegenerateTripOgImage(prev, {
            ...baseShare(),
            owner: { ...prev.owner, photoURL: 'https://example.com/b.jpg' },
        }),
        true,
    );
});

test('regenerates when base/consumables/worn breakdown changes even with same packWeight', () => {
    const prev = baseShare();
    // Swap 200g from consumables to baseWeight: packWeight stays 2400
    const swappedBaseConsumables = {
        ...baseShare(),
        gears: {
            ...baseShare().gears,
            g1: { ...baseShare().gears.g1, weight: 1000 },
        },
        baseWeight: 1600,
        consumablesWeight: 800,
        packWeight: 2400,
    };
    assert.equal(
        shouldRegenerateTripOgImage(prev, swappedBaseConsumables),
        true,
    );

    // Move gear category with identical baseWeight and packWeight
    const recategorized = {
        ...baseShare(),
        gears: {
            ...baseShare().gears,
            g1: { ...baseShare().gears.g1, category: 'sleeping' },
        },
    };
    assert.equal(shouldRegenerateTripOgImage(prev, recategorized), true);

    // Worn weight changed (packWeight unchanged)
    const wornChanged = {
        ...baseShare(),
        wornWeight: 900,
    };
    assert.equal(shouldRegenerateTripOgImage(prev, wornChanged), true);

    // Worn gears removed (even if weight were 0)
    const wornRemoved = {
        ...baseShare(),
        wornGears: {},
        wornWeight: 0,
    };
    assert.equal(shouldRegenerateTripOgImage(prev, wornRemoved), true);
});

test('regenerates when a shown category is renamed or recolored only', () => {
    const packs = { id: 'packs', icon: 'backpack', color: '#7C909B' };
    const clothing = { id: 'clothing', icon: 'apparel', color: '#C78954' };
    const share = (...gearCategories) => ({ ...baseShare(), gearCategories });
    const before = share(packs, clothing);
    const isRegenerated = (after) => shouldRegenerateTripOgImage(before, after);

    assert.equal(
        isRegenerated(share({ ...packs, name: 'Bags' }, clothing)),
        true,
    );
    assert.equal(
        isRegenerated(share({ ...packs, color: '#3F8580' }, clothing)),
        true,
    );
    // icons and the order are not in the image, neither are worn gears
    assert.equal(isRegenerated(share(packs, clothing)), false);
    assert.equal(isRegenerated(share(clothing, packs)), false);
    assert.equal(
        isRegenerated(share({ ...packs, icon: 'luggage' }, clothing)),
        false,
    );
    assert.equal(
        isRegenerated(share(packs, { ...clothing, name: 'Wear' })),
        false,
    );
});
