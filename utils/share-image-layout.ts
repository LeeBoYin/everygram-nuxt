/**
 * Layouts of the share image of a trip photo, as pure functions. Everything is in
 * "card pixels": a card is `CARD_WIDTH` wide, the canvas may scale it.
 */
export type ShareFormat = 'story' | 'post' | 'original';
export type ShareLayout = 'lines' | 'list';

/** What a label can say, in the order it is written */
export const SHARE_FIELDS = ['brand', 'name', 'weight'] as const;
export type ShareField = (typeof SHARE_FIELDS)[number];
export const MAX_SHARE_FIELDS = 2;

/**
 * The bold text and the smaller one of a label. A gear without a brand is
 * called by its name: a label is never empty.
 */
export const getShareLabel = (
    fields: readonly ShareField[],
    texts: Record<ShareField, string>,
): { name: string; detail: string } => {
    const hasName = fields.includes('name');
    const brand = fields.includes('brand') ? texts.brand : '';
    if (fields.includes('weight')) {
        return {
            name: hasName
                ? texts.name
                : brand ||
                  (fields.includes('brand') ? texts.name : texts.weight),
            detail: fields.length > 1 ? texts.weight : '',
        };
    }
    return hasName
        ? { name: texts.name, detail: brand }
        : { name: brand || texts.name, detail: '' };
};

type Point = [x: number, y: number];
export type ShareRect = { x: number; y: number; w: number; h: number };
/** A tag: the position and the box of the item are 0 ~ 1 of the photo */
export type ShareAnchor = {
    id: string;
    x: number;
    y: number;
    box?: [left: number, top: number, right: number, bottom: number];
    /** Where it was, if the user has moved its dot */
    origin?: Point;
};
/** Labels which the user has placed */
export type ShareMoves = {
    /** The middle of each label, 0 ~ 1 of the photo */
    labels: Record<string, Point>;
    /** The one moved last: the others make room for it */
    fixed?: string;
};

export const CARD_WIDTH = 1080;
export const LOGO_RATIO = 162 / 28;
const MARGIN = 60;

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);
/** `ratio` is height / width of the photo */
export const getCardHeight = (format: ShareFormat, ratio: number) =>
    format === 'story'
        ? 1920
        : format === 'post'
          ? 1350
          : Math.round(CARD_WIDTH * ratio);

/** The default for a photo: a wide one leaves room for a list below it */
export const getDefaultShareLayout = (ratio: number): ShareLayout =>
    ratio >= 1 ? 'lines' : 'list';

const LOGO_HEIGHT = 42;
/** From the top of the title to its baseline, and from there to the logo */
const TITLE_ASCENT = 38;
const TITLE_GAP = 40;
const getFooterHeight = (hasTitle: boolean) =>
    LOGO_HEIGHT + (hasTitle ? TITLE_ASCENT + TITLE_GAP : 0);

/** Where the photo and the list of a story or post can go */
export const getCardContent = (
    format: Exclude<ShareFormat, 'original'>,
    hasTitle: boolean,
    layout: ShareLayout,
): Content => {
    const isStory = format === 'story';
    // a story covers its top with the account
    const top = isStory ? 260 : 56;
    if (layout === 'lines') {
        const bottom = isStory ? 1534 : 1264;
        return { top, bottom: bottom - (hasTitle ? 118 : 34) };
    }
    // As low as possible, for a large photo. The least space above and below the
    // title and logo: a story covers its bottom with the reply box
    const space = isStory ? 140 : hasTitle ? 60 : 44;
    const height = isStory ? 1920 : 1350;
    return {
        top,
        bottom:
            height - getFooterHeight(hasTitle) - space * 2 + LIST_ROW_PADDING,
    };
};

/** The title and the logo, in the middle of the space below the content */
export const getCardFooter = (
    cardHeight: number,
    hasTitle: boolean,
    /** Where the photo or the list ends */
    contentEnd: number,
) => {
    const height = getFooterHeight(hasTitle);
    const top = contentEnd + (cardHeight - contentEnd - height) / 2;
    const w = LOGO_HEIGHT * LOGO_RATIO;
    return {
        /** The baseline of the title, right above the logo */
        titleY: top + TITLE_ASCENT,
        logo: {
            x: (CARD_WIDTH - w) / 2,
            y: top + height - LOGO_HEIGHT,
            w,
            h: LOGO_HEIGHT,
        },
    };
};

type Content = { top: number; bottom: number };

const side = (a: Point, b: Point, c: Point) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const isCrossing = (a: Point, b: Point, c: Point, d: Point) =>
    side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

/** lines card: the photo as large as possible, its labels are placed inside */
export const getLinesPhoto = (ratio: number, content: Content): ShareRect => {
    const available = content.bottom - content.top;
    const w = Math.min(CARD_WIDTH - MARGIN * 2, available / ratio);
    const h = w * ratio;
    return {
        x: (CARD_WIDTH - w) / 2,
        y: content.top + (available - h) / 2,
        w,
        h,
    };
};

// list card: numbers on the photo, two columns of rows below it
export const LIST_ROW_HEIGHT = 58;
export const LIST_COLUMN_WIDTH = 460;
const LIST_GAP = 36;
/** Below the text of a row */
const LIST_ROW_PADDING = 12;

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
): { photo: ShareRect; entries: ListEntry[]; end: number } => {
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
    // a moved number stays the same number
    const originOf = ({ origin, x, y }: ShareAnchor) => origin ?? [x, y];
    const entries = [...anchors]
        .sort((a, b) => {
            const [ax, ay] = originOf(a);
            const [bx, by] = originOf(b);
            return ay - by || ax - bx || a.id.localeCompare(b.id);
        })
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
    const end = rows
        ? photo.y + h + LIST_GAP + rows * LIST_ROW_HEIGHT - LIST_ROW_PADDING
        : photo.y + h;
    return { photo, entries, end };
};

// original ratio: labels on the photo, next to their items
export const INSIDE_LABEL_HEIGHT = 48;
const INSIDE_EDGE = 16;
const DOT_SIZE = 30;
const DISTANCES = [24, 55, 90, 130, 180, 240, 310, 390, 480, 580, 690];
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

/** Where the line from the dot meets its label */
const getLineEnd = (dot: Point, rect: ShareRect): Point => [
    clamp(dot[0], rect.x + 18, rect.x + rect.w - 18),
    clamp(dot[1], rect.y, rect.y + rect.h),
];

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
 * One line if it fits in `maxWidth`, else the two that are narrowest together.
 * Breaks at spaces, and between Chinese and Japanese characters.
 */
export const wrapLabel = (
    text: string,
    maxWidth: number,
    getWidth: (lines: string[]) => number,
): string[] => {
    if (getWidth([text]) <= maxWidth) return [text];
    return [...text.matchAll(/\s+|(?<=[\u3040-\u9fff])(?=[\u3040-\u9fff])/g)]
        .map(({ index, 0: gap }) => [
            text.slice(0, index),
            text.slice(index + gap.length),
        ])
        .filter((lines) => lines.every(Boolean))
        .reduce(
            (best, lines) => (getWidth(lines) < getWidth(best) ? lines : best),
            [text],
        );
};

/**
 * Takes for every label the cheapest of many places around its item, then places
 * them again a few times, so the first ones make room for the later ones too.
 */
export const layoutInside = (
    anchors: (ShareAnchor & { width: number; height?: number })[],
    /** Also the hidden tags: their dots and items are still on the photo */
    all: ShareAnchor[],
    card: { width: number; height: number },
    /** To keep free, if there is one on the photo */
    logo?: ShareRect,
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
            h: anchor.height ?? INSIDE_LABEL_HEIGHT,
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
                    const end = getLineEnd(item.dot, rect);

                    let cost = distance * 14;
                    if (logo) cost += overlap(rect, logo, 12) * 60;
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

const MOVED_GAP = 8;
const SEARCH_STEP = 14;
const SEARCH_DIRECTIONS = 24;

/**
 * Labels where the user has put them. The ones that are covered by the label or
 * the dot which was moved last go to the nearest empty place, all others stay.
 */
export const layoutMoved = (
    labels: { id: string; dot: Point; center: Point; w: number; h: number }[],
    {
        bounds,
        dots,
        fixed,
        isMoving,
    }: {
        bounds: ShareRect;
        /** `isMoved`: by the user, it should not be covered */
        dots: { point: Point; isMoved: boolean }[];
        fixed?: string;
        /** Nothing makes room before the user lets go */
        isMoving: boolean;
    },
): InsideLabel[] => {
    const toRect = (
        [x, y]: Point,
        { w, h }: { w: number; h: number },
    ): ShareRect => ({
        x: clamp(x - w / 2, bounds.x, bounds.x + bounds.w - w),
        y: clamp(y - h / 2, bounds.y, bounds.y + bounds.h - h),
        w,
        h,
    });
    const rects = new Map(
        labels.map((label) => [label.id, toRect(label.center, label)]),
    );
    const dotRects = dots.map(({ point, isMoved }) => ({
        x: point[0] - DOT_SIZE / 2,
        y: point[1] - DOT_SIZE / 2,
        w: DOT_SIZE,
        h: DOT_SIZE,
        isMoved,
    }));

    const findPlace = (label: (typeof labels)[number]) => {
        const start = rects.get(label.id)!;
        const others = labels
            .filter(({ id }) => id !== label.id)
            .map(({ id }) => rects.get(id)!);
        let best = Infinity;
        let result = start;
        const farthest = Math.hypot(bounds.w, bounds.h);
        // farther away than the best cost can't be better
        for (
            let radius = 0;
            radius < Math.min(farthest, best);
            radius += SEARCH_STEP
        ) {
            for (let step = 0; step < SEARCH_DIRECTIONS; step++) {
                const angle = (step * Math.PI * 2) / SEARCH_DIRECTIONS;
                const rect = toRect(
                    [
                        start.x + start.w / 2 + Math.cos(angle) * radius,
                        start.y + start.h / 2 + Math.sin(angle) * radius,
                    ],
                    label,
                );
                const end = getLineEnd(label.dot, rect);
                let cost = Math.hypot(rect.x - start.x, rect.y - start.y);
                for (const other of others) {
                    if (overlap(rect, other)) cost += 100_000;
                    cost += overlap(rect, other, MOVED_GAP) * 60;
                    if (isThrough(label.dot, end, other)) cost += 200;
                }
                for (const dot of dotRects) cost += overlap(rect, dot, 4) * 20;
                if (cost < best) {
                    best = cost;
                    result = rect;
                }
            }
        }
        return result;
    };

    if (!isMoving) {
        const settled = labels.filter(({ id }) => id === fixed);
        for (const label of labels) {
            if (label.id === fixed) continue;
            const rect = rects.get(label.id)!;
            const isCovered =
                settled.some(({ id }) => overlap(rect, rects.get(id)!)) ||
                dotRects.some((dot) => dot.isMoved && overlap(rect, dot));
            if (isCovered) rects.set(label.id, findPlace(label));
            settled.push(label);
        }
    }
    return labels.map(({ id, dot }) => {
        const rect = rects.get(id)!;
        return { id, dot, rect, end: getLineEnd(dot, rect) };
    });
};

/** The emptiest of the corners and the bottom middle of the photo */
export const placeLogo = (
    anchors: ShareAnchor[],
    card: { width: number; height: number },
    /** Labels which the user has placed: they may be anywhere */
    labels: ShareRect[] = [],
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
        }, 0) +
        labels.reduce((sum, label) => sum + overlap(rect, label) * 60, 0);
    return candidates.reduce((best, rect) =>
        costOf(rect) < costOf(best) ? rect : best,
    );
};
