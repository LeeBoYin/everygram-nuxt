import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
    getCardContent,
    getCardFooter,
    getCardHeight,
    getLinesPhoto,
    getShareLabel,
    getDefaultShareLayout,
    layoutInside,
    layoutList,
    layoutMoved,
    placeLogo,
    wrapLabel,
} from '../../utils/share-image-layout.ts';
import { getBackdropShade } from '../../utils/share-backdrop.ts';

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

const checkLabels = (labels, anchors, card) => {
    assert.equal(labels.length, anchors.length);
    for (const [i, { rect }] of labels.entries()) {
        assert.ok(rect.x >= 0 && rect.x + rect.w <= card.width);
        assert.ok(rect.y >= 0 && rect.y + rect.h <= card.height);
        for (const other of labels.slice(i + 1)) {
            assert.ok(!overlaps(rect, other.rect));
        }
    }
};

for (const [name, anchors] of Object.entries(cases)) {
    for (const [shape, ratio] of Object.entries(RATIOS)) {
        for (const format of ['story', 'post']) {
            describe(`${format}, ${shape}, ${name}`, () => {
                test('lines: labels on the photo, not overlapping', () => {
                    const content = getCardContent(format, true, 'lines');
                    const photo = getLinesPhoto(ratio, content);
                    assert.ok(photo.w > 800, `${photo.w}`);
                    assert.ok(photo.y >= content.top - 0.5);
                    assert.ok(photo.y + photo.h <= content.bottom + 0.5);
                    const card = { width: photo.w, height: photo.h };
                    checkLabels(
                        layoutInside(
                            anchors.map((a) => ({ ...a, width: 220 })),
                            anchors,
                            card,
                        ),
                        anchors,
                        card,
                    );
                });
                test('list: every tag numbered, rows inside', () => {
                    const content = getCardContent(format, true, 'list');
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
            checkLabels(labels, anchors, card);
            for (const { rect } of labels) {
                assert.ok(!overlaps(rect, logo), 'covers the logo');
            }
        });
    }
}

for (const [shape, ratio] of Object.entries(RATIOS)) {
    for (const format of ['story', 'post']) {
        for (const layout of ['lines', 'list']) {
            for (const hasTitle of [true, false]) {
                test(`title and logo centered below: ${format}, ${shape}, ${layout}, ${hasTitle}`, () => {
                    const height = getCardHeight(format, ratio);
                    const content = getCardContent(format, hasTitle, layout);
                    const photo = getLinesPhoto(ratio, content);
                    const end =
                        layout === 'list'
                            ? layoutList(spread(6), ratio, content).end
                            : photo.y + photo.h;
                    const { titleY, logo } = getCardFooter(
                        height,
                        hasTitle,
                        end,
                    );
                    const above = (hasTitle ? titleY - 38 : logo.y) - end;
                    const below = height - logo.y - logo.h;
                    assert.ok(Math.abs(above - below) < 0.5);
                    assert.ok(below >= (format === 'story' ? 139 : 38));
                });
            }
        }
    }
}

describe('moved labels', () => {
    const bounds = { x: -40, y: -40, w: 880, h: 1080 };
    const make = (centers) =>
        centers.map((center, i) => ({
            id: `t${i}`,
            dot: [400, 900],
            center,
            w: 220,
            h: 48,
        }));
    const rectsOf = (labels, options) =>
        layoutMoved(labels, {
            bounds,
            dots: [],
            isMoving: false,
            ...options,
        }).map(({ rect }) => rect);

    test('only the covered ones make room, for the one moved last', () => {
        const labels = make([
            [300, 300],
            [320, 310],
            [300, 700],
        ]);
        const rects = rectsOf(labels, { fixed: 't1' });
        assert.deepEqual([rects[1].x, rects[1].y], [210, 286]);
        assert.deepEqual([rects[2].x, rects[2].y], [190, 676]);
        assert.ok(!overlaps(rects[0], rects[1]));
        // to a place nearby
        assert.ok(Math.abs(rects[0].y - 276) < 100);
    });
    test('nothing makes room during a drag', () => {
        const labels = make([
            [300, 300],
            [320, 310],
        ]);
        const [first] = rectsOf(labels, { fixed: 't1', isMoving: true });
        assert.deepEqual([first.x, first.y], [190, 276]);
    });
    test('20 on one point do not overlap', () => {
        const labels = make(Array.from({ length: 20 }, () => [400, 400]));
        const rects = rectsOf(labels, { fixed: 't7' });
        rects.forEach((rect, i) =>
            rects.slice(i + 1).forEach((o) => assert.ok(!overlaps(rect, o))),
        );
    });
    test('a label leaves a moved dot, and stays inside', () => {
        const [rect] = rectsOf(make([[300, 300]]), {
            dots: [{ point: [300, 300], isMoved: true }],
        });
        assert.ok(!overlaps(rect, { x: 285, y: 285, w: 30, h: 30 }));
        const [outside] = rectsOf(make([[5000, -5000]]), {});
        assert.deepEqual([outside.x + outside.w, outside.y], [840, -40]);
    });
    test('a moved number stays the same number', () => {
        const [first, ...rest] = spread(4);
        const content = getCardContent('story', true, 'list');
        const moved = { ...first, x: 0.9, y: 0.9, origin: [first.x, first.y] };
        const { entries } = layoutList([...rest, moved], 4 / 3, content);
        assert.equal(entries.find(({ id }) => id === first.id).number, 1);
    });
});

test('the same input gives the same layout', () => {
    const content = getCardContent('story', true, 'lines');
    const anchors = spread(12);
    const photo = getLinesPhoto(4 / 3, content);
    const place = (list) =>
        layoutInside(
            list.map((a) => ({ ...a, width: 220 })),
            anchors,
            { width: photo.w, height: photo.h },
        );
    assert.deepEqual(place([...anchors].reverse()), place(anchors));
});

test('a wide photo starts as a list', () => {
    assert.equal(getDefaultShareLayout(4 / 3), 'lines');
    assert.equal(getDefaultShareLayout(3 / 4), 'list');
});

test('a long name takes two lines', () => {
    const wrap = (text) =>
        wrapLabel(text, 10, (lines) => Math.max(...lines.map((l) => l.length)));
    assert.deepEqual(wrap('Tent'), ['Tent']);
    assert.deepEqual(wrap('Copper Spur UL2'), ['Copper', 'Spur UL2']);
    assert.deepEqual(wrap('輕量化自製鋁箔擋風板'), ['輕量化自製鋁箔擋風板']);
    assert.deepEqual(wrap('輕量化自製鋁箔擋風板組合'), [
        '輕量化自製鋁',
        '箔擋風板組合',
    ]);
    // no place to break: cut when it is drawn
    assert.deepEqual(wrap('PocketRocketDeluxe'), ['PocketRocketDeluxe']);
});

test('labels of two lines do not overlap', () => {
    const anchors = spread(20);
    const card = { width: 832, height: 1110 };
    const labels = layoutInside(
        anchors.map((a, i) => ({ ...a, width: 220, height: i % 2 ? 82 : 48 })),
        anchors,
        card,
    );
    checkLabels(labels, anchors, card);
    assert.equal(labels.filter(({ rect }) => rect.h === 82).length, 10);
});

test('white text is readable on the blurred photo', () => {
    const luminance = (channel, shade) => {
        const value = (channel * (1 - shade)) / 255;
        return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
    };
    for (const gray of [0, 60, 120, 180, 255]) {
        const shade = getBackdropShade([0, 0, 0, 255, gray, gray, gray, 255]);
        assert.ok(shade >= 0.3 && shade < 0.7);
        assert.ok(1.05 / (luminance(gray, shade) + 0.05) >= 4.5, `${gray}`);
    }
});

test('a label shows the chosen fields and is never empty', () => {
    const texts = { brand: 'Zpacks', name: 'Tent', weight: '500 g' };
    const label = (fields, brand = texts.brand) =>
        Object.values(getShareLabel(fields, { ...texts, brand }));
    assert.deepEqual(label(['name', 'weight']), ['Tent', '500 g']);
    assert.deepEqual(label(['brand', 'weight']), ['Zpacks', '500 g']);
    assert.deepEqual(label(['brand', 'name']), ['Tent', 'Zpacks']);
    assert.deepEqual(label(['brand']), ['Zpacks', '']);
    assert.deepEqual(label(['name']), ['Tent', '']);
    assert.deepEqual(label(['weight']), ['500 g', '']);
    // without a brand
    assert.deepEqual(label(['brand', 'weight'], ''), ['Tent', '500 g']);
    assert.deepEqual(label(['brand', 'name'], ''), ['Tent', '']);
    assert.deepEqual(label(['brand'], ''), ['Tent', '']);
});
