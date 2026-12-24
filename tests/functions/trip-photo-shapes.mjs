// outlines of tagged items. Usage: npm run test:functions (starts the emulators)
// Needs the real model: npm --prefix functions-vision run models
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

const require = createRequire(
    new URL('../../functions-vision/package.json', import.meta.url),
);
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const sharp = require('sharp');

// refuse to run against a real project
assert.ok(
    process.env.FIRESTORE_EMULATOR_HOST &&
        process.env.FIREBASE_STORAGE_EMULATOR_HOST,
    'Emulators not set',
);
initializeApp({
    projectId: 'demo-everygram',
    storageBucket: 'everygram.appspot.com',
});
const ref = getFirestore().doc('tripPhoto/shapes1_0');

const tag = (id, itemId, x, y) => ({ id, type: 'gear', itemId, x, y });
const BAG = tag('bag', 'g1', 0.3, 0.5);
const POLE = tag('pole', 'g2', 0.75, 0.5);

const read = async () => (await ref.get()).data();
const waitFor = async (check) => {
    let value;
    for (let i = 0; i < 120; i++) {
        value = await read();
        if (check(value.shapes ?? {})) return value;
        await sleep(500);
    }
    assert.fail(`timeout, last value: ${JSON.stringify(value)}`);
};
const getArea = (outline) => {
    let area = 0;
    for (let i = 0; i < outline.length; i += 2) {
        const nextX = outline[(i + 2) % outline.length];
        const nextY = outline[(i + 3) % outline.length];
        area += (outline[i] * nextY - nextX * outline[i + 1]) / 2;
    }
    return area;
};
const assertNear = (actual, expected) =>
    actual.forEach((value, i) =>
        assert.ok(Math.abs(value - expected[i]) < 0.03, `${actual}`),
    );

describe('shapes of trip photo tags', { timeout: 300_000 }, () => {
    before(async () => {
        // a bag, and a pole at an angle
        const image = await sharp(
            Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
                <rect width="800" height="600" fill="#8a9a6b"/>
                <rect x="120" y="180" width="240" height="240" fill="#c0392b"/>
                <path d="M500 420 L700 180" stroke="#1b2a49" stroke-width="28"/>
            </svg>`),
        )
            .webp()
            .toBuffer();
        await getStorage()
            .bucket()
            .file('trip/shapes1/photo-lg')
            .save(image, { contentType: 'image/webp' });
        const file = {
            url: 'u',
            fileName: 'photo-lg',
            width: 800,
            height: 600,
        };
        await ref.set({
            ownerUid: 'shape-owner',
            tripId: 'shapes1',
            order: 0,
            image: file,
            thumbnail: file,
            tags: [BAG, POLE, { id: 'broken' }],
            gearIds: ['g1', 'g2'],
        });
    });

    test('finds the outline and the box of every valid tag', async () => {
        const { shapes, tags } = await waitFor((s) => s.bag && s.pole);
        assert.deepEqual(Object.keys(shapes).sort(), ['bag', 'pole']);
        assert.equal(tags.length, 3); // never changed
        const { bag, pole } = shapes;
        assert.deepEqual([bag.x, bag.y], [BAG.x, BAG.y]);
        assertNear(bag.box, [0.15, 0.3, 0.45, 0.7]);
        assertNear([getArea(bag.outline)], [0.12]);
        assert.ok(bag.score > 0.8 && bag.score <= 1, `score ${bag.score}`);
        assertNear(pole.box, [0.61, 0.28, 0.89, 0.72]);
        // much smaller than its box
        assertNear([getArea(pole.outline)], [0.018]);
    });

    test('a moved tag gets a new shape, a removed one loses it', async () => {
        const moved = { ...BAG, x: 0.25, y: 0.4 };
        await ref.update({ tags: [moved] });
        const { shapes } = await waitFor((s) => s.bag?.x === 0.25 && !s.pole);
        assert.deepEqual(Object.keys(shapes), ['bag']);
        assertNear(shapes.bag.box, [0.15, 0.3, 0.45, 0.7]);

        await ref.update({ tags: [] });
        await waitFor((s) => !Object.keys(s).length);
    });

    test('nothing is written without tags to compute', async () => {
        await sleep(3000);
        const { updateTime } = await ref.get();
        await ref.update({ order: 1 });
        const written = await ref.get();
        assert.ok(!written.updateTime.isEqual(updateTime));
        await sleep(5000);
        assert.ok((await ref.get()).updateTime.isEqual(written.updateTime));
    });

    test('a photo without its file is left alone', async () => {
        const other = getFirestore().doc('tripPhoto/shapes1_1');
        await other.set({
            tripId: 'shapes1',
            image: { fileName: 'gone' },
            tags: [BAG],
        });
        await sleep(5000);
        assert.equal((await other.get()).data().shapes, undefined);
    });
});
