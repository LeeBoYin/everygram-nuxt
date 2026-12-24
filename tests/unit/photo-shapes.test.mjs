import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    MODEL,
    getValidTags,
    hasMissingShapes,
    hasOutdatedShapes,
    pickCurrentShapes,
} from '../../functions-vision/src/shapes.ts';

const tag = (id, x = 0.5) => ({ id, type: 'gear', itemId: 'g', x, y: 0.25 });
const shape = (x = 0.5) => ({ x, y: 0.25, score: 1, model: MODEL });

test('getValidTags drops malformed and repeated tags', () => {
    const valid = [tag('a'), tag('b', 0), tag('c', 1)];
    assert.deepEqual(
        getValidTags({
            tags: [
                ...valid,
                tag('a', 0.1),
                tag('outside', 1.5),
                tag('nan', NaN),
                tag('__proto__'),
                tag('a.b'),
                { id: 'broken' },
                null,
            ],
        }),
        valid,
    );
    assert.deepEqual(getValidTags({}), []);
    assert.deepEqual(getValidTags({ tags: 'x' }), []);
    const many = Array.from({ length: 30 }, (_, i) => tag(`t${i}`));
    assert.equal(getValidTags({ tags: many }).length, 20);
});

test('a new, moved or older shape is missing', () => {
    const tags = [tag('a')];
    assert.equal(hasMissingShapes({ tags }), true);
    assert.equal(hasMissingShapes({ tags, shapes: { a: shape() } }), false);
    assert.equal(hasMissingShapes({ tags, shapes: { a: shape(0.6) } }), true);
    assert.equal(
        hasMissingShapes({
            tags,
            shapes: { a: { ...shape(), model: 'old' } },
        }),
        true,
    );
    assert.equal(hasMissingShapes({ tags: [] }), false);
});

test('shapes of removed or moved tags are outdated', () => {
    const shapes = { a: shape(), b: shape() };
    assert.equal(
        hasOutdatedShapes({ tags: [tag('a'), tag('b')], shapes }),
        false,
    );
    assert.equal(hasOutdatedShapes({ tags: [tag('a')], shapes }), true);
    assert.equal(
        hasOutdatedShapes({ tags: [tag('a'), tag('b', 0.1)], shapes }),
        true,
    );
    assert.equal(hasOutdatedShapes({ tags: [] }), false);
});

test('pickCurrentShapes never stores the shape of a tag that changed meanwhile', () => {
    const found = { a: shape(), moved: shape(), removed: shape() };
    const stored = { a: { ...shape(), score: 0.1 }, moved: shape(0.9) };
    assert.deepEqual(
        pickCurrentShapes(
            { tags: [tag('a'), tag('moved', 0.9), tag('new')] },
            found,
            stored,
        ),
        { a: shape(), moved: shape(0.9) },
    );
    assert.deepEqual(pickCurrentShapes({ tags: [tag('a')] }, undefined), {});
});
