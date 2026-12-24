import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    getBox,
    getGridSize,
    getOutline,
    getSimilarity,
    hasPoint,
    keepPartAt,
    toMask,
} from '../../functions-vision/src/outline.ts';

/** `#` is inside the item */
const mask = (...rows) => ({
    width: rows[0].length,
    height: rows.length,
    data: Uint8Array.from(rows.join(''), (c) => (c === '#' ? 1 : 0)),
});
const fill = (size, isInside) => ({
    width: size,
    height: size,
    data: Uint8Array.from({ length: size * size }, (_, i) =>
        isInside(i % size, Math.floor(i / size)) ? 1 : 0,
    ),
});

test('getGridSize keeps the ratio of the photo', () => {
    assert.deepEqual(getGridSize({ width: 1600, height: 1200 }), {
        width: 384,
        height: 288,
    });
    assert.deepEqual(getGridSize({ width: 1, height: 5000 }), {
        width: 1,
        height: 384,
    });
});

test('toMask only reads the part with the photo', () => {
    // the photo is the upper half, the item its right half
    const data = Float32Array.from({ length: 64 }, (_, i) =>
        i < 32 && i % 8 >= 4 ? 5 : -5,
    );
    const result = toMask(
        { data, width: 8, height: 8, used: { width: 8, height: 4 } },
        { width: 4, height: 2 },
    );
    assert.deepEqual([...result.data], [0, 0, 1, 1, 0, 0, 1, 1]);
});

test('keepPartAt drops the parts that are not connected', () => {
    const result = keepPartAt(mask('##..#', '##..#'), { x: 0.1, y: 0.1 });
    assert.deepEqual(result, mask('##...', '##...'));
    // diagonal pixels don't touch
    assert.deepEqual(
        keepPartAt(mask('#.', '.#'), { x: 0.1, y: 0.1 }),
        mask('#.', '..'),
    );
});

test('keepPartAt accepts a point just outside, on the edge of the photo too', () => {
    const item = fill(40, (x) => x >= 35);
    assert.deepEqual(keepPartAt(item, { x: 0.8, y: 1 }), item);
    assert.equal(getBox(keepPartAt(item, { x: 0.2, y: 0.5 })), undefined);
});

test('hasPoint and getSimilarity', () => {
    const item = mask('##..', '##..');
    assert.equal(hasPoint(item, { x: 0.3, y: 1 }), true);
    assert.equal(hasPoint(item, { x: 1, y: 0 }), false);
    assert.equal(getSimilarity(item, item), 1);
    assert.equal(getSimilarity(item, mask('#...', '#...')), 0.5);
    assert.equal(getSimilarity(mask('..'), mask('..')), 0);
});

test('getOutline of a rectangle is its 4 corners', () => {
    const item = fill(10, (x, y) => x >= 2 && x < 7 && y >= 1 && y < 9);
    assert.deepEqual(getBox(item), [0.2, 0.1, 0.7, 0.9]);
    assert.deepEqual(
        getOutline(item),
        [0.2, 0.1, 0.7, 0.1, 0.7, 0.9, 0.2, 0.9],
    );
});

test('getOutline follows an item at an angle, unlike its box', () => {
    // a pole from corner to corner
    const pole = fill(384, (x, y) => Math.abs(x - y) < 12);
    const outline = getOutline(pole);
    assert.ok(outline.length / 2 <= 8, `${outline.length / 2} vertices`);
    let area = 0;
    for (let i = 0; i < outline.length; i += 2) {
        const nextX = outline[(i + 2) % outline.length];
        const nextY = outline[(i + 3) % outline.length];
        area += (outline[i] * nextY - nextX * outline[i + 1]) / 2;
    }
    const pixels = pole.data.reduce((sum, value) => sum + value, 0);
    assert.ok(Math.abs(area - pixels / 384 ** 2) < 0.01, `area ${area}`);
    assert.deepEqual(getBox(pole), [0, 0, 1, 1]);
});

test('getOutline has a limited size', () => {
    const comb = fill(384, (x, y) => y < 20 || x % 6 < 3);
    const outline = getOutline(comb);
    assert.ok(outline.length <= 200);
    assert.ok(outline.every((value) => value >= 0 && value <= 1));
});

test('getOutline of nothing', () => {
    assert.equal(getOutline(mask('...', '...')), undefined);
});
