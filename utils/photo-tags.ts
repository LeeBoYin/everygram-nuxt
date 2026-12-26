export type Size = { width: number; height: number };
export type Rect = Size & { left: number; top: number };
type Point = { x: number; y: number };
type LabelInput = Point & Size & { id: string };

const round = (value: number) => Math.round(value * 10_000) / 10_000;
const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

/** Where an image is inside a box that shows all of it (`object-fit: contain`) */
export const getContainedRect = (box: Size, image: Size): Rect => {
    if (!box.width || !box.height || !image.width || !image.height) {
        return { left: 0, top: 0, width: 0, height: 0 };
    }
    const scale = Math.min(box.width / image.width, box.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    return {
        left: (box.width - width) / 2,
        top: (box.height - height) / 2,
        width,
        height,
    };
};

/** Pixels on the shown image to the stored position (0 ~ 1) */
export const toTagPosition = (point: Point, image: Size): Point => ({
    x: image.width ? round(clamp(point.x / image.width, 0, 1)) : 0,
    y: image.height ? round(clamp(point.y / image.height, 0, 1)) : 0,
});

const DOT_SIZE = 16;
const GAP = 14; // from the center of the dot to the label

const getOverlap = (a: Rect, b: Rect) =>
    Math.max(
        0,
        Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left),
    ) *
    Math.max(
        0,
        Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top),
    );

/**
 * Places the label of every tag around its dot, in pixels of the image. Takes
 * the first of 8 sides which covers the least of the other labels and dots, and
 * never leaves the image. `dotTags` are all tags, if some have no label.
 */
export const layoutTagLabels = (
    tags: LabelInput[],
    image: Size,
    dotTags: Point[] = tags,
): Record<string, { left: number; top: number }> => {
    const dots = dotTags.map((tag) => ({
        left: tag.x * image.width - DOT_SIZE / 2,
        top: tag.y * image.height - DOT_SIZE / 2,
        width: DOT_SIZE,
        height: DOT_SIZE,
    }));
    const placed: Rect[] = [];
    const result: Record<string, { left: number; top: number }> = {};

    // from top to bottom, so the result does not depend on the order of tagging
    const sorted = [...tags].sort(
        (a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id),
    );
    for (const { id, x, y, width, height } of sorted) {
        const centerX = x * image.width;
        const centerY = y * image.height;
        const right = centerX + GAP;
        const left = centerX - GAP - width;
        const above = centerY - GAP - height;
        const below = centerY + GAP;
        const middleX = centerX - width / 2;
        const middleY = centerY - height / 2;
        const candidates = [
            [right, middleY],
            [left, middleY],
            [middleX, above],
            [middleX, below],
            [right, above],
            [left, above],
            [right, below],
            [left, below],
        ] as const;

        let best: Rect | undefined;
        let bestCost = Infinity;
        for (const [candidateLeft, candidateTop] of candidates) {
            const rect = {
                left: clamp(candidateLeft, 0, Math.max(0, image.width - width)),
                top: clamp(candidateTop, 0, Math.max(0, image.height - height)),
                width,
                height,
            };
            // includes its own dot: moved back into the image it may cover it
            const cost = [...placed, ...dots].reduce(
                (sum, other) => sum + getOverlap(rect, other),
                0,
            );
            if (cost < bestCost) {
                best = rect;
                bestCost = cost;
            }
            if (!cost) break;
        }
        if (best) {
            placed.push(best);
            result[id] = { left: best.left, top: best.top };
        }
    }
    return result;
};

/** What `TripPhoto` stores of its tags. Finds the photos of a gear. */
export const toTagFields = (
    tags: TripPhotoTag[],
): Pick<TripPhoto, 'tags' | 'gearIds'> => ({
    tags,
    gearIds: [
        ...new Set(
            tags.filter(({ type }) => type === 'gear').map((t) => t.itemId),
        ),
    ],
});

export const isTagOf = (
    tag: Pick<TripPhotoTag, 'type' | 'itemId'>,
    item: Pick<TripPhotoTag, 'type' | 'itemId'>,
) => tag.type === item.type && tag.itemId === item.itemId;

/** The first free slot of a trip, see the id of `TripPhoto` */
export const getFreeSlots = (
    tripId: string,
    usedIds: Iterable<string>,
    max: number,
): string[] => {
    const used = new Set(usedIds);
    return Array.from({ length: max }, (_, slot) => `${tripId}_${slot}`).filter(
        (id) => !used.has(id),
    );
};
