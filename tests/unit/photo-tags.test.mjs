import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
    getContainedRect,
    getFreeSlots,
    layoutTagLabels,
    toTagFields,
    toTagPosition,
} from '../../utils/photo-tags.ts';

const IMAGE = { width: 400, height: 300 };
const label = (id, x, y) => ({ id, x, y, width: 100, height: 28 });
const toRect = ({ left, top }) => ({
    left,
    top,
    right: left + 100,
    bottom: top + 28,
});
const isOverlapping = (a, b) =>
    a.left < b.right &&
    b.left < a.right &&
    a.top < b.bottom &&
    b.top < a.bottom;

test('getContainedRect centers the image and keeps its ratio', () => {
    assert.deepEqual(
        getContainedRect({ width: 400, height: 800 }, { width: 4, height: 3 }),
        { left: 0, top: 250, width: 400, height: 300 },
    );
    assert.deepEqual(
        getContainedRect({ width: 800, height: 300 }, { width: 4, height: 3 }),
        { left: 200, top: 0, width: 400, height: 300 },
    );
    assert.equal(getContainedRect({ width: 0, height: 0 }, IMAGE).width, 0);
});

test('toTagPosition is relative, rounded and inside the image', () => {
    assert.deepEqual(toTagPosition({ x: 100, y: 100 }, IMAGE), {
        x: 0.25,
        y: 0.3333,
    });
    assert.deepEqual(toTagPosition({ x: -5, y: 999 }, IMAGE), { x: 0, y: 1 });
});

describe('layoutTagLabels', () => {
    test('also avoids the dots of tags without a label', () => {
        const tag = label('a', 0.5, 0.5);
        const other = { x: 0.6, y: 0.5 };
        const { a } = layoutTagLabels([tag], IMAGE, [tag, other]);
        assert.ok(a.left + tag.width <= other.x * IMAGE.width);
    });

    test('is on the right by default, and on the left at the right edge', () => {
        const result = layoutTagLabels(
            [label('a', 0.2, 0.2), label('b', 0.95, 0.8)],
            IMAGE,
        );
        assert.ok(result.a.left > 0.2 * 400);
        assert.ok(result.b.left + 100 < 0.95 * 400);
    });

    test('stays inside the image at every corner', () => {
        for (const x of [0, 1]) {
            for (const y of [0, 1]) {
                const { a } = layoutTagLabels([label('a', x, y)], IMAGE);
                assert.ok(a.left >= 0 && a.left + 100 <= 400);
                assert.ok(a.top >= 0 && a.top + 28 <= 300);
            }
        }
    });

    test('labels of close tags do not overlap', () => {
        const tags = [
            label('a', 0.5, 0.5),
            label('b', 0.52, 0.51),
            label('c', 0.48, 0.53),
        ];
        const rects = Object.values(layoutTagLabels(tags, IMAGE)).map(toRect);
        for (const [i, a] of rects.entries()) {
            for (const b of rects.slice(i + 1)) {
                assert.ok(!isOverlapping(a, b), JSON.stringify([a, b]));
            }
        }
    });

    test('does not depend on the order of the tags', () => {
        const tags = [label('a', 0.5, 0.5), label('b', 0.5, 0.5)];
        assert.deepEqual(
            layoutTagLabels(tags, IMAGE),
            layoutTagLabels([...tags].reverse(), IMAGE),
        );
    });
});

test('toTagFields lists every gear once, without consumables', () => {
    const tags = [
        { id: '1', type: 'gear', itemId: 'g1' },
        { id: '2', type: 'gear', itemId: 'g1' },
        { id: '3', type: 'consumable', itemId: 'c1' },
    ];
    assert.deepEqual(toTagFields(tags), { tags, gearIds: ['g1'] });
});

test('getFreeSlots leaves out the used ones', () => {
    assert.deepEqual(getFreeSlots('t', ['t_1'], 3), ['t_0', 't_2']);
    assert.deepEqual(getFreeSlots('t', ['t_0', 't_1', 't_2'], 3), []);
});
