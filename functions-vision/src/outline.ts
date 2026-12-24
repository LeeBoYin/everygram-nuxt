// Geometry of masks: which pixels of a photo belong to an item. No imports, so
// the unit tests can load it directly.

export type Size = { width: number; height: number };
/** 0 ~ 1, relative to the width and height of the photo */
export type Point = { x: number; y: number };
export type Box = [left: number, top: number, right: number, bottom: number];
/** 1 for the pixels of the item, row by row */
export type Mask = Size & { data: Uint8Array };
/** What the model returns: above 0 is inside. `used` is the part with the photo */
export type Logits = Size & { data: Float32Array; used: Size };

type Vertex = [x: number, y: number];

/** The model works with 256: more pixels only make the outline smoother */
const GRID_SIDE = 384;
/** How far the simplified outline may be off, relative to the longest side */
const TOLERANCE = 0.004;
const MAX_VERTICES = 100;
/** How far from the point the item may start, in pixels of the grid */
const SEARCH_RADIUS = 6;

const round = (value: number) => Math.round(value * 10_000) / 10_000;
const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

/** The size of the masks of a photo, with the ratio of the photo */
export const getGridSize = ({ width, height }: Size): Size => {
    const scale = GRID_SIDE / Math.max(width, height);
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
};

/** Scales what the model returns to the grid (bilinear) */
export const toMask = (logits: Logits, { width, height }: Size): Mask => {
    const data = new Uint8Array(width * height);
    const { data: source, width: columns, height: rows, used } = logits;
    for (let y = 0; y < height; y++) {
        const sourceY = clamp(
            ((y + 0.5) / height) * used.height - 0.5,
            rows - 1.001,
        );
        const top = Math.floor(sourceY);
        const down = sourceY - top;
        for (let x = 0; x < width; x++) {
            const sourceX = clamp(
                ((x + 0.5) / width) * used.width - 0.5,
                columns - 1.001,
            );
            const left = Math.floor(sourceX);
            const right = sourceX - left;
            const i = top * columns + left;
            // never outside: `left` and `top` stop before the last pixel
            const at = (index: number) => source[index] ?? 0;
            const value =
                (at(i) * (1 - right) + at(i + 1) * right) * (1 - down) +
                (at(i + columns) * (1 - right) + at(i + columns + 1) * right) *
                    down;
            data[y * width + x] = value > 0 ? 1 : 0;
        }
    }
    return { data, width, height };
};

const toPixel = ({ x, y }: Point, { width, height }: Size) => ({
    x: Math.min(width - 1, Math.floor(x * width)),
    y: Math.min(height - 1, Math.floor(y * height)),
});

export const hasPoint = (mask: Mask, point: Point): boolean => {
    const { x, y } = toPixel(point, mask);
    return mask.data[y * mask.width + x] === 1;
};

/** Only the connected part at the point, empty if there is nothing close to it */
export const keepPartAt = (mask: Mask, point: Point): Mask => {
    const { data, width, height } = mask;
    const center = toPixel(point, mask);
    let start = -1;
    let startDistance = Infinity;
    for (
        let y = Math.max(0, center.y - SEARCH_RADIUS);
        y <= Math.min(height - 1, center.y + SEARCH_RADIUS);
        y++
    ) {
        for (
            let x = Math.max(0, center.x - SEARCH_RADIUS);
            x <= Math.min(width - 1, center.x + SEARCH_RADIUS);
            x++
        ) {
            const distance = (x - center.x) ** 2 + (y - center.y) ** 2;
            if (data[y * width + x] && distance < startDistance) {
                start = y * width + x;
                startDistance = distance;
            }
        }
    }

    const part = new Uint8Array(data.length);
    const queue: number[] = [];
    const visit = (i: number) => {
        if (!data[i] || part[i]) return;
        part[i] = 1;
        queue.push(i);
    };
    if (start >= 0) visit(start);
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) {
        const x = i % width;
        if (x > 0) visit(i - 1);
        if (x < width - 1) visit(i + 1);
        if (i >= width) visit(i - width);
        if (i < data.length - width) visit(i + width);
    }
    return { data: part, width, height };
};

/** How much two masks are the same: 0 ~ 1 (intersection over union) */
export const getSimilarity = (a: Mask, b: Mask): number => {
    let shared = 0;
    let total = 0;
    a.data.forEach((value, i) => {
        const other = b.data[i] ?? 0;
        shared += value & other;
        total += value | other;
    });
    return total ? shared / total : 0;
};

export const getBox = ({ data, width, height }: Mask): Box | undefined => {
    let left = width;
    let top = height;
    let right = -1;
    let bottom = -1;
    data.forEach((value, i) => {
        if (!value) return;
        const x = i % width;
        const y = Math.floor(i / width);
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
    });
    if (right < 0) return undefined;
    return [
        round(left / width),
        round(top / height),
        round((right + 1) / width),
        round((bottom + 1) / height),
    ];
};

type Direction = 0 | 1 | 2 | 3; // right, down, left, up
/** The step, and the pixels ahead of it on the left and right of the edge */
const DIRECTIONS: Record<
    Direction,
    Record<'step' | 'left' | 'right', Vertex>
> = {
    0: { step: [1, 0], left: [0, -1], right: [0, 0] },
    1: { step: [0, 1], left: [0, 0], right: [-1, 0] },
    2: { step: [-1, 0], left: [-1, 0], right: [-1, -1] },
    3: { step: [0, -1], left: [-1, -1], right: [0, -1] },
};

/** The corners around a connected mask, clockwise. Holes are ignored. */
const traceEdge = ({ data, width, height }: Mask): Vertex[] => {
    const start = data.indexOf(1);
    if (start < 0) return [];

    const startX = start % width;
    const startY = Math.floor(start / width);
    const vertices: Vertex[] = [];
    let x = startX;
    let y = startY;
    let direction: Direction = 0;
    const isInside = ([dx, dy]: Vertex) =>
        x + dx >= 0 &&
        y + dy >= 0 &&
        x + dx < width &&
        y + dy < height &&
        data[(y + dy) * width + x + dx] === 1;
    do {
        vertices.push([x, y]);
        const { step, left, right }: (typeof DIRECTIONS)[Direction] =
            DIRECTIONS[direction];
        x += step[0];
        y += step[1];
        // the item stays on the right
        if (isInside(left)) direction = ((direction + 3) % 4) as Direction;
        else if (!isInside(right)) {
            direction = ((direction + 1) % 4) as Direction;
        }
    } while (x !== startX || y !== startY);
    return vertices;
};

const getDistance = ([x, y]: Vertex, [x1, y1]: Vertex, [x2, y2]: Vertex) => {
    const length = Math.hypot(x2 - x1, y2 - y1);
    return length
        ? Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / length
        : Math.hypot(x - x1, y - y1);
};

/** The vertex farthest from the line between the ends, if above the tolerance */
const findCorner = (
    vertices: Vertex[],
    getOffset: (vertex: Vertex) => number,
    tolerance: number,
): number => {
    let corner = -1;
    let cornerOffset = tolerance;
    vertices.forEach((vertex, i) => {
        const offset = getOffset(vertex);
        if (offset > cornerOffset) {
            corner = i;
            cornerOffset = offset;
        }
    });
    return corner;
};

/** The vertices before the last one that are needed for the line (Douglas-Peucker) */
const simplifyLine = (vertices: Vertex[], tolerance: number): Vertex[] => {
    const first = vertices[0];
    const last = vertices.at(-1);
    if (!first || !last) return [];
    const corner = findCorner(
        vertices,
        (vertex) => getDistance(vertex, first, last),
        tolerance,
    );
    if (corner < 0) return [first];
    return [
        ...simplifyLine(vertices.slice(0, corner + 1), tolerance),
        ...simplifyLine(vertices.slice(corner), tolerance),
    ];
};

/** Drops the vertices that change the outline less than the tolerance */
const simplify = (vertices: Vertex[], tolerance: number): Vertex[] => {
    const first = vertices[0];
    if (!first) return [];
    const farthest = findCorner(
        vertices,
        ([x, y]) => Math.hypot(x - first[0], y - first[1]),
        0,
    );
    return [
        ...simplifyLine(vertices.slice(0, farthest + 1), tolerance),
        ...simplifyLine([...vertices.slice(farthest), first], tolerance),
    ];
};

/**
 * The outline of a connected mask as `[x, y, x, y, ...]`, 0 ~ 1. Flat, because
 * Firestore can't store arrays in arrays.
 */
export const getOutline = (mask: Mask): number[] | undefined => {
    const edge = traceEdge(mask);
    if (!edge.length) return undefined;
    let tolerance = TOLERANCE * Math.max(mask.width, mask.height);
    let vertices = simplify(edge, tolerance);
    while (vertices.length > MAX_VERTICES) {
        tolerance *= 1.5;
        vertices = simplify(edge, tolerance);
    }
    if (vertices.length < 3) return undefined;
    return vertices.flatMap(([x, y]) => [
        round(x / mask.width),
        round(y / mask.height),
    ]);
};
