import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { renderTripOgImage } from '../../functions/lib/utils/render-trip-og-image.js';

const require = createRequire(import.meta.url);
const sharp = require('../../functions/node_modules/sharp');

const baseTripShare = (overrides = {}) => ({
    title: 'Nanhu Mountain 4D3N',
    locale: 'en',
    owner: {
        displayName: 'Alice',
        photoURL: 'https://example.com/avatar.jpg',
    },
    gears: {
        g1: {
            id: 'g1',
            name: 'Tent',
            category: 'shelter',
            weight: 850,
            quantity: 1,
        },
        g2: {
            id: 'g2',
            name: 'Backpack',
            category: 'packs',
            weight: 650,
            quantity: 1,
        },
        g3: {
            id: 'g3',
            name: 'Sleeping Bag',
            category: 'sleeping',
            weight: 550,
            quantity: 1,
        },
    },
    wornGears: {
        w1: {
            id: 'w1',
            name: 'Trail Runners',
            category: 'clothing',
            weight: 620,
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
    baseWeight: 2050,
    consumablesWeight: 1000,
    packWeight: 3050,
    wornWeight: 620,
    ...overrides,
});

const assertValidOgJpeg = async (buffer) => {
    assert.ok(Buffer.isBuffer(buffer), 'output should be a Buffer');
    assert.ok(buffer.length > 5000, 'JPEG buffer should not be empty');
    // JPEG magic bytes: FF D8 FF
    assert.equal(buffer[0], 0xff);
    assert.equal(buffer[1], 0xd8);
    assert.equal(buffer[2], 0xff);

    const meta = await sharp(buffer).metadata();
    assert.equal(meta.format, 'jpeg');
    assert.equal(meta.width, 1200);
    assert.equal(meta.height, 630);
};

test('renders 1200x630 JPEG for English trip share', async () => {
    const buf = await renderTripOgImage(baseTripShare({ locale: 'en' }), {
        fetchExternalAssets: false,
    });
    await assertValidOgJpeg(buf);
});

test('renders 1200x630 JPEG for zh-tw and ja locales', async () => {
    const zhBuf = await renderTripOgImage(
        baseTripShare({
            locale: 'zh-tw',
            title: '南湖大山四天三夜',
            owner: { displayName: '王小明' },
        }),
        { fetchExternalAssets: false },
    );
    await assertValidOgJpeg(zhBuf);

    const jaBuf = await renderTripOgImage(
        baseTripShare({
            locale: 'ja',
            title: '北アルプス縦走 3泊4日',
            owner: { displayName: '田中' },
        }),
        { fetchExternalAssets: false },
    );
    await assertValidOgJpeg(jaBuf);
});

test('handles empty gears, no wornGears, missing owner, and all 11 categories', async () => {
    const emptyBuf = await renderTripOgImage(
        {
            title: '',
            locale: 'unknown-locale',
            gears: {},
            wornGears: {},
            consumables: {},
        },
        { fetchExternalAssets: false },
    );
    await assertValidOgJpeg(emptyBuf);

    const categories = [
        'packs',
        'clothing',
        'shelter',
        'sleeping',
        'electronics',
        'photography',
        'cooking',
        'hydration',
        'tools',
        'accessories',
        'others',
    ];
    const allCategoryGears = Object.fromEntries(
        categories.map((category, idx) => [
            `g${idx}`,
            {
                id: `g${idx}`,
                name: category,
                category,
                weight: (idx + 1) * 100,
                quantity: 1,
            },
        ]),
    );
    const denseBuf = await renderTripOgImage(
        baseTripShare({
            gears: allCategoryGears,
            baseWeight: 6600,
            packWeight: 7600,
        }),
        { fetchExternalAssets: false },
    );
    await assertValidOgJpeg(denseBuf);
});

test('renders custom names and colors, with every category in use', async () => {
    const gearCategories = Array.from({ length: 14 }, (_, i) => ({
        id: `c_${String(i).padStart(20, '0')}`,
        name: `Custom category no${i}`.slice(0, 20),
        icon: 'atr',
        color: '#BD5C45',
    }));
    const gears = Object.fromEntries(
        [...gearCategories.map(({ id }) => id), 'c_deleted'].map(
            (category, i) => [
                `g${i}`,
                { id: `g${i}`, name: 'n', category, weight: 100, quantity: 1 },
            ],
        ),
    );
    const buf = await renderTripOgImage(
        baseTripShare({ gears, gearCategories }),
        { fetchExternalAssets: false },
    );
    await assertValidOgJpeg(buf);
});
