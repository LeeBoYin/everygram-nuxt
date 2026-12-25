import type { Rect, Size } from './photo-tags';

type Point = { x: number; y: number };

export const MAX_ZOOM = 4;

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

/** Centered while it is smaller than the box, otherwise without a gap */
const fit = (start: number, size: number, boxSize: number) =>
    size <= boxSize ? (boxSize - size) / 2 : clamp(start, boxSize - size, 0);

/**
 * Scales a photo. The point which was at `from` ends up at `to`, so it stays
 * between the fingers. `base` is the photo without zoom.
 */
export const zoomRect = (
    rect: Rect,
    { base, box }: { base: Size; box: Size },
    { scale, from, to }: { scale: number; from: Point; to: Point },
): Rect => {
    const width = base.width * scale;
    const height = base.height * scale;
    const x = rect.width ? (from.x - rect.left) / rect.width : 0.5;
    const y = rect.height ? (from.y - rect.top) / rect.height : 0.5;
    return {
        left: fit(to.x - x * width, width, box.width),
        top: fit(to.y - y * height, height, box.height),
        width,
        height,
    };
};
