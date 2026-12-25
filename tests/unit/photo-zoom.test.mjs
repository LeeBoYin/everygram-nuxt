import assert from 'node:assert/strict';
import { test } from 'node:test';
import { zoomRect } from '../../utils/photo-zoom.ts';

const box = { width: 400, height: 800 };
const base = { width: 400, height: 300 };
const rect = { left: 0, top: 250, ...base };

test('zoomRect keeps the point between the fingers', () => {
    const point = { x: 100, y: 400 };
    const zoomed = zoomRect(
        rect,
        { base, box },
        { scale: 3, from: point, to: point },
    );
    assert.equal(zoomed.width, 1200);
    assert.equal((point.x - zoomed.left) / zoomed.width, 0.25);
    assert.equal((point.y - zoomed.top) / zoomed.height, 0.5);
});

test('zoomRect leaves no gap, and centers what is smaller than the box', () => {
    const zoomed = zoomRect(
        rect,
        { base, box },
        { scale: 2, from: { x: 0, y: 400 }, to: { x: 300, y: 700 } },
    );
    assert.equal(zoomed.left, 0);
    assert.equal(zoomed.top, 100); // 600 high, in the middle
    assert.deepEqual(
        zoomRect(
            zoomed,
            { base, box },
            { scale: 1, from: { x: 9, y: 9 }, to: { x: 99, y: 99 } },
        ),
        rect,
    );
});
