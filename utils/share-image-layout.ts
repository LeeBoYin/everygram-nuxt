/**
 * Layouts of the share image of a trip photo, as pure functions. Everything is in
 * "card pixels": a card is `CARD_WIDTH` wide, the canvas may scale it.
 */
export type ShareFormat = 'story' | 'post' | 'original';
export type ShareLayout = 'lines' | 'list';

type Point = [x: number, y: number];
export type ShareRect = { x: number; y: number; w: number; h: number };
/** A tag: the position and the box of the item are 0 ~ 1 of the photo */
export type ShareAnchor = {
    id: string;
    x: number;
    y: number;
    box?: [left: number, top: number, right: number, bottom: number];
};

export const CARD_WIDTH = 1080;
export const LOGO_RATIO = 162 / 28;
const MARGIN = 60;

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);
const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;

/** `ratio` is height / width of the photo */
export const getCardHeight = (format: ShareFormat, ratio: number) =>
    format === 'story'
        ? 1920
        : format === 'post'
          ? 1440
          : Math.round(CARD_WIDTH * ratio);

/** The default for a photo: a wide one gets too small between two columns */
export const getDefaultShareLayout = (ratio: number): ShareLayout =>
    ratio >= 1 ? 'lines' : 'list';

/** Where the title, the logo and the content of a story or post go */
export const getCardFrame = (
    format: Exclude<ShareFormat, 'original'>,
    hasHeader: boolean,
) => {
    // a story covers its top and bottom with the account and the reply box
    const top = format === 'story' ? 250 : 46;
    const bottom = format === 'story' ? 1920 - 340 : 1440 - 40;
    const logoHeight = 42;
    return {
        header: { x: MARGIN, y: top + 56 },
        content: { top: top + (hasHeader ? 104 : 10), bottom: bottom - 80 },
        logo: {
            x: (CARD_WIDTH - logoHeight * LOGO_RATIO) / 2,
            y: bottom - 46,
            w: logoHeight * LOGO_RATIO,
            h: logoHeight,
        },
    };
};

type Content = { top: number; bottom: number };

const side = (a: Point, b: Point, c: Point) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const isCrossing = (a: Point, b: Point, c: Point, d: Point) =>
    side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

// lines card: the photo in the middle, a column of labels on each side
const LINES_PHOTO_WIDTH = 580;
const MAX_LABEL_GAP = 120;
/** How far a label reaches above and below the end of its line */
export const LABEL_REACH = { above: 34, below: 44 };
const EDGE = 12;

export type LineLabel = {
    id: string;
    /** The dot on the photo */
    dot: Point;
    /** From the dot to the label */
    line: Point[];
    isRight: boolean;
    /** Where the text starts (right) or ends (left), and the end of the line */
    textX: number;
    y: number;
    maxWidth: number;
};

export const layoutLines = (
    anchors: ShareAnchor[],
    ratio: number,
    content: Content,
): { photo: ShareRect; labels: LineLabel[] } => {
    const available = content.bottom - content.top;
    const w = Math.min(LINES_PHOTO_WIDTH, available / ratio);
    const h = w * ratio;
    const photo = {
        x: (CARD_WIDTH - w) / 2,
        y: content.top + (available - h) / 2,
        w,
        h,
    };
    const dotOf = ({ x, y }: ShareAnchor): Point => [
        photo.x + x * w,
        photo.y + y * h,
    ];

    const byX = [...anchors].sort(
        (a, b) => a.x - b.x || a.y - b.y || a.id.localeCompare(b.id),
    );
    const half = Math.ceil(byX.length / 2);
    const labels = [byX.slice(0, half), byX.slice(half)].flatMap(
        (group, groupIndex) => {
            if (!group.length) return [];
            const isRight = groupIndex === 1;
            group.sort((a, b) => a.y - b.y || a.id.localeCompare(b.id));
            const min = content.top + LABEL_REACH.above;
            const max = content.bottom - LABEL_REACH.below;
            const gap = Math.min(
                MAX_LABEL_GAP,
                (max - min) / Math.max(1, group.length - 1),
            );

            // at the height of the items, then pushed apart around their middle
            const ys = group.map((anchor) => dotOf(anchor)[1]);
            const wanted = mean(ys);
            for (let k = 1; k < ys.length; k++) {
                ys[k] = Math.max(ys[k]!, ys[k - 1]! + gap);
            }
            const shift = wanted - mean(ys);
            ys.forEach((y, k) => (ys[k] = y + shift));
            // back into the content, keeping the gaps
            for (let k = 0; k < ys.length; k++) {
                ys[k] = Math.max(ys[k]!, k ? ys[k - 1]! + gap : min);
            }
            for (let k = ys.length - 1; k >= 0; k--) {
                ys[k] = Math.min(
                    ys[k]!,
                    k < ys.length - 1 ? ys[k + 1]! - gap : max,
                );
            }

            const endX = isRight ? photo.x + w + EDGE : photo.x - EDGE;
            const direction = isRight ? 1 : -1;
            // swapping two crossing lines makes both shorter, so this ends
            for (let pass = 0, swapped = true; swapped && pass < 60; pass++) {
                swapped = false;
                for (let i = 0; i < group.length; i++) {
                    for (let j = i + 1; j < group.length; j++) {
                        if (
                            isCrossing(
                                dotOf(group[i]!),
                                [endX, ys[i]!],
                                dotOf(group[j]!),
                                [endX, ys[j]!],
                            )
                        ) {
                            [group[i], group[j]] = [group[j]!, group[i]!];
                            swapped = true;
                        }
                    }
                }
            }

            const textX = endX + direction * 22;
            return group.map((anchor, k): LineLabel => {
                const y = ys[k]!;
                const dot = dotOf(anchor);
                return {
                    id: anchor.id,
                    dot,
                    line: [dot, [endX, y], [endX + direction * 13, y]],
                    isRight,
                    textX,
                    y,
                    maxWidth: isRight
                        ? CARD_WIDTH - EDGE - textX
                        : textX - EDGE,
                };
            });
        },
    );
    return { photo, labels };
};

// list card: numbers on the photo, two columns of rows below it
export const LIST_ROW_HEIGHT = 58;
export const LIST_COLUMN_WIDTH = 460;
const LIST_GAP = 36;

export type ListEntry = {
    id: string;
    number: number;
    marker: Point;
    /** Left end and baseline of the row */
    row: Point;
};

export const layoutList = (
    anchors: ShareAnchor[],
    ratio: number,
    content: Content,
): { photo: ShareRect; entries: ListEntry[] } => {
    const rows = Math.ceil(anchors.length / 2);
    const room =
        content.bottom - content.top - rows * LIST_ROW_HEIGHT - LIST_GAP;
    const h = Math.min(room, (CARD_WIDTH - MARGIN * 2) * ratio);
    const w = h / ratio;
    const photo = {
        x: (CARD_WIDTH - w) / 2,
        y: content.top + (room - h) / 2,
        w,
        h,
    };
    const entries = [...anchors]
        .sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id))
        .map((anchor, index): ListEntry => {
            const column = index < rows ? 0 : 1;
            return {
                id: anchor.id,
                number: index + 1,
                marker: [photo.x + anchor.x * w, photo.y + anchor.y * h],
                row: [
                    MARGIN + column * (LIST_COLUMN_WIDTH + 40),
                    photo.y +
                        h +
                        LIST_GAP +
                        (index % rows) * LIST_ROW_HEIGHT +
                        38,
                ],
            };
        });
    return { photo, entries };
};

// original ratio: labels on the photo, next to their items
export const INSIDE_LABEL_HEIGHT = 48;
const INSIDE_EDGE = 16;
const DOT_SIZE = 30;
const DISTANCES = [24, 55, 90, 130, 180, 240, 310, 390, 480, 580];
const DIRECTIONS = 16;
const PASSES = 6;

export type InsideLabel = {
    id: string;
    dot: Point;
    end: Point;
    rect: ShareRect;
};

const overlap = (a: ShareRect, b: ShareRect, padding = 0) =>
    Math.max(0, Math.min(a.x + a.w, b.x + b.w) + padding - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.h, b.y + b.h) + padding - Math.max(a.y, b.y));

const isThrough = (a: Point, b: Point, rect: ShareRect) => {
    for (let step = 1; step < 12; step++) {
        const x = a[0] + ((b[0] - a[0]) * step) / 12;
        const y = a[1] + ((b[1] - a[1]) * step) / 12;
        const isInX = x > rect.x && x < rect.x + rect.w;
        if (isInX && y > rect.y && y < rect.y + rect.h) return true;
    }
    return false;
};

/**
 * Takes for every label the cheapest of many places around its item, then places
 * them again a few times, so the first ones make room for the later ones too.
 */
export const layoutInside = (
    anchors: (ShareAnchor & { width: number })[],
    /** Also the hidden tags: their dots and items are still on the photo */
    all: ShareAnchor[],
    card: { width: number; height: number },
    logo: ShareRect,
): InsideLabel[] => {
    const { width: W, height: H } = card;
    const dots = all.map(({ id, x, y }) => ({
        id,
        x: x * W - DOT_SIZE / 2,
        y: y * H - DOT_SIZE / 2,
        w: DOT_SIZE,
        h: DOT_SIZE,
    }));
    const boxes = all.flatMap(({ id, box }) =>
        box
            ? [
                  {
                      id,
                      x: box[0] * W,
                      y: box[1] * H,
                      w: (box[2] - box[0]) * W,
                      h: (box[3] - box[1]) * H,
                  },
              ]
            : [],
    );
    const items = [...anchors]
        .sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id))
        .map((anchor) => ({
            id: anchor.id,
            dot: [anchor.x * W, anchor.y * H] as Point,
            w: Math.min(anchor.width, W - INSIDE_EDGE * 2),
            h: INSIDE_LABEL_HEIGHT,
            placed: undefined as { rect: ShareRect; end: Point } | undefined,
        }));

    for (let pass = 0; pass < PASSES; pass++) {
        for (const item of items) {
            let best = Infinity;
            let result = item.placed;
            for (const distance of DISTANCES) {
                for (let step = 0; step < DIRECTIONS; step++) {
                    const angle = (step * Math.PI * 2) / DIRECTIONS;
                    const cos = Math.cos(angle);
                    const sin = Math.sin(angle);
                    const reach = Math.min(
                        Math.abs(cos) > 0.01
                            ? item.w / 2 / Math.abs(cos)
                            : Infinity,
                        Math.abs(sin) > 0.01
                            ? item.h / 2 / Math.abs(sin)
                            : Infinity,
                    );
                    const radius = distance + reach;
                    const rect = {
                        x: clamp(
                            item.dot[0] + cos * radius - item.w / 2,
                            INSIDE_EDGE,
                            W - INSIDE_EDGE - item.w,
                        ),
                        y: clamp(
                            item.dot[1] + sin * radius - item.h / 2,
                            INSIDE_EDGE,
                            H - INSIDE_EDGE - item.h,
                        ),
                        w: item.w,
                        h: item.h,
                    };
                    const end: Point = [
                        clamp(item.dot[0], rect.x + 18, rect.x + rect.w - 18),
                        clamp(item.dot[1], rect.y, rect.y + rect.h),
                    ];

                    let cost = distance * 14 + overlap(rect, logo, 12) * 60;
                    for (const dot of dots) {
                        cost += overlap(rect, dot, 8) * 60;
                        if (dot.id !== item.id && isThrough(item.dot, end, dot))
                            cost += 9000;
                    }
                    for (const box of boxes) {
                        cost +=
                            overlap(rect, box) *
                            (box.id === item.id ? 0.35 : 0.8);
                    }
                    for (const other of items) {
                        if (other === item || !other.placed) continue;
                        const { placed, dot } = other;
                        cost += overlap(rect, placed.rect, 10) * 60;
                        // worse than anything else: neither can be read
                        if (overlap(rect, placed.rect)) cost += 100_000;
                        if (isCrossing(item.dot, end, dot, placed.end))
                            cost += 20000;
                        if (isThrough(item.dot, end, placed.rect))
                            cost += 20000;
                        if (isThrough(dot, placed.end, rect)) cost += 20000;
                    }
                    if (cost < best) {
                        best = cost;
                        result = { rect, end };
                    }
                }
            }
            item.placed = result;
        }
    }
    return items.flatMap(({ id, dot, placed }) =>
        placed ? [{ id, dot, ...placed }] : [],
    );
};

/** The emptiest of the corners and the bottom middle of the photo */
export const placeLogo = (
    anchors: ShareAnchor[],
    card: { width: number; height: number },
): ShareRect => {
    const w = 280;
    const h = 60;
    const left = 18;
    const right = card.width - 18 - w;
    const top = 18;
    const bottom = card.height - 18 - h;
    const candidates = [
        [(card.width - w) / 2, bottom],
        [right, bottom],
        [left, bottom],
        [right, top],
        [left, top],
    ].map(([x, y]) => ({ x: x!, y: y!, w, h }));
    const costOf = (rect: ShareRect) =>
        anchors.reduce((sum, { x, y, box }) => {
            const dot = {
                x: x * card.width - DOT_SIZE,
                y: y * card.height - DOT_SIZE,
                w: DOT_SIZE * 2,
                h: DOT_SIZE * 2,
            };
            const item = box && {
                x: box[0] * card.width,
                y: box[1] * card.height,
                w: (box[2] - box[0]) * card.width,
                h: (box[3] - box[1]) * card.height,
            };
            return (
                sum + overlap(rect, dot) * 10 + (item ? overlap(rect, item) : 0)
            );
        }, 0);
    return candidates.reduce((best, rect) =>
        costOf(rect) < costOf(best) ? rect : best,
    );
};

/** An item tagged twice weighs once; hidden tags are not passed in */
export const getShareTotalWeight = (
    tags: { itemKey: string; weight: number; quantity: number }[],
) =>
    [...new Map(tags.map((tag) => [tag.itemKey, tag])).values()].reduce(
        (sum, { weight, quantity }) => sum + weight * quantity,
        0,
    );
