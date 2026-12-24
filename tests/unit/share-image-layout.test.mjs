import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
    LABEL_REACH,
    getCardFrame,
    getCardHeight,
    getDefaultShareLayout,
    getShareTotalWeight,
    isCrossing,
    layoutInside,
    layoutLines,
    layoutList,
    placeLogo,
} from '../../utils/share-image-layout.ts';

const RATIOS = { portrait: 4 / 3, landscape: 3 / 4 };
const spread = (count) =>
    Array.from({ length: count }, (_, i) => ({
        id: `t${i}`,
        x: ((i % 4) + 0.5) / 4,
        y: (Math.floor(i / 4) + 0.5) / Math.ceil(count / 4),
    }));
const cases = {
    'one tag': spread(1),
    '6 tags': spread(6),
    '12 tags': spread(12),
    '20 tags': spread(20),
    'all in a corner': spread(20).map((t) => ({
        ...t,
        x: t.x / 8,
        y: t.y / 8,
    })),
    'all on one point': spread(20).map((t) => ({ ...t, x: 0.5, y: 0.5 })),
};
const overlaps = (a, b) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const [name, anchors] of Object.entries(cases)) {
    for (const [shape, ratio] of Object.entries(RATIOS)) {
        for (const format of ['story', 'post']) {
            const { content } = getCardFrame(format, true);
            describe(`${format}, ${shape}, ${name}`, () => {
                test('lines: inside, not overlapping, not crossing', () => {
                    const { labels } = layoutLines(anchors, ratio, content);
                    assert.equal(labels.length, anchors.length);
                    const reach = LABEL_REACH.above + LABEL_REACH.below;
                    for (const isRight of [false, true]) {
                        const column = labels
                            .filter((l) => l.isRight === isRight)
                            .sort((a, b) => a.y - b.y);
                        for (const [i, label] of column.entries()) {
                            const top = label.y - LABEL_REACH.above;
                            assert.ok(top >= content.top - 0.5);
                            assert.ok(top + reach <= content.bottom + 0.5);
                            if (i) {
                                assert.ok(label.y - column[i - 1].y >= reach);
                            }
                            for (const other of column.slice(i + 1)) {
                                assert.ok(
                                    !isCrossing(
                                        label.dot,
                                        label.line[1],
                                        other.dot,
                                        other.line[1],
                                    ),
                                );
                            }
                        }
                    }
                });
                test('list: every tag numbered, rows inside', () => {
                    const { photo, entries } = layoutList(
                        anchors,
                        ratio,
                        content,
                    );
                    assert.deepEqual(
                        entries.map((e) => e.number),
                        anchors.map((_, i) => i + 1),
                    );
                    assert.ok(photo.h > 200);
                    for (const { row } of entries) {
                        assert.ok(row[1] > photo.y + photo.h);
                        assert.ok(row[1] <= content.bottom);
                    }
                });
            });
        }
        test(`original, ${shape}, ${name}: inside, not overlapping`, () => {
            const card = {
                width: 1080,
                height: getCardHeight('original', ratio),
            };
            const logo = placeLogo(anchors, card);
            const labels = layoutInside(
                anchors.map((a) => ({ ...a, width: 220 })),
                anchors,
                card,
                logo,
            );
            assert.equal(labels.length, anchors.length);
            for (const [i, { rect }] of labels.entries()) {
                assert.ok(rect.x >= 0 && rect.x + rect.w <= card.width);
                assert.ok(rect.y >= 0 && rect.y + rect.h <= card.height);
                assert.ok(!overlaps(rect, logo), 'covers the logo');
                for (const other of labels.slice(i + 1)) {
                    assert.ok(!overlaps(rect, other.rect));
                }
            }
        });
    }
}

test('the same input gives the same layout', () => {
    const { content } = getCardFrame('story', true);
    const anchors = spread(12);
    assert.deepEqual(
        layoutLines([...anchors].reverse(), 4 / 3, content),
        layoutLines(anchors, 4 / 3, content),
    );
});

test('a wide photo starts as a list', () => {
    assert.equal(getDefaultShareLayout(4 / 3), 'lines');
    assert.equal(getDefaultShareLayout(3 / 4), 'list');
});

test('an item tagged twice weighs once, times its quantity', () => {
    const pole = { itemKey: 'gear:pole', weight: 200, quantity: 2 };
    const tent = { itemKey: 'gear:tent', weight: 1000, quantity: 1 };
    assert.equal(getShareTotalWeight([pole, pole, tent]), 1400);
});
