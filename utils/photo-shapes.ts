import type { Rect, Size } from './photo-tags';

type Point = { x: number; y: number };
/** The computed place of a tagged item. Positions are 0 ~ 1 like the tag's */
export type TagShape = Pick<TripPhotoShape, 'score' | 'box' | 'outline'>;
type ShapedTag = Point & { id: string; shape?: TagShape };

// see docs/plans/trip-photo-shapes.md
const MIN_OUTLINE_SCORE = 0.96;
const MIN_BOX_SCORE = 0.8;

/** Leaves out a shape computed for another position of the tag */
export const getCurrentShape = (
    { id, x, y }: Pick<TripPhotoTag, 'id' | 'x' | 'y'>,
    shapes: TripSharePhoto['shapes'],
): TagShape | undefined => {
    const shape = shapes?.[id];
    if (!shape || shape.x !== x || shape.y !== y) return undefined;
    const { score, box, outline } = shape;
    return { score, box, outline };
};

/** The outline, if it is good enough to be shown */
export const getOutline = (shape?: TagShape): number[] | undefined =>
    shape?.outline &&
    shape.outline.length >= 6 &&
    shape.score >= MIN_OUTLINE_SCORE
        ? shape.outline
        : undefined;

const getBox = (shape?: TagShape) =>
    shape && shape.score >= MIN_BOX_SCORE ? shape.box : undefined;

const toPoints = (outline: number[], { width, height }: Size): Point[] =>
    Array.from({ length: Math.floor(outline.length / 2) }, (_, i) => ({
        x: outline[i * 2]! * width,
        y: outline[i * 2 + 1]! * height,
    }));

/** `points` of an SVG polygon, in pixels of the image */
export const toPolygonPoints = (outline: number[], image: Size): string =>
    toPoints(outline, image)
        .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
        .join(' ');

const getArea = (points: Point[]) =>
    Math.abs(
        points.reduce((sum, { x, y }, i) => {
            const next = points[(i + 1) % points.length]!;
            return sum + (x * next.y - next.x * y) / 2;
        }, 0),
    );

const isInside = (point: Point, points: Point[]) =>
    points.reduce((inside, a, i) => {
        const b = points[(i + 1) % points.length]!;
        const isCrossing =
            a.y > point.y !== b.y > point.y &&
            point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
        return isCrossing ? !inside : inside;
    }, false);

const getDistance = (point: Point, points: Point[]) =>
    Math.min(
        ...points.map((a, i) => {
            const b = points[(i + 1) % points.length]!;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const lengthSquared = dx * dx + dy * dy;
            const along = lengthSquared
                ? ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared
                : 0;
            const t = Math.min(Math.max(along, 0), 1);
            return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
        }),
    );

const minBy = <T>(items: T[], getValue: (item: T) => number): T | undefined =>
    items.reduce<T | undefined>(
        (best, item) =>
            best === undefined || getValue(item) < getValue(best) ? item : best,
        undefined,
    );

/**
 * The tag whose item is at a point, in pixels of the image. The dot comes first,
 * then the item itself: of several the smallest, or it could not be reached on
 * top of a larger one. `tolerance` also accepts points near a dot or an item.
 */
export const findTagAt = <T extends ShapedTag>(
    point: Point,
    tags: T[],
    image: Size,
    { dotRadius = 10, tolerance = 0 } = {},
): T | undefined => {
    const getDotDistance = ({ x, y }: ShapedTag) =>
        Math.hypot(x * image.width - point.x, y * image.height - point.y);
    const nearestDot = minBy(tags, getDotDistance);
    if (nearestDot && getDotDistance(nearestDot) <= dotRadius) {
        return nearestDot;
    }

    const areas = tags.flatMap((tag) => {
        const outline = getOutline(tag.shape);
        const box = getBox(tag.shape);
        if (outline) {
            const points = toPoints(outline, image);
            return [{ tag, points, isExact: true }];
        }
        if (!box) return [];
        const [left, top, right, bottom] = box;
        const corners = [left, top, right, top, right, bottom, left, bottom];
        return [{ tag, points: toPoints(corners, image), isExact: false }];
    });
    const hits = areas.filter(({ points }) => isInside(point, points));
    // a box also covers what is around the item
    const exactHits = hits.filter(({ isExact }) => isExact);
    const hit = minBy(exactHits.length ? exactHits : hits, ({ points }) =>
        getArea(points),
    );
    if (hit) return hit.tag;
    if (!tolerance) return undefined;

    if (nearestDot && getDotDistance(nearestDot) <= dotRadius + tolerance) {
        return nearestDot;
    }
    const near = minBy(areas, ({ points }) => getDistance(point, points));
    return near && getDistance(point, near.points) <= tolerance
        ? near.tag
        : undefined;
};

const CROP_MARGIN = 1.3; // the side of the crop, relative to the item
const MIN_CROP = 0.25; // relative to the short side of the photo
const CROP_AROUND_DOT = 0.5;

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

/**
 * The square of a photo which shows an item, in pixels of the image. If it is
 * tagged several times, the one with the most certain shape.
 */
export const getItemCrop = (
    tags: ShapedTag[],
    image: Size,
): Rect | undefined => {
    const tag = minBy(tags, ({ shape }) => -(getBox(shape) ? shape!.score : 0));
    if (!tag) return undefined;
    const { width, height } = image;
    const shortSide = Math.min(width, height);
    const box = getBox(tag.shape);
    const [left, top, right, bottom] = box ?? [tag.x, tag.y, tag.x, tag.y];
    const side = box
        ? clamp(
              Math.max((right - left) * width, (bottom - top) * height) *
                  CROP_MARGIN,
              shortSide * MIN_CROP,
              shortSide,
          )
        : shortSide * CROP_AROUND_DOT;
    return {
        left: clamp(((left + right) / 2) * width - side / 2, 0, width - side),
        top: clamp(((top + bottom) / 2) * height - side / 2, 0, height - side),
        width: side,
        height: side,
    };
};
