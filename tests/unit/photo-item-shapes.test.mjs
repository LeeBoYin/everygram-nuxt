import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
    findTagAt,
    getCurrentShape,
    getItemCrop,
    getOutline,
    toPolygonPoints,
} from '../../utils/photo-shapes.ts';

const IMAGE = { width: 400, height: 200 };
const rect = (left, top, right, bottom, score = 0.98) => ({
    score,
    box: [left, top, right, bottom],
    outline: [left, top, right, top, right, bottom, left, bottom],
});
const tag = (id, x, y, shape) => ({ id, x, y, shape });
const findId = (x, y, tags, options) =>
    findTagAt({ x, y }, tags, IMAGE, options)?.id;

test('getCurrentShape leaves out the shape of a moved tag', () => {
    const shapes = { a: { x: 0.5, y: 0.5, model: 'm', ...rect(0, 0, 1, 1) } };
    assert.deepEqual(
        getCurrentShape({ id: 'a', x: 0.5, y: 0.5 }, shapes),
        rect(0, 0, 1, 1),
    );
    assert.equal(
        getCurrentShape({ id: 'a', x: 0.6, y: 0.5 }, shapes),
        undefined,
    );
    assert.equal(
        getCurrentShape({ id: 'b', x: 0.5, y: 0.5 }, shapes),
        undefined,
    );
    assert.equal(
        getCurrentShape({ id: 'a', x: 0, y: 0 }, undefined),
        undefined,
    );
});

test('getOutline needs a certain result', () => {
    assert.ok(getOutline(rect(0, 0, 1, 1, 0.96)));
    assert.equal(getOutline(rect(0, 0, 1, 1, 0.95)), undefined);
    assert.equal(getOutline({ score: 0.99 }), undefined);
    assert.equal(getOutline(undefined), undefined);
});

test('toPolygonPoints is in pixels', () => {
    assert.equal(
        toPolygonPoints([0, 0, 0.5, 0, 0.5, 0.25], IMAGE),
        '0.0,0.0 200.0,0.0 200.0,50.0',
    );
});

describe('findTagAt', () => {
    const large = tag('large', 0.2, 0.2, rect(0.1, 0.1, 0.9, 0.9));
    const small = tag('small', 0.5, 0.5, rect(0.4, 0.4, 0.6, 0.6));

    test('finds the smallest item, in any order', () => {
        assert.equal(findId(180, 90, [large, small]), 'small');
        assert.equal(findId(180, 90, [small, large]), 'small');
        assert.equal(findId(300, 150, [large, small]), 'large');
        assert.equal(findId(10, 10, [large, small]), undefined);
    });

    test('follows the outline, not its box', () => {
        const pole = tag('pole', 0.5, 0.5, {
            score: 0.98,
            box: [0, 0, 1, 1],
            outline: [0, 0, 0.1, 0, 1, 1, 0.9, 1],
        });
        assert.equal(findId(60, 20, [pole]), 'pole');
        assert.equal(findId(350, 20, [pole]), undefined);
    });

    test('an outline comes before a smaller box', () => {
        const box = tag('box', 0.1, 0.1, rect(0.4, 0.4, 0.6, 0.6, 0.85));
        assert.equal(findId(200, 100, [box]), 'box');
        assert.equal(findId(200, 100, [large, box]), 'large');
    });

    test('an uncertain item is only found at its dot', () => {
        const uncertain = tag('a', 0.5, 0.5, rect(0.1, 0.1, 0.9, 0.9, 0.5));
        assert.equal(findId(205, 103, [uncertain]), 'a');
        assert.equal(findId(240, 100, [uncertain]), undefined);
        // the dot also comes before the item below it
        assert.equal(findId(205, 103, [uncertain, large]), 'a');
    });

    test('the tolerance accepts points around items and dots', () => {
        const options = { tolerance: 16 };
        assert.equal(findId(250, 100, [small]), undefined);
        assert.equal(findId(250, 100, [small], options), 'small');
        assert.equal(findId(262, 100, [small], options), undefined);
        assert.equal(findId(222, 100, [tag('a', 0.5, 0.5)], options), 'a');
    });
});

describe('getItemCrop', () => {
    test('is centered on the item, with a margin', () => {
        const crop = getItemCrop(
            [tag('a', 0.5, 0.5, rect(0.4, 0.3, 0.6, 0.7))],
            IMAGE,
        );
        assert.deepEqual(crop, { left: 148, top: 48, width: 104, height: 104 });
    });

    test('stays inside the photo', () => {
        assert.deepEqual(
            getItemCrop([tag('a', 0.02, 0.02, rect(0, 0, 0.2, 0.4))], IMAGE),
            { left: 0, top: 0, width: 104, height: 104 },
        );
        // larger than the photo allows
        assert.deepEqual(
            getItemCrop([tag('a', 0.5, 0.5, rect(0, 0, 1, 1))], IMAGE),
            { left: 100, top: 0, width: 200, height: 200 },
        );
    });

    test('does not zoom in too far', () => {
        const crop = getItemCrop(
            [tag('a', 0.5, 0.5, rect(0.49, 0.49, 0.51, 0.51))],
            IMAGE,
        );
        assert.equal(crop.width, 50);
    });

    test('is around the dot without a certain shape', () => {
        const expected = { left: 150, top: 50, width: 100, height: 100 };
        assert.deepEqual(getItemCrop([tag('a', 0.5, 0.5)], IMAGE), expected);
        assert.deepEqual(
            getItemCrop([tag('a', 0.5, 0.5, rect(0, 0, 1, 1, 0.7))], IMAGE),
            expected,
        );
    });

    test('takes the most certain of several tags', () => {
        const crop = getItemCrop(
            [
                tag('a', 0.1, 0.1),
                tag('b', 0.2, 0.5, rect(0.1, 0.3, 0.3, 0.7, 0.85)),
                tag('c', 0.8, 0.5, rect(0.7, 0.3, 0.9, 0.7, 0.97)),
            ],
            IMAGE,
        );
        assert.equal(Math.round(crop.left + crop.width / 2), 320);
        assert.equal(getItemCrop([], IMAGE), undefined);
    });
});
